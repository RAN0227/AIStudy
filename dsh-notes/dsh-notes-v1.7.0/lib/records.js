import { existsSync, lstatSync, rmSync, unlinkSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { ACTIVE_STATUSES } from './tasks.js'
import { sha256File } from './util.js'
import { isPathInside } from './library.js'

function uniqueIds(ids) {
  if (!Array.isArray(ids)) throw new Error('ids 必须是数组。')
  const out = []
  for (const id of ids) {
    const value = String(id || '').trim()
    if (value && !out.includes(value)) out.push(value)
  }
  if (!out.length) throw new Error('没有选择任何记录。')
  return out
}

function normalizeResult(id, ok, extra = {}) {
  return { id, ok, ...extra }
}

export class RecordManager {
  constructor({ store, library, study, log = () => {}, onPurge = () => {}, now = () => new Date() }) {
    this.store = store
    this.library = library
    this.study = study
    this.log = log
    this.onPurge = onPurge
    this.now = now
  }

  sync() { this.library.syncFromStore(this.store.records) }

  _filtered(query = {}) {
    this.sync()
    const status = String(query.status || 'all').toLowerCase()
    const courseId = query.courseId ? String(query.courseId) : ''
    const from = query.from ? new Date(query.from) : null
    const to = query.to ? new Date(query.to) : null
    if (to && /^\d{4}-\d{2}-\d{2}$/.test(String(query.to))) to.setHours(23, 59, 59, 999)
    const q = String(query.q || '').trim().toLowerCase()
    const rows = []
    for (const task of this.store.records) {
      const gen = this.library.generation(task.id)
      if (!gen) continue
      const deleted = Boolean(gen.deletedAt)
      if (status === 'deleted' || status === 'trash') { if (!deleted) continue }
      else if (deleted) continue
      else if (status === 'active') { if (!ACTIVE_STATUSES.has(task.status)) continue }
      else if (status !== 'all' && task.status !== status) continue
      const view = this.library.generationView(task.id)
      if (!view) continue
      if (courseId && view.courseId !== courseId) continue
      const created = new Date(task.createdAt || 0)
      if (from && !Number.isNaN(from.getTime()) && created < from) continue
      if (to && !Number.isNaN(to.getTime()) && created > to) continue
      if (q) {
        const hay = [task.id, task.title, task.args?.url, task.canonicalUrl, view.pdfPath, view.courseName, view.originalCourseName, task.result?.summary].filter(Boolean).join('\n').toLowerCase()
        if (!hay.includes(q)) continue
      }
      rows.push({
        ...view,
        deleted,
        deletedAt: gen.deletedAt || null,
        createdAt: task.createdAt || null,
        updatedAt: task.updatedAt || null,
        completedAt: task.completedAt || null,
        taskStatus: task.status,
        active: ACTIVE_STATUSES.has(task.status),
        canDelete: !ACTIVE_STATUSES.has(task.status),
        hasTranscript: Boolean(task.cacheDir),
        error: task.error || '',
        detail: task.detail || '',
        phase: task.phase || '',
        outputRoot: task.outputRoot || null,
        revisionId: task.artifacts?.transcriptRevisionId || task.revisionId || null,
      })
    }
    const groupBy = String(query.groupBy || '').toLowerCase()
    const groupInfo = (row) => {
      if (groupBy === 'course') return { key: row.courseId || 'uncategorized', label: row.courseName || row.originalCourseName || '未分类' }
      if (groupBy === 'date') {
        const key = row.createdAt ? String(row.createdAt).slice(0, 10) : 'unknown'
        return { key, label: key === 'unknown' ? '日期未知' : key }
      }
      if (groupBy === 'status') return { key: row.taskStatus, label: row.taskStatus }
      return null
    }
    const allGroups = new Map()
    if (groupBy) {
      for (const row of rows) {
        const group = groupInfo(row)
        if (!group) continue
        if (!allGroups.has(group.key)) allGroups.set(group.key, { key: group.key, label: group.label, count: 0 })
        allGroups.get(group.key).count += 1
      }
    }
    rows.sort((a, b) => {
      if (groupBy) {
        const ga = groupInfo(a)?.key || ''
        const gb = groupInfo(b)?.key || ''
        if (ga !== gb) return String(ga).localeCompare(String(gb))
      }
      const byTime = String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
      if (byTime) return byTime
      return String(b.id).localeCompare(String(a.id))
    })
    return { rows, groups: [...allGroups.values()], filteredTotal: rows.length }
  }

  list(query = {}) {
    const { rows, groups, filteredTotal } = this._filtered(query)
    const pageSize = Math.max(1, Math.min(100, Number(query.pageSize) || 20))
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
    const page = Math.max(1, Math.min(totalPages, Number(query.page) || 1))
    const start = (page - 1) * pageSize
    const items = rows.slice(start, start + pageSize)
    const statusCounts = {}
    for (const task of this.store.records) {
      const gen = this.library.generation(task.id)
      if (!gen || gen.deletedAt) continue
      statusCounts[task.status] = (statusCounts[task.status] || 0) + 1
    }
    const deletedCount = Object.values(this.library.state.generations).filter((gen) => gen.deletedAt && this.store.get(gen.id)).length
    return {
      items, total: filteredTotal, allTotal: this.store.records.length, page, pageSize, totalPages, groups,
      statusCounts, deletedCount,
      courses: this.library.allCourses().sort((a, b) => String(a.name).localeCompare(String(b.name))),
    }
  }

  /** Read-only id snapshot for "select all matching filters". */
  selection(query = {}) {
    const { rows } = this._filtered(query)
    const items = rows.map((row) => ({
      id: row.id,
      taskStatus: row.taskStatus,
      active: Boolean(row.active),
      deleted: Boolean(row.deleted),
      canDelete: Boolean(row.canDelete),
      canRestore: Boolean(row.deleted),
    }))
    return { items, total: items.length }
  }

  _resultsFor(ids, fn) {
    const results = []
    for (const id of ids) {
      try {
        const extra = fn(id)
        results.push({ id, ok: true, ...(extra || {}) })
      } catch (error) {
        results.push({ id, ok: false, code: error?.code || 'failed', message: error?.message || String(error) })
      }
    }
    return { results, allOk: results.every((r) => r.ok), anyOk: results.some((r) => r.ok) }
  }

  softDelete(rawIds) {
    const ids = uniqueIds(rawIds)
    const result = this._resultsFor(ids, (id) => {
      const task = this.store.get(id)
      if (!task) { const e = new Error(`未找到记录：${id}`); e.code = 'not_found'; throw e }
      if (ACTIVE_STATUSES.has(task.status)) { const e = new Error(`任务 ${id} 仍在进行，不能删除；请先完成或取消。`); e.code = 'active_task'; throw e }
      const gen = this.library.generation(id)
      if (!gen) { const e = new Error(`未找到记录索引：${id}`); e.code = 'not_found'; throw e }
      if (!gen.deletedAt) {
        const at = this.now().toISOString()
        this.library.softDelete(id, at)
        this.study.setGenerationSuspended(id, true)
        return { deletedAt: at }
      }
      this.study.setGenerationSuspended(id, true)
      return { deletedAt: gen.deletedAt, alreadyDeleted: true }
    })
    return result
  }

  restore(rawIds) {
    const ids = uniqueIds(rawIds)
    return this._resultsFor(ids, (id) => {
      const task = this.store.get(id)
      if (!task) { const e = new Error(`未找到记录：${id}`); e.code = 'not_found'; throw e }
      const gen = this.library.generation(id)
      if (!gen) { const e = new Error(`未找到记录索引：${id}`); e.code = 'not_found'; throw e }
      this.library.restore(id)
      this.study.setGenerationSuspended(id, false)
      return { restored: true }
    })
  }

  reassign(rawIds, { courseId = null, newCourseName = '' } = {}) {
    const ids = uniqueIds(rawIds)
    this.sync()
    let target = null
    if (String(newCourseName || '').trim()) target = this.library.ensureCourseByName(newCourseName)
    else if (courseId) target = this.library.course(String(courseId))
    if (!target) { const e = new Error('请选择目标课程，或填写要新建的课程名称。'); e.code = 'bad_course'; throw e }
    const result = this._resultsFor(ids, (id) => {
      const task = this.store.get(id)
      if (!task) { const e = new Error(`未找到记录：${id}`); e.code = 'not_found'; throw e }
      if (ACTIVE_STATUSES.has(task.status)) { const e = new Error(`任务 ${id} 仍在进行，不能调整归属；请先完成或取消。`); e.code = 'active_task'; throw e }
      const gen = this.library.generation(id)
      if (!gen) { const e = new Error(`未找到记录索引：${id}`); e.code = 'not_found'; throw e }
      this.library.setOverrideCourse(id, target.id)
      return { courseId: this.library.effectiveCourseId(this.library.generation(id)), courseName: this.library.course(this.library.effectiveCourseId(this.library.generation(id)))?.name || target.name }
    })
    return { ...result, target }
  }

  purge(rawIds, cleanup = {}) {
    const ids = uniqueIds(rawIds)
    this.sync()
    const pluginData = cleanup?.pluginData === true
    const deletePdf = cleanup?.pdf === true
    const results = []
    for (const id of ids) {
      try {
        const task = this.store.get(id)
        if (!task) { const e = new Error(`未找到记录：${id}`); e.code = 'not_found'; throw e }
        if (ACTIVE_STATUSES.has(task.status)) { const e = new Error(`任务 ${id} 仍在进行，不能彻底删除；请先完成或取消。`); e.code = 'active_task'; throw e }
        let pdfPath = null
        if (deletePdf) {
          const artifactPdf = task.artifacts?.pdf
          const expected = task.result?.pdfPath || artifactPdf?.path || ''
          if (!artifactPdf?.path || !expected) { const e = new Error('该记录没有可验证的 PDF 产物，拒绝删除 PDF。'); e.code = 'pdf_unverified'; throw e }
          if (resolve(artifactPdf.path) !== resolve(expected)) { const e = new Error('记录中的 PDF 路径与任务产物不一致，拒绝删除。'); e.code = 'pdf_path_mismatch'; throw e }
          pdfPath = resolve(artifactPdf.path)
          if (extname(pdfPath).toLowerCase() !== '.pdf') { const e = new Error('产物不是 .pdf 文件，拒绝删除。'); e.code = 'pdf_not_pdf'; throw e }
          const allowedRoot = task.outputRoot || task.cwd
          if (!allowedRoot || !isPathInside(allowedRoot, pdfPath)) { const e = new Error('PDF 不在该任务的输出根内，拒绝删除。'); e.code = 'pdf_outside_root'; throw e }
          if (!existsSync(pdfPath)) { const e = new Error(`PDF 已不存在：${pdfPath}`); e.code = 'pdf_missing'; throw e }
          const info = lstatSync(pdfPath)
          if (!info.isFile()) { const e = new Error('PDF 路径不是普通文件，拒绝删除。'); e.code = 'pdf_not_file'; throw e }
          if (!artifactPdf.sha256) { const e = new Error('记录缺少 PDF 哈希，无法验证，拒绝删除。'); e.code = 'pdf_hash_missing'; throw e }
          const actual = sha256File(pdfPath)
          if (actual !== artifactPdf.sha256) { const e = new Error('PDF 与记录中的哈希不一致，文件可能已被修改，拒绝删除。'); e.code = 'pdf_hash_mismatch'; throw e }
        }
        const otherAlive = this.store.records.filter((other) => {
          if (other.id === id) return false
          const otherGen = this.library.generation(other.id)
          return !otherGen?.deletedAt
        })
        const cacheDir = task.cacheDir ? resolve(task.cacheDir) : null
        const cacheShared = Boolean(cacheDir && otherAlive.some((other) => other.cacheDir && resolve(other.cacheDir) === cacheDir))
        const referencedArtifacts = new Set()
        for (const other of otherAlive) {
          for (const key of ['markdown', 'html', 'sources']) {
            const p = other.artifacts?.[key]?.path
            if (p) referencedArtifacts.add(resolve(p))
          }
        }
        const uniqueArtifacts = []
        for (const key of ['markdown', 'html', 'sources']) {
          const p = task.artifacts?.[key]?.path
          if (!p) continue
          const abs = resolve(p)
          if (referencedArtifacts.has(abs)) continue
          if (cacheDir && !isPathInside(cacheDir, abs)) continue
          uniqueArtifacts.push(abs)
        }
        // Validate the PDF before any mutation; then delete it first so a
        // failure leaves the record (and all references) intact.
        if (pdfPath) unlinkSync(pdfPath)
        this.study.deleteGeneration(id)
        this.library.removeGeneration(id)
        this.store.purge(id)
        const warnings = []
        if (pluginData) {
          try {
            if (cacheDir && !cacheShared && existsSync(cacheDir)) rmSync(cacheDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
            else for (const file of uniqueArtifacts) { try { rmSync(file, { force: true }) } catch (error) { warnings.push(`${file}: ${error?.message || error}`) } }
          } catch (error) { warnings.push(error?.message || String(error)) }
        }
        this.library.pruneEmptyVirtualCourses()
        try { this.onPurge(id) } catch {}
        results.push({ id, ok: true, pdfDeleted: Boolean(pdfPath), pluginDataCleaned: pluginData, sharedCacheKept: pluginData && cacheShared, warnings })
      } catch (error) {
        results.push({ id, ok: false, code: error?.code || 'failed', message: error?.message || String(error) })
      }
    }
    return { results, allOk: results.every((r) => r.ok), anyOk: results.some((r) => r.ok) }
  }
}
