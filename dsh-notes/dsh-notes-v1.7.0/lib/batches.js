import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { ACTIVE_STATUSES } from './tasks.js'
import { atomicWrite, dateStamp, ensureDir, readJson, safeSegment, writeJson } from './util.js'
import { nextAvailablePdfPath } from './workspace.js'
import { renderPdfFromHtml } from './render.js'
import { buildCourseOverviewHtml, buildCourseOverviewMarkdown, courseOverviewBaseName } from './overview.js'
import { courseIdForFolder } from './library.js'
import { verifyBatchDestination } from './destination.js'

export const BATCH_VERSION = 1
const TERMINAL_ITEM = new Set(['completed', 'failed', 'cancelled', 'skipped'])

function clone(value) { return value === undefined ? undefined : JSON.parse(JSON.stringify(value)) }

export function parsePageTokens(text) {
  const raw = String(text ?? '').trim()
  if (!raw) return []
  const pages = []
  for (const token of raw.split(/[,，\s]+/).filter(Boolean)) {
    const range = token.match(/^(\d+)\s*[-~–—]\s*(\d+)$/)
    if (range) {
      const a = Number(range[1]); const b = Number(range[2])
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a) throw new Error(`分P范围无效：${token}`)
      if (b - a > 500) throw new Error('一次最多选择一个 501 个分P的范围。')
      for (let n = a; n <= b; n++) pages.push(n)
      continue
    }
    if (!/^\d+$/.test(token)) throw new Error(`分P选择无效：${token}`)
    const n = Number(token)
    if (!Number.isInteger(n) || n < 1) throw new Error(`分P选择无效：${token}`)
    pages.push(n)
  }
  return [...new Set(pages)]
}

export function resolvePageSelection(selection, items) {
  const available = new Map(items.map((item, index) => [Number(item.page), { item, index }]))
  let requested = []
  if (typeof selection === 'string') requested = parsePageTokens(selection)
  else if (Array.isArray(selection)) requested = [...new Set(selection.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
  else if (Array.isArray(selection?.pages)) requested = [...new Set(selection.pages.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
  else if (selection?.range) requested = parsePageTokens(selection.range)
  else requested = items.map((item) => Number(item.page))
  if (!requested.length) throw new Error('请至少选择一个分P/条目。')
  const unknown = requested.filter((n) => !available.has(n))
  if (unknown.length) throw new Error(`所选分P不存在：${unknown.slice(0, 8).join('、')}`)
  return [...new Set(requested)].sort((a, b) => available.get(a).index - available.get(b).index).map((n) => ({ ...available.get(n).item }))
}

export class BatchManager {
  constructor({ dataDir, store, scheduler, library, log = () => {}, now = () => new Date(), renderHtml = renderPdfFromHtml }) {
    this.dataDir = dataDir
    this.store = store
    this.scheduler = scheduler
    this.library = library
    this.log = log
    this.now = now
    this.renderHtml = renderHtml
    this.dir = join(dataDir, 'library')
    this.file = join(this.dir, 'batches.json')
    this.overviewDir = join(this.dir, 'overviews')
    this.state = this._load()
    this._overviewRunning = new Set()
    this._reconcileOnLoad()
    // A pending overview can be left behind by a plugin restart. Rebuild it
    // from the persisted terminal item states; never touch completed PDFs.
    for (const batch of Object.values(this.state.batches)) {
      if (['completed', 'partial'].includes(batch.status) && batch.overview?.status === 'pending') {
        batch.overview.status = 'none'
        this._save()
        void this._generateOverview(batch.id).catch((error) => this.log(`恢复课程总览失败（${batch.id}）：${error?.message || error}`))
      }
    }
  }

  _load() {
    const raw = readJson(this.file, null)
    if (raw && raw.version === BATCH_VERSION && raw.batches && typeof raw.batches === 'object') {
      return { version: BATCH_VERSION, batches: raw.batches }
    }
    return { version: BATCH_VERSION, batches: {} }
  }

  _save() { writeJson(this.file, this.state) }

  _nowIso() { const n = this.now(); return (n instanceof Date ? n : new Date(n)).toISOString() }

  _batch(id) {
    const batch = this.state.batches[id]
    if (!batch) throw new Error(`未找到批次：${id}`)
    return batch
  }

  _newBatchId() {
    const day = dateStamp('Asia/Shanghai', this.now() instanceof Date ? this.now() : new Date(this.now())).replaceAll('-', '')
    const prefix = `batch-${day}-`
    let max = 0
    for (const id of Object.keys(this.state.batches)) {
      if (!id.startsWith(prefix)) continue
      const n = Number(id.slice(prefix.length))
      if (Number.isInteger(n)) max = Math.max(max, n)
    }
    return `${prefix}${String(max + 1).padStart(3, '0')}`
  }

  _reconcileOnLoad() {
    let changed = false
    for (const batch of Object.values(this.state.batches)) {
      let batchChanged = false
      for (const item of batch.items) {
        if (!item.taskId) continue
        const task = this.store.get(item.taskId)
        if (!task) {
          if (!item.recordDeleted) { item.recordDeleted = true; batchChanged = true }
          if (['queued', 'running', 'interrupted'].includes(item.status)) { item.status = 'failed'; item.error = '任务记录已删除。'; batchChanged = true }
        } else if (TERMINAL_ITEM.has(item.status) === false && task.status && !ACTIVE_STATUSES.has(task.status)) {
          if (this._applyTaskResult(batch, task)) batchChanged = true
        }
      }
      const allTerminal = batch.items.length > 0 && batch.items.every((item) => TERMINAL_ITEM.has(item.status))
      if (allTerminal) {
        if (!['completed', 'partial', 'failed', 'cancelled'].includes(batch.status) || batch.status === 'running' || batch.status === 'paused') {
          batch.status = this._computeTerminalStatus(batch)
          batch.completedAt = batch.completedAt || this._nowIso()
          batch.paused = false
          batchChanged = true
        }
      } else if (['queued', 'running'].includes(batch.status)) {
        batch.status = 'paused'
        batch.paused = true
        batch.resumeReason = 'restart'
        batchChanged = true
      }
      if (batchChanged) { batch.updatedAt = this._nowIso(); changed = true }
    }
    if (changed) this._save()
  }

  _view(batch) {
    const items = batch.items.map((item) => {
      const task = item.taskId ? this.store.get(item.taskId) : null
      const status = this._effectiveItemStatus(item, task)
      return {
        ...clone(item),
        status,
        storedStatus: item.status,
        taskStatus: task?.status || null,
        summary: task?.result?.summary || item.summary || '',
        pdfPath: task?.result?.pdfPath || task?.artifacts?.pdf?.path || item.pdfPath || '',
        error: item.error || task?.error || task?.result?.summary || '',
        phase: task?.phase || '',
        progress: task?.progress?.percent ?? null,
        recordDeleted: Boolean(item.recordDeleted || (item.taskId && !task)),
      }
    })
    const counts = { completed: 0, failed: 0, skipped: 0, cancelled: 0, interrupted: 0, active: 0, queued: 0 }
    for (const item of items) {
      if (['queued', 'running', 'cancelling'].includes(item.status)) {
        counts.active += 1
        if (item.status === 'queued') counts.queued += 1
      }
      else if (item.status === 'interrupted') counts.interrupted += 1
      else if (counts[item.status] !== undefined) counts[item.status] += 1
    }
    const deleteBlock = this._deleteBlockedReason(batch)
    return {
      ...clone(batch), config: undefined, items, counts,
      totalCount: items.length,
      overview: batch.overview || { status: 'none', path: null, error: null },
      deletedAt: batch.deletedAt || null,
      destinationError: batch.destinationError || null,
      deletable: !deleteBlock,
      deleteBlockedReason: deleteBlock?.message || null,
    }
  }

  _deleteBlockedReason(batch) {
    if (batch.deletedAt) return null
    const at = { code: 'batch_active', message: '批次尚未进入终态，不能移入回收站。' }
    if (!['completed', 'partial', 'failed', 'cancelled'].includes(batch.status)) return at
    if (!batch.items.length || !batch.items.every((item) => TERMINAL_ITEM.has(item.status))) return at
    if (batch.overview?.status === 'pending' || this._overviewRunning.has(batch.id)) {
      return { code: 'overview_pending', message: '课程总览仍在生成，落定后才能移入回收站。' }
    }
    return null
  }

  deleteRecord(id) {
    const batch = this._batch(id)
    if (batch.deletedAt) return this._view(batch)
    const blocked = this._deleteBlockedReason(batch)
    if (blocked) throw Object.assign(new Error(blocked.message), { code: blocked.code })
    batch.deletedAt = this._nowIso()
    batch.updatedAt = batch.deletedAt
    this._save()
    return this._view(batch)
  }

  restoreRecord(id) {
    const batch = this._batch(id)
    if (!batch.deletedAt) return this._view(batch)
    delete batch.deletedAt
    batch.updatedAt = this._nowIso()
    this._save()
    return this._view(batch)
  }

  _effectiveItemStatus(item, task) {
    if (['completed', 'failed', 'cancelled', 'skipped'].includes(item.status)) return item.status
    if (item.status === 'interrupted') return 'interrupted'
    if (item.skipRequested && task?.status === 'cancelled') return 'skipped'
    if (!task) return item.recordDeleted ? (item.status || 'failed') : (item.status || 'queued')
    if (task.status === 'completed') return 'completed'
    if (task.status === 'failed') return 'failed'
    if (task.status === 'cancelled') return item.skipRequested ? 'skipped' : 'cancelled'
    if (task.status === 'interrupted') return 'interrupted'
    if (task.status === 'running' || task.status === 'cancelling') return 'running'
    return 'queued'
  }

  listBatches({ view = 'active' } = {}) {
    if (!['active', 'trash', 'all'].includes(view)) throw Object.assign(new Error('批次视图无效。'), { code: 'bad_view' })
    return Object.values(this.state.batches)
      .filter((batch) => view === 'all' || (view === 'trash' ? Boolean(batch.deletedAt) : !batch.deletedAt))
      .map((b) => this._view(b))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  }

  getBatch(id) { return this._view(this._batch(id)) }

  createBatch({ url, provider = '', title = '', items, targetDir, courseName, workspace, outputRoot, config, destination = null }) {
    const cleanItems = (Array.isArray(items) ? items : []).filter((item) => item && item.url)
    if (!cleanItems.length) throw new Error('批次至少需要一个子项。')
    if (cleanItems.length > 500) throw new Error('一个批次最多 500 个子项。')
    const id = this._newBatchId()
    const at = this._nowIso()
    const snapshot = destination ? clone(destination) : null
    const finalTarget = snapshot?.realPath || targetDir
    const finalRoot = snapshot?.root || outputRoot
    const batch = {
      id, createdAt: at, updatedAt: at, url: String(url || ''), provider: provider || '', title: title || '',
      courseId: courseIdForFolder(finalTarget), targetDir: finalTarget, courseName: courseName || '',
      workspace: workspace || null, outputRoot: finalRoot || null, destination: snapshot,
      deletedAt: null,
      config: clone(config) || null,
      status: 'running', paused: false, resumeReason: null, completedAt: null,
      overview: { status: 'none', path: null, markdownPath: null, error: null, generatedAt: null, version: 0 },
      items: cleanItems.map((item, index) => ({
        id: `${id}-item-${String(index + 1).padStart(3, '0')}`, index: index + 1,
        page: Number(item.page) || index + 1, title: item.title || '', duration: Number(item.duration) || 0,
        url: item.url, videoKey: item.videoKey || null,
        status: 'queued', taskId: null, skipRequested: false, recordDeleted: false,
        summary: '', pdfPath: '', revisionId: null, error: null, skipReason: null, reused: false, reusedTaskId: null,
        createdAt: at, updatedAt: at, completedAt: null,
      })),
    }
    this.state.batches[id] = batch
    this._save()
    this._pump(id)
    return this._view(batch)
  }

  _applyTaskResult(batch, task) {
    const item = batch.items.find((entry) => entry.taskId === task.id)
    if (!item) return false
    const at = this._nowIso()
    if (item.skipRequested && ['cancelled', 'interrupted'].includes(task.status)) {
      item.status = 'skipped'
      item.skipReason = '用户跳过'
      item.skipRequested = false
      item.completedAt = task.completedAt || at
      item.error = null
    } else if (task.status === 'completed') {
      item.status = 'completed'
      item.summary = task.result?.summary || ''
      item.pdfPath = task.result?.pdfPath || task.artifacts?.pdf?.path || ''
      item.revisionId = task.artifacts?.transcriptRevisionId || task.revisionId || null
      item.completedAt = task.completedAt || at
      item.error = null
    } else if (task.status === 'failed') {
      item.status = 'failed'
      item.error = task.error || task.result?.summary || task.detail || '处理失败'
      item.completedAt = task.completedAt || at
    } else if (task.status === 'cancelled') {
      item.status = 'cancelled'
      item.error = task.result?.summary || task.detail || '已取消'
      item.completedAt = task.completedAt || at
    } else if (task.status === 'interrupted') {
      item.status = 'interrupted'
      item.error = task.error || task.detail || '已中断'
    } else return false
    item.updatedAt = at
    return true
  }

  _computeTerminalStatus(batch) {
    const completed = batch.items.filter((item) => item.status === 'completed').length
    const failed = batch.items.filter((item) => item.status === 'failed').length
    const cancelled = batch.items.filter((item) => item.status === 'cancelled').length
    const skipped = batch.items.filter((item) => item.status === 'skipped').length
    if (completed === batch.items.length && batch.items.length > 0) return 'completed'
    if (completed > 0) return 'partial'
    if (failed > 0) return 'failed'
    if (cancelled + skipped === batch.items.length) return 'cancelled'
    return 'failed'
  }

  _finalize(batch) {
    if (!batch.items.length || !batch.items.every((item) => TERMINAL_ITEM.has(item.status))) return null
    batch.status = this._computeTerminalStatus(batch)
    batch.paused = false
    batch.completedAt = batch.completedAt || this._nowIso()
    batch.updatedAt = this._nowIso()
    const shouldGenerate = batch.items.some((item) => item.status === 'completed')
    if (shouldGenerate && (!batch.overview || batch.overview.status === 'none')) {
      batch.overview = { ...(batch.overview || {}), status: 'pending', error: null }
      this._save()
      void this._generateOverview(batch.id).catch((error) => this.log(`生成课程总览失败（${batch.id}）：${error?.message || error}`))
    } else {
      this._save()
    }
    return batch
  }

  _pump(batchId) {
    const batch = this.state.batches[batchId]
    if (!batch || batch.paused || ['completed', 'partial', 'failed', 'cancelled'].includes(batch.status)) return
    if (batch.items.some((item) => item.status === 'interrupted')) {
      batch.paused = true
      batch.status = 'paused'
      batch.resumeReason = 'restart'
      batch.updatedAt = this._nowIso()
      this._save()
      return
    }
    // Reconcile any completed task whose terminal callback has not reached us.
    for (const item of batch.items) {
      if (!item.taskId || TERMINAL_ITEM.has(item.status)) continue
      const task = this.store.get(item.taskId)
      if (task && !ACTIVE_STATUSES.has(task.status) && task.status !== 'interrupted') this._applyTaskResult(batch, task)
    }
    const active = batch.items.some((item) => {
      if (['completed', 'failed', 'cancelled', 'skipped', 'interrupted'].includes(item.status)) return false
      if (!item.taskId) return false
      const task = this.store.get(item.taskId)
      return task && ACTIVE_STATUSES.has(task.status)
    })
    if (active) { this._save(); return }
    if (batch.items.some((item) => ['queued', 'running'].includes(item.status) && item.taskId && !TERMINAL_ITEM.has(item.status))) {
      const task = this.store.get(batch.items.find((item) => ['queued', 'running'].includes(item.status) && item.taskId)?.taskId)
      if (task && !ACTIVE_STATUSES.has(task.status)) {
        this._applyTaskResult(batch, task)
      }
    }
    let next = batch.items.find((item) => item.status === 'queued' && !item.taskId)
    while (next) {
      const sameTarget = (task) => String(task.args?.targetDir || '') === String(batch.targetDir || '')
      const duplicateActive = next.videoKey ? this.store.records.find((task) => task.videoKey === next.videoKey && sameTarget(task) && ACTIVE_STATUSES.has(task.status)) : null
      if (duplicateActive) {
        next.taskId = duplicateActive.id
        next.updatedAt = this._nowIso()
        this._save()
        return
      }
      const duplicateDone = next.videoKey ? this.store.records.find((task) => {
        if (task.videoKey !== next.videoKey || !sameTarget(task) || task.status !== 'completed' || this.library.generation(task.id)?.deletedAt) return false
        const pdfPath = task.result?.pdfPath || task.artifacts?.pdf?.path
        return Boolean(pdfPath && existsSync(pdfPath))
      }) : null
      if (duplicateDone) {
        next.status = 'completed'
        next.reused = true
        next.reusedTaskId = duplicateDone.id
        next.summary = duplicateDone.result?.summary || ''
        next.pdfPath = duplicateDone.result?.pdfPath || duplicateDone.artifacts?.pdf?.path || ''
        next.revisionId = duplicateDone.artifacts?.transcriptRevisionId || duplicateDone.revisionId || null
        next.completedAt = this._nowIso()
        next.updatedAt = this._nowIso()
        next.skipReason = `复用已有版本 ${duplicateDone.id}`
        this._save()
        next = batch.items.find((item) => item.status === 'queued' && !item.taskId)
        continue
      }
      if (batch.destination) {
        try {
          verifyBatchDestination(batch.destination, { dataDir: this.dataDir })
        } catch (error) {
          batch.paused = true
          batch.status = 'paused'
          batch.resumeReason = 'destination_unavailable'
          batch.destinationError = error?.message || String(error)
          batch.updatedAt = this._nowIso()
          this._save()
          this.log(`批次保存位置不可用（${batch.id}）：${batch.destinationError}`)
          return
        }
      }
      try {
        const submitted = this.scheduler.submit({
          origin: 'batch', sessionId: null, cwd: batch.workspace, outputRoot: batch.outputRoot,
          args: { url: next.url, targetDir: batch.targetDir, courseType: batch.courseName, commandName: 'batch', batchId: batch.id, batchItemId: next.id },
          config: clone(batch.config), videoKey: next.videoKey || null,
        })
        next.taskId = submitted.record.id
        next.status = 'queued'
        next.updatedAt = this._nowIso()
        this._save()
        // Keep exactly one submitted item in flight per batch.
        return
      } catch (error) {
        next.status = 'failed'
        next.error = `提交任务失败：${error?.message || error}`
        next.updatedAt = this._nowIso()
        next.completedAt = next.updatedAt
        this._save()
        next = batch.items.find((item) => item.status === 'queued' && !item.taskId)
      }
    }
    if (batch.items.every((item) => TERMINAL_ITEM.has(item.status))) this._finalize(batch)
    else this._save()
  }

  pause(id) {
    const batch = this._batch(id)
    if (['completed', 'partial', 'failed', 'cancelled'].includes(batch.status)) throw new Error('批次已结束，无需暂停。')
    batch.paused = true
    batch.status = 'paused'
    batch.resumeReason = null
    batch.updatedAt = this._nowIso()
    this._save()
    return this._view(batch)
  }

  resume(id) {
    const batch = this._batch(id)
    if (['completed', 'partial', 'failed', 'cancelled'].includes(batch.status)) throw new Error('批次已结束，不能继续。')
    if (batch.destination) {
      try {
        verifyBatchDestination(batch.destination, { dataDir: this.dataDir })
      } catch (error) {
        batch.paused = true; batch.status = 'paused'; batch.resumeReason = 'destination_unavailable'
        batch.destinationError = error?.message || String(error)
        batch.updatedAt = this._nowIso()
        this._save()
        throw Object.assign(error, { code: error?.code || 'destination_unavailable' })
      }
      batch.destinationError = null
    }
    // Retry interrupted items using the normal task retry path, so their cache
    // and checkpoints are reused and their old record is preserved.
    for (const item of batch.items.filter((entry) => entry.status === 'interrupted' && entry.taskId)) {
      const oldId = item.taskId
      try {
        const submitted = this.scheduler.retry(oldId, { sessionId: null, origin: 'batch' })
        item.previousTaskIds = Array.isArray(item.previousTaskIds) ? item.previousTaskIds : []
        item.previousTaskIds.push(oldId)
        item.taskId = submitted.record.id
        item.status = 'queued'
        item.error = null
        item.skipRequested = false
        item.updatedAt = this._nowIso()
      } catch (error) {
        item.status = 'failed'
        item.error = `重试中断任务失败：${error?.message || error}`
        item.completedAt = this._nowIso()
        item.updatedAt = item.completedAt
      }
    }
    batch.paused = false
    batch.status = 'running'
    batch.resumeReason = null
    batch.updatedAt = this._nowIso()
    this._save()
    this._pump(id)
    return this._view(batch)
  }

  skipItem(batchId, itemId) {
    const batch = this._batch(batchId)
    if (['completed', 'partial', 'failed', 'cancelled'].includes(batch.status)) throw new Error('批次已结束，不能跳过。')
    const item = batch.items.find((entry) => entry.id === itemId)
    if (!item) throw new Error(`未找到批次子项：${itemId}`)
    if (TERMINAL_ITEM.has(item.status)) throw new Error('该子项已经结束。')
    const at = this._nowIso()
    if (item.taskId) {
      const task = this.store.get(item.taskId)
      if (task && ACTIVE_STATUSES.has(task.status)) {
        item.skipRequested = true
        item.updatedAt = at
        this._save()
        this.scheduler.cancel(item.taskId, '批次跳过当前项')
        const after = this.store.get(item.taskId)
        if (after && TERMINAL_ITEM.has(after.status)) {
          this._applyTaskResult(batch, after)
          this._save()
          this._maybeAdvance(batch)
        }
        return this._view(batch)
      }
    }
    item.status = 'skipped'
    item.skipReason = '用户跳过'
    item.completedAt = at
    item.updatedAt = at
    item.skipRequested = false
    this._save()
    this._maybeAdvance(batch)
    return this._view(batch)
  }

  _maybeAdvance(batch) {
    if (batch.items.every((item) => TERMINAL_ITEM.has(item.status))) this._finalize(batch)
    else if (!batch.paused) this._pump(batch.id)
  }

  async onTaskTerminal(task) {
    let changed = false
    for (const batch of Object.values(this.state.batches)) {
      if (!batch.items.some((item) => item.taskId === task.id)) continue
      if (this._applyTaskResult(batch, task)) {
        batch.updatedAt = this._nowIso()
        changed = true
      }
      if (batch.items.length && batch.items.every((item) => TERMINAL_ITEM.has(item.status))) {
        this._finalize(batch)
      } else if (!batch.paused && batch.status === 'running') {
        this._pump(batch.id)
      }
    }
    if (changed) this._save()
  }

  markRecordPurged(taskId) {
    let changed = false
    for (const batch of Object.values(this.state.batches)) {
      for (const item of batch.items) {
        if (item.taskId === taskId || item.reusedTaskId === taskId) {
          if (item.taskId === taskId) item.recordDeleted = true
          item.updatedAt = this._nowIso()
          changed = true
        }
      }
    }
    if (changed) this._save()
  }

  async _generateOverview(batchId) {
    if (this._overviewRunning.has(batchId)) return this.state.batches[batchId]?.overview
    this._overviewRunning.add(batchId)
    const batch = this._batch(batchId)
    const previous = batch.overview || { status: 'none', path: null, markdownPath: null, error: null, generatedAt: null, version: 0 }
    let draftPath = previous.markdownPath || null
    let allocatedPath = null
    try {
      if (!batch.items.length || !batch.items.every((item) => TERMINAL_ITEM.has(item.status))) throw new Error('批次尚未结束，不能生成课程总览。')
      if (batch.destination) verifyBatchDestination(batch.destination, { dataDir: this.dataDir })
      const itemViews = batch.items.map((item) => {
        const task = item.taskId ? this.store.get(item.taskId) : null
        const status = this._effectiveItemStatus(item, task)
        return {
          page: item.page, title: task?.title || item.title || '', duration: item.duration || 0, status,
          summary: task?.result?.summary || item.summary || '',
          pdfPath: task?.result?.pdfPath || task?.artifacts?.pdf?.path || item.pdfPath || '',
          error: item.error || task?.error || task?.result?.summary || '',
          detail: task?.detail || '', skipReason: item.skipReason || '', revisionId: task?.artifacts?.transcriptRevisionId || task?.revisionId || item.revisionId || null,
        }
      })
      if (!itemViews.some((item) => item.status === 'completed')) throw new Error('批次没有已完成的笔记，不能生成课程总览。')
      const date = dateStamp(batch.config?.timeZone || 'Asia/Shanghai', this.now() instanceof Date ? this.now() : new Date(this.now()))
      const markdown = buildCourseOverviewMarkdown({ courseName: batch.courseName, batchId, sourceUrl: batch.url, date, items: itemViews })
      ensureDir(this.overviewDir)
      draftPath = join(this.overviewDir, `${batchId}-${Date.now()}.md`)
      atomicWrite(draftPath, markdown)
      const html = buildCourseOverviewHtml({ courseName: batch.courseName, batchId, sourceUrl: batch.url, date, items: itemViews })
      ensureDir(batch.targetDir)
      const allocated = nextAvailablePdfPath(batch.targetDir, courseOverviewBaseName(batch.courseName, date))
      if (!allocated.ok) throw new Error(allocated.error || '无法分配课程总览文件名。')
      allocatedPath = allocated.path
      const tempPath = `${allocatedPath}.rendering-${process.pid}.pdf`
      try {
        await this.renderHtml(html, tempPath, { dataDir: this.dataDir })
        if (!existsSync(tempPath)) throw new Error('课程总览 PDF 没有生成。')
        const stat = statSync(tempPath)
        const header = readFileSync(tempPath).subarray(0, 5).toString('ascii')
        if (stat.size < 1000 || header !== '%PDF-') throw new Error('课程总览 PDF 校验失败。')
        renameSync(tempPath, allocatedPath)
      } catch (error) {
        try { rmSync(tempPath, { force: true }) } catch {}
        try { if (allocatedPath && existsSync(allocatedPath) && statSync(allocatedPath).size === 0) unlinkSync(allocatedPath) } catch {}
        throw error
      }
      batch.overview = {
        status: 'ready', path: allocatedPath, markdownPath: draftPath, error: null,
        generatedAt: this._nowIso(), version: (Number(previous.version) || 0) + 1,
      }
    } catch (error) {
      batch.overview = {
        ...previous, status: 'failed', path: previous.path || null, markdownPath: draftPath,
        error: error?.message || String(error), version: Number(previous.version) || 0,
      }
      batch.updatedAt = this._nowIso()
      this._save()
      this._overviewRunning.delete(batchId)
      throw error
    }
    batch.updatedAt = this._nowIso()
    this._save()
    this._overviewRunning.delete(batchId)
    return batch.overview
  }

  async regenerateOverview(batchId) {
    const batch = this._batch(batchId)
    if (!batch.items.length || !batch.items.every((item) => TERMINAL_ITEM.has(item.status))) throw new Error('批次尚未结束，不能重新生成课程总览。')
    if (!batch.items.some((item) => item.status === 'completed')) throw new Error('批次没有已完成的笔记，不能生成课程总览。')
    this._overviewRunning.delete(batchId)
    return this._generateOverview(batchId)
  }
}
