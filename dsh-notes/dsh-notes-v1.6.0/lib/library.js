import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { cleanInline, normalizeForMatch, readJson, sha1, writeJson } from './util.js'

export const LIBRARY_VERSION = 1

/** Canonical absolute folder path used as the physical course identity. */
export function canonicalFolderPath(folderPath) {
  return resolve(String(folderPath || '')).replace(/\\/g, '/').replace(/\/+$/, '')
}

export function courseIdForFolder(folderPath) {
  const canonical = canonicalFolderPath(folderPath)
  const comparable = process.platform === 'win32' ? canonical.toLowerCase() : canonical
  return `folder:${sha1(comparable).slice(0, 16)}`
}

export function courseIdForVirtual(name) {
  return `virtual:${sha1(normalizeForMatch(name || '未分类')).slice(0, 16)}`
}

export function assetIdentity(task) {
  if (!task) return null
  let key = String(task.videoKey || '').trim()
  if (!key && task.bvid && task.page) key = `bvid:${task.bvid}:p${task.page}`
  if (!key && task.provider && task.videoId) key = `${task.provider}:${task.videoId}:p${task.page || 1}`
  if (!key) return null
  let provider = task.provider || ''
  let externalId = ''
  let page = Number(task.page) || null
  const bili = key.match(/^bvid:([^:]+):p(\d+)$/)
  if (bili) {
    provider = 'bilibili'
    externalId = bili[1]
    page = Number(bili[2])
  } else if (key.startsWith('ytdlp:')) {
    provider = provider || 'ytdlp'
    externalId = key
    page = page || 1
  }
  return { assetId: `asset:${sha1(key).slice(0, 16)}`, provider: provider || 'unknown', externalId: externalId || key, page, key }
}

export function normalizeTags(tags) {
  if (!Array.isArray(tags)) throw new Error('标签必须是字符串数组。')
  const result = []
  for (const raw of tags) {
    const tag = cleanInline(raw)
    if (!tag) continue
    if (tag.length > 24) throw new Error('单个标签最多 24 个字符。')
    if (!result.includes(tag)) result.push(tag)
  }
  if (result.length > 10) throw new Error('每份笔记最多 10 个手工标签。')
  return result
}

export function isPathInside(root, target) {
  const r = resolve(root)
  const t = resolve(target)
  if (process.platform === 'win32') {
    const rl = r.toLowerCase()
    const tl = t.toLowerCase()
    return tl === rl || tl.startsWith(rl.endsWith('\\') ? rl : `${rl}\\`)
  }
  return t === r || t.startsWith(r.endsWith('/') ? r : `${r}/`)
}

export function normalizeSearchText(text) {
  return String(text ?? '').toLowerCase()
}

export function timestampSeconds(value) {
  const bits = String(value).trim().split(':').map(Number)
  if (bits.some((n) => !Number.isFinite(n) || n < 0)) return null
  if (bits.length === 2) return bits[0] * 60 + bits[1]
  if (bits.length === 3) return bits[0] * 3600 + bits[1] * 60 + bits[2]
  return null
}

/**
 * Parse the plugin's Markdown note into stable blocks. This is deterministic,
 * local and never calls a model. Old drafts can therefore be indexed lazily.
 */
export function parseNoteMarkdown(markdown, meta = {}) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  const sections = []
  let section = ''
  let paragraph = []
  let paragraphKind = ''
  let fence = false
  let code = []
  let index = 0

  const pushBlock = (kind, text, extra = {}) => {
    const clean = String(text ?? '').trim()
    if (!clean) return
    index += 1
    blocks.push({ id: `b${index}`, kind, section, text: clean, ...extra })
  }
  const flushParagraph = () => {
    if (paragraph.length) {
      pushBlock(paragraphKind || 'paragraph', paragraph.join(' ').trim())
      paragraph = []
      paragraphKind = ''
    }
  }
  const pushSection = (title) => {
    const name = cleanInline(title)
    if (name && sections[sections.length - 1] !== name) sections.push(name)
  }

  for (const line of lines) {
    const trimmed = line.trim()
    if (/^```/.test(trimmed)) {
      flushParagraph()
      if (!fence) { fence = true; code = [] }
      else {
        fence = false
        pushBlock('code', code.join('\n'))
        code = []
      }
      continue
    }
    if (fence) { code.push(line); continue }
    if (!trimmed) { flushParagraph(); continue }
    const heading = trimmed.match(/^(#{1,6})\s+(.+?)\s*$/)
    if (heading) {
      flushParagraph()
      const level = heading[1].length
      const text = cleanInline(heading[2])
      if (level >= 2) {
        section = text
        pushSection(text)
      }
      pushBlock('heading', text, { level })
      continue
    }
    const list = trimmed.match(/^(?:[-*+]\s+|\d+[.、)]\s+)(.+)$/)
    if (list) {
      flushParagraph()
      pushBlock('list', list[1].trim())
      continue
    }
    if (/^\|/.test(trimmed) && /\|/.test(trimmed.slice(1))) {
      flushParagraph()
      pushBlock('table', trimmed.replace(/^\||\|$/g, '').replace(/\|/g, ' · ').trim())
      continue
    }
    paragraph.push(trimmed.replace(/^>\s?/, ''))
    paragraphKind = 'paragraph'
  }
  if (fence && code.length) pushBlock('code', code.join('\n'))
  flushParagraph()

  const plainText = blocks.map((block) => block.text).join('\n')
  const knowledgePoints = blocks
    .filter((block) => block.section && ((block.kind === 'heading' && block.level >= 3) || block.kind === 'list'))
    .map((block) => ({ id: block.id, text: block.text, section: block.section, kind: block.kind }))
  const metaFields = {}
  for (const line of lines) {
    const field = line.match(/^-\s*(视频标题|来源链接|视频来源|UP 主|作者|课程类型|整理日期)：\s*(.+?)\s*$/)
    if (field) metaFields[field[1]] = field[2]
  }
  return {
    version: 1,
    generationId: meta.generationId || null,
    assetId: meta.assetId || null,
    title: metaFields['视频标题'] || meta.title || '',
    sourceUrl: metaFields['来源链接'] || meta.sourceUrl || '',
    provider: meta.provider || '',
    courseName: metaFields['课程类型'] || meta.courseName || '',
    blocks,
    sections,
    knowledgePoints,
    plainText,
    metaFields,
    parsedAt: new Date().toISOString(),
  }
}

export class Library {
  constructor({ dataDir, store, log = () => {}, now = () => new Date() }) {
    this.dataDir = dataDir
    this.store = store
    this.log = log
    this.now = now
    this.dir = join(dataDir, 'library')
    this.file = join(this.dir, 'state.json')
    this.docsDir = join(this.dir, 'note-docs')
    this.docs = new Map()
    this.state = this._load()
    this.syncFromStore()
  }

  _load() {
    const raw = readJson(this.file, null)
    if (raw && raw.version === LIBRARY_VERSION && raw.courses && raw.assets && raw.generations) {
      return {
        version: LIBRARY_VERSION,
        updatedAt: raw.updatedAt || this.now().toISOString(),
        courses: raw.courses,
        assets: raw.assets,
        generations: raw.generations,
      }
    }
    return { version: LIBRARY_VERSION, updatedAt: this.now().toISOString(), courses: {}, assets: {}, generations: {} }
  }

  _save() {
    this.state.updatedAt = this.now().toISOString()
    writeJson(this.file, this.state)
  }

  _docFile(id) { return join(this.docsDir, `${String(id).replace(/[^a-zA-Z0-9._-]/g, '_')}.json`) }

  _ensureCourse(courseId, { name, folderPath = null, virtual = false } = {}) {
    if (!courseId) return null
    let course = this.state.courses[courseId]
    const fallbackName = name || (folderPath ? basename(folderPath) : '未分类')
    if (!course) {
      course = { id: courseId, name: cleanInline(fallbackName) || '未分类', folderPath: folderPath ? resolve(folderPath) : null, virtual: !!virtual, createdAt: this.now().toISOString() }
      this.state.courses[courseId] = course
      return course
    }
    if (!course.folderPath && folderPath) course.folderPath = resolve(folderPath)
    if (name && cleanInline(name) && course.name !== cleanInline(name)) course.name = cleanInline(name)
    return course
  }

  _taskMeta(task) {
    const identity = assetIdentity(task)
    const folderPath = task.result?.folderPath || task.args?.targetDir || null
    const originalCourseId = folderPath ? courseIdForFolder(folderPath) : null
    const courseName = cleanInline(task.result?.courseType || (folderPath ? basename(folderPath) : ''))
    return { identity, folderPath, originalCourseId, courseName }
  }

  _syncTask(task, seen) {
    const meta = this._taskMeta(task)
    let changed = false
    if (meta.identity) {
      let asset = this.state.assets[meta.identity.assetId]
      if (!asset) {
        asset = {
          id: meta.identity.assetId, provider: meta.identity.provider, externalId: meta.identity.externalId,
          page: meta.identity.page, videoKey: meta.identity.key, title: task.title || '', duration: null,
          canonicalUrl: task.canonicalUrl || task.args?.url || '', tags: [], createdAt: task.createdAt || this.now().toISOString(),
          updatedAt: this.now().toISOString(), lastOpenedAt: null,
        }
        this.state.assets[asset.id] = asset
        changed = true
      } else {
        if (task.title && asset.title !== task.title) { asset.title = task.title; changed = true }
        if ((task.canonicalUrl || task.args?.url) && asset.canonicalUrl !== (task.canonicalUrl || task.args?.url)) {
          asset.canonicalUrl = task.canonicalUrl || task.args?.url; changed = true
        }
        if (task.provider && asset.provider !== task.provider) { asset.provider = task.provider; changed = true }
      }
    }
    if (meta.originalCourseId) {
      const before = this.state.courses[meta.originalCourseId]
      this._ensureCourse(meta.originalCourseId, { name: meta.courseName, folderPath: meta.folderPath })
      if (!before) changed = true
    }
    const previous = this.state.generations[task.id]
    const next = {
      id: task.id,
      taskId: task.id,
      assetId: meta.identity?.assetId || null,
      originalCourseId: meta.originalCourseId || null,
      overrideCourseId: previous?.overrideCourseId || null,
      title: task.title || previous?.title || '',
      provider: task.provider || meta.identity?.provider || previous?.provider || '',
      page: task.page || meta.identity?.page || previous?.page || null,
      version: task.generationVersion || previous?.version || null,
      status: task.status,
      revisionId: task.artifacts?.transcriptRevisionId || task.revisionId || previous?.revisionId || null,
      createdAt: task.createdAt || previous?.createdAt || this.now().toISOString(),
      completedAt: task.completedAt || previous?.completedAt || null,
      deletedAt: previous?.deletedAt || null,
      updatedAt: task.updatedAt || previous?.updatedAt || null,
      hasNoteDoc: previous?.hasNoteDoc || false,
      noteDocSource: previous?.noteDocSource || null,
    }
    if (JSON.stringify(previous) !== JSON.stringify(next)) changed = true
    this.state.generations[task.id] = next
    seen.add(task.id)
    return changed
  }

  syncFromStore(records = this.store?.records || []) {
    let changed = false
    const seen = new Set()
    for (const task of records) {
      if (!task?.id) continue
      if (this._syncTask(task, seen)) changed = true
    }
    for (const id of Object.keys(this.state.generations)) {
      if (!seen.has(id)) {
        delete this.state.generations[id]
        this._removeDocCache(id)
        changed = true
      }
    }
    if (changed) this._save()
    return this
  }

  _removeDocCache(id) {
    this.docs.delete(id)
    try { rmSync(this._docFile(id), { force: true }) } catch {}
  }

  generation(id) { return this.state.generations[id] || null }

  effectiveCourseId(gen) { return gen?.overrideCourseId || gen?.originalCourseId || null }

  course(id) { return id ? this.state.courses[id] || null : null }

  asset(id) { return id ? this.state.assets[id] || null : null }

  _liveTasks() { return this.store?.records || [] }

  _liveCompletedGenerations() {
    const out = []
    for (const gen of Object.values(this.state.generations)) {
      if (gen.deletedAt) continue
      if (gen.status !== 'completed') continue
      const task = this.store.get(gen.id)
      if (!task || task.status !== 'completed') continue
      out.push({ gen, task })
    }
    return out
  }

  allCourses() {
    return Object.values(this.state.courses).map((course) => ({ ...course }))
  }

  courseViews() {
    const result = []
    const byCourse = new Map()
    for (const { gen, task } of this._liveCompletedGenerations()) {
      const courseId = this.effectiveCourseId(gen)
      if (!courseId) continue
      const course = this.course(courseId)
      if (!course) continue
      if (!byCourse.has(courseId)) byCourse.set(courseId, { course, assets: new Map(), versions: 0, latestAt: '' })
      const bucket = byCourse.get(courseId)
      bucket.versions += 1
      if (gen.assetId && !bucket.assets.has(gen.assetId)) {
        const asset = this.asset(gen.assetId)
        bucket.assets.set(gen.assetId, {
          id: gen.assetId, title: asset?.title || gen.title || '', tags: asset?.tags || [],
          latestTitle: task.title || gen.title || asset?.title || '', lastOpenedAt: asset?.lastOpenedAt || null,
          versions: 0, latestAt: '',
        })
      }
      const assetRow = bucket.assets.get(gen.assetId)
      if (assetRow) {
        assetRow.versions += 1
        if (String(gen.completedAt || gen.createdAt) > String(assetRow.latestAt || '')) assetRow.latestAt = gen.completedAt || gen.createdAt
      }
      const time = gen.completedAt || gen.createdAt || ''
      if (time > bucket.latestAt) bucket.latestAt = time
    }
    for (const bucket of byCourse.values()) {
      const assets = [...bucket.assets.values()].sort((a, b) => String(b.latestAt || '').localeCompare(String(a.latestAt || '')))
      result.push({
        ...bucket.course,
        videoCount: bucket.assets.size,
        versionCount: bucket.versions,
        latestAt: bucket.latestAt,
        assets: assets.map(({ versions, ...asset }) => asset),
      })
    }
    return result.sort((a, b) => String(b.latestAt || '').localeCompare(String(a.latestAt || '')))
  }

  _generationView(gen) {
    const task = this.store.get(gen.id)
      const asset = this.asset(gen.assetId)
      const effective = this.effectiveCourseId(gen)
      const course = this.course(effective)
      const originalCourse = this.course(gen.originalCourseId)
    const pdfPath = task?.result?.pdfPath || task?.artifacts?.pdf?.path || ''
    return {
      id: gen.id,
      taskId: gen.id,
      assetId: gen.assetId,
      title: task?.title || gen.title || asset?.title || '',
      version: gen.version,
      status: gen.status,
      createdAt: gen.createdAt,
      completedAt: gen.completedAt,
      revisionId: gen.revisionId,
      summary: task?.result?.summary || '',
      pdfPath,
      pdfExists: pdfPath ? existsSync(pdfPath) : false,
      pdfMissing: Boolean(pdfPath && !existsSync(pdfPath)),
      folderPath: task?.result?.folderPath || task?.args?.targetDir || '',
      courseType: task?.result?.courseType || originalCourse?.name || '',
      courseId: effective,
      courseName: course?.name || originalCourse?.name || '',
      originalCourseName: originalCourse?.name || task?.result?.courseType || '',
      originalCourseId: gen.originalCourseId,
      overrideCourseId: gen.overrideCourseId,
      reassigned: Boolean(gen.overrideCourseId && gen.overrideCourseId !== gen.originalCourseId),
      deletedAt: gen.deletedAt || null,
      hasNoteDoc: !!gen.hasNoteDoc,
      provider: task?.provider || gen.provider || '',
      page: task?.page || gen.page || null,
      error: task?.error || '',
      detail: task?.detail || '',
      phase: task?.phase || '',
      progress: task?.progress?.percent ?? null,
      url: task?.args?.url || task?.canonicalUrl || '',
      fileName: task?.fileName || task?.args?.fileName || null,
      artifacts: task?.artifacts || null,
      taskStatus: task?.status || gen.status,
      tags: asset?.tags || [],
    }
  }

  generationView(id) {
    const gen = this.generation(id)
    return gen ? this._generationView(gen) : null
  }

  courseDetail(courseId) {
    const course = this.course(courseId)
    if (!course) return null
    const byAsset = new Map()
    for (const { gen, task } of this._liveCompletedGenerations()) {
      if (this.effectiveCourseId(gen) !== courseId) continue
      if (!gen.assetId) continue
      const asset = this.asset(gen.assetId) || { id: gen.assetId, title: task.title || gen.title, tags: [], lastOpenedAt: null }
      if (!byAsset.has(gen.assetId)) byAsset.set(gen.assetId, { ...asset, generations: [], lastOpenedAt: asset.lastOpenedAt || null })
      byAsset.get(gen.assetId).generations.push(this._generationView(gen))
    }
    const assets = [...byAsset.values()].map((asset) => {
      const generations = asset.generations.sort((a, b) => {
        const av = Number(a.version) || 0
        const bv = Number(b.version) || 0
        if (av !== bv) return bv - av
        return String(b.completedAt || b.createdAt).localeCompare(String(a.completedAt || a.createdAt))
      })
      const latest = generations[0]
      return {
        ...asset, title: latest?.title || asset.title,
        generations,
        latestGenerationId: latest?.id || null,
        latestSummary: latest?.summary || '',
        latestAt: latest?.completedAt || latest?.createdAt || '',
      }
    }).sort((a, b) => String(b.latestAt || '').localeCompare(String(a.latestAt || '')))
    return { ...course, assets, videoCount: assets.length, versionCount: assets.reduce((n, a) => n + a.generations.length, 0) }
  }

  assetDetail(assetId, generationId = null) {
    const asset = this.asset(assetId)
    if (!asset) return null
    const generations = []
    for (const { gen, task } of this._liveCompletedGenerations()) {
      if (gen.assetId !== assetId) continue
      generations.push(this._generationView(gen))
    }
    generations.sort((a, b) => {
      const av = Number(a.version) || 0
      const bv = Number(b.version) || 0
      if (av !== bv) return bv - av
      return String(b.completedAt || b.createdAt).localeCompare(String(a.completedAt || a.createdAt))
    })
    const selected = generations.find((g) => g.id === generationId) || generations[0] || null
    const doc = selected ? this.getNoteDoc(selected.id) : null
    return { ...asset, generations, selectedGenerationId: selected?.id || null, noteDoc: doc }
  }

  markOpened(assetId, generationId = null) {
    const asset = this.asset(assetId)
    if (!asset) throw new Error('未找到该笔记资产。')
    if (generationId) {
      const gen = this.generation(generationId)
      if (!gen || gen.assetId !== assetId) throw new Error('该版本不属于这个笔记资产。')
    }
    asset.lastOpenedAt = this.now().toISOString()
    asset.updatedAt = asset.lastOpenedAt
    this._save()
    return asset
  }

  setTags(assetId, tags) {
    const asset = this.asset(assetId)
    if (!asset) throw new Error('未找到该笔记资产。')
    asset.tags = normalizeTags(tags)
    asset.updatedAt = this.now().toISOString()
    this._save()
    return asset
  }

  tasksForGeneration(id) { return this.store.get(id) || null }

  getNoteDoc(generationId) {
    const id = String(generationId || '')
    const gen = this.generation(id)
    if (!gen) return null
    const cached = this.docs.get(id)
    const task = this.store.get(id)
    const markdownPath = task?.artifacts?.markdown?.path || null
    if (cached && cached.generationId === id && (!markdownPath || cached.sourcePath === markdownPath)) return cached
    const onDisk = readJson(this._docFile(id), null)
    if (onDisk && onDisk.version === 1 && onDisk.generationId === id && (!markdownPath || onDisk.sourcePath === markdownPath)) {
      this.docs.set(id, onDisk)
      if (!gen.hasNoteDoc) { gen.hasNoteDoc = true; gen.noteDocSource = markdownPath || null; this._save() }
      return onDisk
    }
    if (!task || task.status !== 'completed' || !markdownPath || !existsSync(markdownPath)) return null
    try {
      const markdown = readFileSync(markdownPath, 'utf8')
      const doc = parseNoteMarkdown(markdown, { generationId: id, assetId: gen.assetId, title: task.title || gen.title, provider: task.provider || gen.provider })
      doc.sourcePath = markdownPath
      doc.sourceStat = statSync(markdownPath).size
      this.docs.set(id, doc)
      mkdirSync(this.docsDir, { recursive: true })
      writeJson(this._docFile(id), doc)
      if (!gen.hasNoteDoc || gen.noteDocSource !== markdownPath) {
        gen.hasNoteDoc = true
        gen.noteDocSource = markdownPath
        this._save()
      }
      return doc
    } catch (error) {
      this.log(`笔记正文解析失败（${id}）：${error?.message || error}`)
      return null
    }
  }

  noteDocFor(id) { return this.getNoteDoc(id) }

  search(query, { courseId = null, limit = 30 } = {}) {
    const q = String(query ?? '').trim()
    if (!q) return { query: '', results: [], total: 0 }
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!terms.length) return { query: q, results: [], total: 0 }
    this.syncFromStore()
    const results = []
    for (const { gen, task } of this._liveCompletedGenerations()) {
      const effectiveCourse = this.effectiveCourseId(gen)
      if (courseId && effectiveCourse !== courseId) continue
      const course = this.course(effectiveCourse)
      const asset = this.asset(gen.assetId)
      const doc = this.getNoteDoc(gen.id)
      const title = task.title || gen.title || asset?.title || ''
      const tags = asset?.tags || []
      const summary = task.result?.summary || ''
      const blocks = doc?.blocks || []
      const haystack = [title, course?.name || '', summary, tags.join(' '), ...blocks.map((b) => b.text)].join('\n').toLowerCase()
      if (!terms.every((term) => haystack.includes(term))) continue
      const contentBlocks = blocks.filter((block) => block.section || block.kind === 'heading')
      let hitBlock = null
      let bestCount = 0
      for (const block of contentBlocks) {
        const text = block.text.toLowerCase()
        const count = terms.filter((term) => text.includes(term)).length
        if (count > bestCount) { bestCount = count; hitBlock = block }
        if (count === terms.length) break
      }
      if (!hitBlock && !terms.some((term) => [title, course?.name || '', summary, tags.join(' ')].join('\n').toLowerCase().includes(term))) continue
      const sourceText = hitBlock?.text || (terms.some((term) => title.toLowerCase().includes(term)) ? title : summary || tags.join(' '))
      const lower = sourceText.toLowerCase()
      let pos = -1
      for (const term of terms) { const p = lower.indexOf(term); if (p >= 0 && (pos < 0 || p < pos)) pos = p }
      const start = Math.max(0, pos - 60)
      const snippet = `${start > 0 ? '…' : ''}${sourceText.slice(start, start + 220)}${start + 220 < sourceText.length ? '…' : ''}`
      const score = (title.toLowerCase().includes(terms[0]) ? 5 : 0)
        + (course?.name?.toLowerCase().includes(terms[0]) ? 4 : 0)
        + (tags.join(' ').toLowerCase().includes(terms[0]) ? 3 : 0)
        + (summary.toLowerCase().includes(terms[0]) ? 2 : 0)
        + (hitBlock ? 1 : 0)
      results.push({
        generationId: gen.id, assetId: gen.assetId, courseId: effectiveCourse, courseName: course?.name || '',
        title, version: gen.version, revisionId: gen.revisionId, summary, snippet,
        section: hitBlock?.section || '', hitBlockId: hitBlock?.id || null, score,
        completedAt: gen.completedAt || gen.createdAt,
      })
    }
    results.sort((a, b) => (b.score - a.score) || String(b.completedAt).localeCompare(String(a.completedAt)))
    const list = results.slice(0, limit)
    return { query: q, total: results.length, results: list }
  }

  recentAssets(limit = 6) {
    const rows = []
    for (const asset of Object.values(this.state.assets)) {
      if (!asset.lastOpenedAt) continue
      const hasLive = this._liveCompletedGenerations().some(({ gen }) => gen.assetId === asset.id)
      if (!hasLive) continue
      rows.push({ id: asset.id, title: asset.title, tags: asset.tags, lastOpenedAt: asset.lastOpenedAt })
    }
    rows.sort((a, b) => String(b.lastOpenedAt).localeCompare(String(a.lastOpenedAt)))
    return rows.slice(0, limit)
  }

  liveGenerationIds() {
    return new Set(this._liveCompletedGenerations().map(({ gen }) => gen.id))
  }

  softDelete(id, at = this.now().toISOString()) {
    const gen = this.generation(id)
    if (!gen) throw new Error(`未找到记录：${id}`)
    gen.deletedAt = gen.deletedAt || at
    gen.updatedAt = at
    this._save()
    return gen
  }

  restore(id) {
    const gen = this.generation(id)
    if (!gen) throw new Error(`未找到记录：${id}`)
    gen.deletedAt = null
    gen.updatedAt = this.now().toISOString()
    this._save()
    return gen
  }

  setOverrideCourse(id, courseId) {
    const gen = this.generation(id)
    if (!gen) throw new Error(`未找到记录：${id}`)
    if (!courseId || courseId === gen.originalCourseId) gen.overrideCourseId = null
    else {
      if (!this.course(courseId)) throw new Error('目标课程不存在。')
      gen.overrideCourseId = courseId
    }
    gen.updatedAt = this.now().toISOString()
    this._save()
    return gen
  }

  ensureCourseByName(name) {
    const clean = cleanInline(name)
    if (!clean) throw new Error('课程名称不能为空。')
    if (clean.length > 80) throw new Error('课程名称过长。')
    const exact = Object.values(this.state.courses).find((course) => course.name === clean)
    if (exact) return exact
    const id = courseIdForVirtual(clean)
    this._ensureCourse(id, { name: clean, virtual: true })
    this._save()
    return this.course(id)
  }

  removeGeneration(id) {
    const gen = this.generation(id)
    if (!gen) return
    delete this.state.generations[id]
    this._removeDocCache(id)
    const assetId = gen.assetId
    if (assetId) {
      const stillUsed = Object.values(this.state.generations).some((other) => other.assetId === assetId)
      if (!stillUsed) delete this.state.assets[assetId]
    }
    this._save()
  }

  /** Remove orphan course entries that have neither a folder nor a live generation. */
  pruneEmptyVirtualCourses() {
    const used = new Set()
    for (const gen of Object.values(this.state.generations)) {
      const id = this.effectiveCourseId(gen)
      if (id) used.add(id)
    }
    let changed = false
    for (const [id, course] of Object.entries(this.state.courses)) {
      if (course.virtual && !used.has(id)) { delete this.state.courses[id]; changed = true }
    }
    if (changed) this._save()
  }
}
