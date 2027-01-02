import { join } from 'node:path'
import { atomicWrite, dateStamp, readJson } from './util.js'

export const ACTIVE_STATUSES = new Set(['queued', 'running', 'cancelling'])
export const TERMINAL_STATUSES = new Set(['completed', 'failed', 'cancelled', 'interrupted'])

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value))
}

export function stateFile(dataDir) {
  return join(dataDir, 'state', 'tasks.json')
}

export function cancelledResult(message = '任务已取消，未生成 PDF。已完成阶段的缓存已保留，可在任务记录里重试。') {
  return { status: 'cancelled', courseType: '', folderPath: '', pdfPath: '', summary: message, questions: [] }
}

export class TaskStore {
  constructor({ dataDir, timeZone = 'Asia/Shanghai', now = () => new Date(), onRecovered = () => {} }) {
    this.dataDir = dataDir
    this.timeZone = timeZone
    this.now = now
    this.file = stateFile(dataDir)
    this.records = []
    this.watermarks = {}
    this._load(onRecovered)
  }

  _load(onRecovered) {
    const raw = readJson(this.file, { version: 1, tasks: [] })
    const tasks = Array.isArray(raw?.tasks) ? raw.tasks : Array.isArray(raw) ? raw : []
    this.watermarks = raw?.idWatermarks && typeof raw.idWatermarks === 'object' && !Array.isArray(raw.idWatermarks)
      ? { ...raw.idWatermarks }
      : {}
    let changed = false
    const recovered = []
    for (const task of tasks) {
      if (!task || typeof task !== 'object' || typeof task.id !== 'string') continue
      task.logs = Array.isArray(task.logs) ? task.logs : []
      task.stages = Array.isArray(task.stages) ? task.stages : []
      if (task.bvid && task.page) {
        const canonicalKey = `bvid:${task.bvid}:p${task.page}`
        if (task.videoKey !== canonicalKey) { task.videoKey = canonicalKey; changed = true }
      }
      if (ACTIVE_STATUSES.has(task.status)) {
        const previousStatus = task.status
        task.status = 'interrupted'
        task.previousStatus = task.previousStatus || previousStatus
        task.phaseId = 'interrupted'
        task.phase = '已中断'
        task.detail = '插件或 DSH 已重启；已完成阶段的缓存仍保留，可重试。'
        task.error = task.detail
        task.progress = null
        task.updatedAt = this.now().toISOString()
        for (const stage of task.stages) if (!stage.endedAt) stage.endedAt = task.updatedAt
        task.logs.push({ at: task.updatedAt, text: '重启后发现任务未完成，已标记为 interrupted。' })
        changed = true
        recovered.push(task)
      }
      this.records.push(task)
    }
    if (changed || !raw) this.save()
    if (recovered.length) onRecovered(recovered)
  }

  save() {
    atomicWrite(this.file, JSON.stringify({ version: 1, updatedAt: this.now().toISOString(), idWatermarks: this.watermarks, tasks: this.records }, null, 2) + '\n')
  }

  list(limit = 50) {
    return [...this.records].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, limit)
  }

  get(id) {
    return this.records.find((task) => task.id === id)
  }

  purge(id) {
    const index = this.records.findIndex((task) => task.id === id)
    if (index < 0) return null
    const [removed] = this.records.splice(index, 1)
    this.save()
    return removed
  }

  nextId() {
    const day = dateStamp(this.timeZone, this.now()).replaceAll('-', '')
    const prefix = `note-${day}-`
    let max = Number(this.watermarks[prefix]) || 0
    for (const task of this.records) {
      if (!task.id.startsWith(prefix)) continue
      const n = Number(task.id.slice(prefix.length))
      if (Number.isInteger(n)) max = Math.max(max, n)
    }
    return `${prefix}${String(max + 1).padStart(3, '0')}`
  }

  create(input) {
    const now = this.now().toISOString()
    const task = {
      id: this.nextId(),
      createdAt: now, updatedAt: now, startedAt: null, completedAt: null,
      status: 'queued', phaseId: 'queued', phase: '排队中', detail: '等待执行',
      progress: null, stages: [], logs: [],
      origin: input.origin || 'command',
      sessionId: input.sessionId || null,
      cwd: input.cwd || null,
      outputRoot: input.outputRoot || null,
      args: clone(input.args) || {},
      config: clone(input.config) || null,
      videoKey: input.videoKey || null,
      fileName: input.fileName || input.args?.fileName || null,
      bvid: null, page: null, cid: null, cacheDir: null, title: '', canonicalUrl: '',
      revisionId: input.revisionId || null,
      retryOf: input.retryOf || null,
      regenOf: input.regenOf || null,
      result: null, artifacts: null, error: null, generationVersion: null,
    }
    const prefix = task.id.slice(0, task.id.lastIndexOf('-') + 1)
    this.watermarks[prefix] = Math.max(Number(this.watermarks[prefix]) || 0, Number(task.id.slice(prefix.length)) || 0)
    this.records.push(task)
    this.save()
    return task
  }

  update(id, patch) {
    const task = this.get(id)
    if (!task) throw new Error(`未知任务：${id}`)
    Object.assign(task, patch, { updatedAt: this.now().toISOString() })
    this.save()
    return task
  }

  log(id, text) {
    const task = this.get(id)
    if (!task) return
    const message = String(text ?? '').trim()
    if (!message) return
    task.logs.push({ at: this.now().toISOString(), text: message.slice(0, 2400) })
    if (task.logs.length > 160) task.logs.splice(0, task.logs.length - 160)
    task.updatedAt = this.now().toISOString()
    this.save()
  }

  enterStage(id, { id: stageId, label, detail = '' }) {
    const task = this.get(id)
    if (!task || TERMINAL_STATUSES.has(task.status)) return
    const now = this.now().toISOString()
    let current = task.stages.find((stage) => !stage.endedAt)
    if (current && current.id === stageId) {
      current.detail = detail || current.detail
      task.phaseId = stageId
      task.phase = label
      task.detail = detail
      task.progress = stageId === current.id ? task.progress : null
    } else {
      if (current) { current.endedAt = now; current.status = 'done' }
      current = { id: stageId, label, detail, startedAt: now, endedAt: null, status: 'running', progress: null }
      task.stages.push(current)
      task.phaseId = stageId
      task.phase = label
      task.detail = detail
      task.progress = null
    }
    task.updatedAt = now
    this.save()
  }

  progress(id, value, detail = '') {
    const task = this.get(id)
    if (!task || TERMINAL_STATUSES.has(task.status)) return
    const pct = Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
    const current = task.stages.find((stage) => !stage.endedAt)
    task.progress = { percent: pct, detail }
    if (current) current.progress = pct
    task.detail = detail || task.detail
    task.updatedAt = this.now().toISOString()
    this.save()
  }

  finish(id, { status, phaseId, phase, detail = '', error = null, result = null }) {
    const task = this.get(id)
    if (!task) throw new Error(`未知任务：${id}`)
    const now = this.now().toISOString()
    for (const stage of task.stages) {
      if (!stage.endedAt) { stage.endedAt = now; stage.status = status === 'completed' ? 'done' : stage.status || 'stopped' }
    }
    task.status = status
    task.phaseId = phaseId || status
    task.phase = phase || task.phase
    task.detail = detail || task.detail
    task.error = error
    task.result = clone(result)
    task.progress = null
    task.completedAt = now
    task.updatedAt = now
    this.save()
    return task
  }
}

function jobOutcome(task) {
  if (task.status === 'completed') return { status: 'completed', exitCode: 0, detail: `PDF：${task.result?.pdfPath || '已生成'}`, result: JSON.stringify({ taskId: task.id, status: 'completed' }) }
  if (task.status === 'cancelled') return { status: 'killed', detail: task.detail || '用户取消' }
  return { status: 'failed', exitCode: 1, detail: task.error || task.result?.summary || task.detail || '处理失败' }
}

export class TaskScheduler {
  constructor({ ctx, store, runTask, log = () => {}, onTerminal = () => {}, now = () => new Date() }) {
    this.ctx = ctx
    this.store = store
    this.runTask = runTask
    this.log = log
    this.onTerminal = onTerminal
    this.now = now
    this.runtimes = new Map()
    this.queue = []
    this.activeId = null
    this.pumpScheduled = false
    this.disposed = false
    this.jobsDisposer = null
  }

  attachJobs() {
    try {
      const jobs = this.ctx?.get?.('jobs')
      if (jobs?.attachController) this.jobsDisposer = jobs.attachController('dsh-notes')
    } catch (error) {
      this.log(`后台任务面板不可用，仍可执行：${error?.message || error}`)
    }
  }

  _jobs() {
    try { return this.ctx?.get?.('jobs') } catch { return undefined }
  }

  _startJob(task, runtime) {
    const jobs = this._jobs()
    if (!jobs?.start || !task.sessionId) return
    try {
      jobs.start({
        kind: 'study-notes',
        label: `学习笔记 · ${task.title || task.args?.url || task.id}`,
        owner: task.sessionId,
        run: (handle) => {
          runtime.handle = handle
          handle.append(`任务 ${task.id} 已受理\n`, { channel: 'log' })
          handle.updateProgress('排队中 · 等待执行')
          return {
            cancel: (reason) => { this.cancel(task.id, reason || '用户取消') },
            done: new Promise((resolve) => { runtime.resolveJob = resolve }),
          }
        },
      })
    } catch (error) {
      this.log(`任务 ${task.id} 未进入后台任务面板：${error?.message || error}`)
    }
  }

  _makeReport(task, runtime) {
    const verbose = (text) => {
      runtime.handle?.append(`${text}\n`, { channel: 'log' })
    }
    return {
      stage: (id, label, detail = '') => {
        const current = this.store.get(task.id)
        if (!current || current.status !== 'running') return
        this.store.enterStage(task.id, { id, label, detail })
        runtime.handle?.updateProgress(`${label}${detail ? ` · ${detail}` : ''}`)
      },
      progress: (value, detail = '') => {
        const current = this.store.get(task.id)
        if (!current || current.status !== 'running') return
        this.store.progress(task.id, value, detail)
        runtime.handle?.updateProgress(`${current.phase || '处理中'} ${Math.round(Number(value) || 0)}%${detail ? ` · ${detail}` : ''}`)
      },
      log: (text) => {
        const message = String(text ?? '').trim()
        if (!message) return
        this.store.log(task.id, message)
        verbose(message)
      },
      video: (video) => {
        const patch = {}
        for (const key of ['provider', 'providerName', 'videoId', 'bvid', 'page', 'cid', 'cacheDir', 'title', 'canonicalUrl', 'videoKey']) if (video[key] !== undefined) patch[key] = video[key]
        if (!patch.videoKey && patch.bvid && patch.page) patch.videoKey = `bvid:${patch.bvid}:p${patch.page}`
        const current = this.store.get(task.id)
        // A generic URL is resolved to a provider/id only after metadata arrives.
        // Keep the submitted key for dedupe; only legacy short links need canonicalising.
        if (current?.videoKey && !String(current.videoKey).startsWith('short:')) delete patch.videoKey
        this.store.update(task.id, patch)
        if (patch.title && runtime.handle) runtime.handle.updateProgress(`已读取「${patch.title}」`)
      },
      artifacts: (value) => {
        this.store.update(task.id, { artifacts: value })
      },
    }
  }

  submit(input) {
    if (this.disposed) throw new Error('插件正在重载，不能提交新任务。')
    if (input.videoKey && input.sessionId) {
      const sameScope = (task) => {
        const left = task.args || {}
        const right = input.args || {}
        return String(left.targetDir || '') === String(right.targetDir || '') &&
          String(left.fileName || '') === String(right.fileName || '') &&
          String(left.courseType || '') === String(right.courseType || '')
      }
      const existing = this.store.records.find((task) => task.videoKey === input.videoKey && task.sessionId === input.sessionId && ACTIVE_STATUSES.has(task.status) && sameScope(task))
      if (existing) return { record: existing, duplicate: true }
    }
    const { notify, ...serializable } = input
    const task = this.store.create(serializable)
    const runtime = { controller: new AbortController(), resolveDone: null, resolveJob: null, handle: null, notify: typeof notify === 'function' ? notify : null }
    runtime.done = new Promise((resolve) => { runtime.resolveDone = resolve })
    this.runtimes.set(task.id, runtime)
    this.queue.push(task.id)
    this._startJob(task, runtime)
    this._schedulePump()
    return { record: task, duplicate: false }
  }

  _schedulePump() {
    if (this.pumpScheduled || this.disposed) return
    this.pumpScheduled = true
    setTimeout(() => { this.pumpScheduled = false; void this._pump() }, 0)
  }

  async _pump() {
    if (this.disposed || this.activeId) return
    while (this.queue.length) {
      const id = this.queue.shift()
      const task = this.store.get(id)
      if (!task || task.status !== 'queued') continue
      const runtime = this.runtimes.get(id)
      if (!runtime) continue
      this.activeId = id
      try {
        this.store.update(id, { status: 'running', startedAt: this.now().toISOString(), phaseId: 'metadata', phase: '已受理', detail: '准备读取视频信息' })
        runtime.handle?.updateProgress('已受理 · 准备读取视频信息')
        const report = this._makeReport(task, runtime)
        const payload = await this.runTask(this.store.get(id), { signal: runtime.controller.signal, report })
        await this._finish(id, payload || {}, null)
      } catch (error) {
        await this._finish(id, null, error)
      } finally {
        this.activeId = null
      }
    }
  }

  async _finish(id, payload, thrown) {
    const task = this.store.get(id)
    const runtime = this.runtimes.get(id)
    if (!task || !runtime) return
    let status
    let result = payload?.result || null
    if (runtime.controller.signal.aborted || task.status === 'cancelling') {
      status = 'cancelled'
      result = cancelledResult(runtime.cancelReason || '任务已取消，未生成 PDF。已完成阶段的缓存已保留。')
    } else if (payload?.result?.status === 'completed') {
      status = 'completed'
    } else {
      status = 'failed'
      if (!result) {
        const detail = thrown?.message || String(thrown || '未知错误')
        result = { status: 'failed', courseType: '', folderPath: '', pdfPath: '', summary: `处理失败：${detail}`, questions: [detail] }
      }
    }
    let generationVersion = null
    if (status === 'completed' && task.videoKey) {
      generationVersion = this.store.records.filter((other) => other.id !== id && other.status === 'completed' && other.videoKey === task.videoKey).length + 1
    }
    const phase = status === 'completed' ? '校验完成' : status === 'cancelled' ? '已取消' : task.phase || '处理失败'
    const detail = status === 'completed'
      ? `PDF 已写入并通过校验（版本 v${generationVersion}）`
      : status === 'cancelled' ? (task.detail || '已取消') : (task.error || result?.summary || task.detail || '处理失败')
    this.store.finish(id, {
      status, phaseId: status, phase, detail,
      error: status === 'completed' || status === 'cancelled' ? null : detail,
      result,
    })
    if (status === 'completed') this.store.update(id, {
      artifacts: payload?.artifacts || task.artifacts || null,
      revisionId: payload?.revisionId || task.revisionId || null,
      generationVersion,
    })
    const done = this.store.get(id)
    const outcome = jobOutcome(done)
    try { runtime.resolveJob?.(outcome) } catch {}
    try { runtime.resolveDone?.(clone(done)) } catch {}
    try { await runtime.notify?.(clone(done)) } catch (error) { this.log(`发送任务通知失败：${error?.message || error}`) }
    try { await this.onTerminal(clone(done)) } catch {}
    this.runtimes.delete(id)
    this._schedulePump()
    return done
  }

  cancel(id, reason = '用户取消') {
    const task = this.store.get(id)
    if (!task) throw new Error(`未知任务：${id}`)
    if (!ACTIVE_STATUSES.has(task.status)) return { ok: false, text: `任务 ${id} 已结束（${task.status}），无需取消。` }
    const runtime = this.runtimes.get(id)
    if (!runtime) return { ok: false, text: `任务 ${id} 不在当前进程中，无法取消。` }
    runtime.cancelReason = reason
    if (task.status === 'queued') {
      this.store.update(id, { status: 'cancelled', phaseId: 'cancelled', phase: '已取消', detail: reason, error: null })
      this.store.finish(id, { status: 'cancelled', phase: '已取消', detail: reason, result: cancelledResult(`任务已取消：${reason}。未生成 PDF。`) })
      const done = this.store.get(id)
      try { runtime.resolveJob?.(jobOutcome(done)) } catch {}
      try { runtime.resolveDone?.(clone(done)) } catch {}
      void Promise.resolve(runtime.notify?.(clone(done))).catch(() => {})
      this.runtimes.delete(id)
      this._schedulePump()
      void Promise.resolve(this.onTerminal?.(clone(done))).catch((error) => this.log(`处理任务结束回调失败：${error?.message || error}`))
      return { ok: true, text: `任务 ${id} 已取消（尚未开始，未产生任何文件）。` }
    }
    if (task.status === 'running') this.store.update(id, { status: 'cancelling', phaseId: 'cancelling', phase: '正在取消', detail: reason })
    runtime.controller.abort(new Error(reason))
    return { ok: true, text: `已请求取消任务 ${id}；正在等待下载/转写/渲染停止。` }
  }

  async wait(id, signal) {
    const task = this.store.get(id)
    if (!task) throw new Error(`未知任务：${id}`)
    const runtime = this.runtimes.get(id)
    if (!runtime) return clone(task)
    if (!signal) return await runtime.done
    return await new Promise((resolve, reject) => {
      const onAbort = () => { this.cancel(id, '调用方取消'); reject(signal.reason instanceof Error ? signal.reason : new Error('已取消')) }
      if (signal.aborted) return onAbort()
      signal.addEventListener('abort', onAbort, { once: true })
      runtime.done.then((value) => { signal.removeEventListener('abort', onAbort); resolve(value) }, (error) => { signal.removeEventListener('abort', onAbort); reject(error) })
    })
  }

  retry(id, { sessionId, origin = 'command', notify = null } = {}) {
    const old = this.store.get(id)
    if (!old) throw new Error(`未知任务：${id}`)
    if (!['failed', 'cancelled', 'interrupted'].includes(old.status)) throw new Error(`只有失败、取消或中断的任务可以重试（当前：${old.status}）。`)
    if (old.result?.status === 'needs_course_type') throw new Error('该任务在等待你指定课程文件夹，请直接使用 /note <链接> <文件夹> 重新提交。')
    return this.submit({
      origin, sessionId: sessionId || old.sessionId, cwd: old.cwd, outputRoot: old.outputRoot,
      args: clone(old.args), config: clone(old.config), videoKey: old.videoKey || old.args?.videoKey || null,
      revisionId: old.revisionId, retryOf: id, notify,
    })
  }

  regenerate(id, { sessionId, config, revisionId = null, notify = null } = {}) {
    const old = this.store.get(id)
    if (!old) throw new Error(`未知任务：${id}`)
    if (old.status !== 'completed') throw new Error('只有已完成的笔记可以重新生成。')
    const args = clone(old.args) || {}
    let nextRevision = null
    if (revisionId === undefined) nextRevision = old.artifacts?.transcriptRevisionId || old.revisionId || null
    else if (revisionId && revisionId !== 'original') nextRevision = revisionId
    args.revisionId = nextRevision
    if (old.result?.courseType) args.courseType = old.result.courseType
    return this.submit({
      origin: 'command', sessionId: sessionId || old.sessionId, cwd: old.cwd, outputRoot: old.outputRoot,
      args, config: clone(config || old.config), videoKey: old.videoKey || args.videoKey || null,
      revisionId: args.revisionId, regenOf: id, notify,
    })
  }

  shutdown(reason = '插件正在重载，任务已中断。') {
    this.disposed = true
    for (const [id, runtime] of this.runtimes) {
      if (runtime.controller.signal.aborted) continue
      runtime.cancelReason = reason
      runtime.controller.abort(new Error(reason))
    }
    try { this.jobsDisposer?.() } catch {}
    this.jobsDisposer = null
  }
}
