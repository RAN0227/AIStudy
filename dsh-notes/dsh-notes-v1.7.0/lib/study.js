import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join as joinPath } from 'node:path'
import { cleanInline, formatTimestamp, parseFirstJson, readJson, writeJson } from './util.js'
import { applyRevision, readRevision } from './revisions.js'
import { callModelText, makeUserMessage, resolveStudyModel } from './llm.js'

export const STUDY_VERSION = 1
export const RATINGS = new Set(['again', 'hard', 'good', 'easy'])
const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE

export function normalizeEvidenceText(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000]+/gu, '')
    .replace(/[\p{P}]+/gu, '')
}

function cleanText(value, max = 4000) {
  return cleanInline(value).slice(0, max)
}

function evidenceList(value) {
  if (!Array.isArray(value)) return []
  return value
}

export function loadEvidenceContext({ task, log = () => {} }) {
  if (!task?.cacheDir) throw new Error('该版本没有可用的文稿缓存，无法生成带证据的学习包。')
  const original = readJson(joinPath(task.cacheDir, 'transcript-v1.json'), null)
  if (!original?.segments?.length) throw new Error('该版本没有可核验的原始文稿，无法生成学习包。')
  let transcript = original
  const revisionId = task.artifacts?.transcriptRevisionId || task.revisionId || null
  if (revisionId && revisionId !== 'original') {
    const revision = readRevision(task.cacheDir, revisionId)
    if (!revision) throw new Error(`找不到该版本引用的修订稿：${revisionId}`)
    transcript = applyRevision(original, revision)
  }
  let sources = null
  const sourcesPath = task.artifacts?.sources?.path
  if (sourcesPath && existsSync(sourcesPath)) sources = readJson(sourcesPath, null)
  if (!sources) {
    const fallback = joinPath(task.cacheDir, 'sources.json')
    if (existsSync(fallback)) sources = readJson(fallback, null)
  }
  const visualFindings = Array.isArray(sources?.visualFindings) ? sources.visualFindings : []
  return {
    transcript,
    segments: transcript.segments || [],
    visualFindings,
    revisionId: revisionId && revisionId !== 'original' ? revisionId : null,
    sourceUrl: task.canonicalUrl || task.args?.url || '',
    provider: task.provider || '',
    title: task.title || '',
  }
}

/**
 * Verify one model-provided evidence item against the locked transcript or the
 * recorded visual findings. Invalid evidence is rejected, never repaired.
 */
export function validateEvidence(raw, context) {
  if (!raw || typeof raw !== 'object') return null
  const quote = cleanText(raw.quote, 1200)
  if (!quote) return null
  const normalizedQuote = normalizeEvidenceText(quote)
  if (normalizedQuote.length < 3) return null
  const sourceType = String(raw.sourceType || 'transcript').toLowerCase()
  const start = Number(raw.start)
  const end = Number(raw.end ?? raw.start)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start) return null
  if (sourceType === 'visual') {
    let best = null
    for (const finding of context.visualFindings || []) {
      const time = Number(finding?.time)
      if (!Number.isFinite(time)) continue
      if (time < start - 15 || time > end + 15) continue
      const description = normalizeEvidenceText(finding?.description)
      if (description.includes(normalizedQuote)) {
        best = { time, description: cleanText(finding.description, 4000) }
        break
      }
    }
    if (!best) return null
    return {
      sourceType: 'visual', start: best.time, end: best.time, quote, revisionId: context.revisionId,
      findingTime: best.time, verifiedAt: new Date().toISOString(),
    }
  }
  if (sourceType !== 'transcript') return null
  const matched = (context.segments || []).filter((seg) => {
    const segStart = Number(seg.start) || 0
    const segEnd = Number(seg.end) || segStart
    return segStart <= end + 2 && segEnd >= start - 2
  })
  if (!matched.length) return null
  const joined = normalizeEvidenceText(matched.map((seg) => seg.text || '').join(''))
  if (!joined.includes(normalizedQuote)) return null
  return {
    sourceType: 'transcript', start, end, quote, revisionId: context.revisionId,
    verifiedAt: new Date().toISOString(),
  }
}

export function nextSchedule(item, rating, now = new Date()) {
  if (!RATINGS.has(rating)) throw new Error('未知复习评分。')
  const at = now instanceof Date ? now : new Date(now)
  const previous = {
    dueAt: item.dueAt || null, intervalDays: Number(item.intervalDays) || 0,
    ease: Number(item.ease) || 2.5, lapses: Number(item.lapses) || 0,
    reviewCount: Number(item.reviewCount) || 0, lastReviewedAt: item.lastReviewedAt || null,
  }
  let intervalDays = previous.intervalDays
  let ease = previous.ease
  let lapses = previous.lapses
  const first = !previous.reviewCount || intervalDays === 0
  let dueAt
  if (rating === 'again') {
    lapses += 1
    intervalDays = 0
    ease = Math.max(1.3, ease - 0.2)
    dueAt = new Date(at.getTime() + 10 * MINUTE)
  } else if (rating === 'hard') {
    intervalDays = first ? 1 : Math.max(1, Math.round(intervalDays * 0.6))
    ease = Math.max(1.3, ease - 0.15)
    dueAt = new Date(at.getTime() + intervalDays * DAY)
  } else if (rating === 'good') {
    intervalDays = first ? 3 : Math.max(intervalDays + 1, Math.round(intervalDays * ease))
    dueAt = new Date(at.getTime() + intervalDays * DAY)
  } else {
    intervalDays = first ? 7 : Math.max(intervalDays + 1, Math.round(intervalDays * ease * 1.3))
    ease = Math.min(2.8, ease + 0.15)
    dueAt = new Date(at.getTime() + intervalDays * DAY)
  }
  if (rating !== 'again') intervalDays = Math.min(365, intervalDays)
  return {
    ...previous, dueAt: dueAt.toISOString(), intervalDays, ease,
    lapses, reviewCount: previous.reviewCount + 1, lastReviewedAt: at.toISOString(),
  }
}

function packPrompt({ task, gen, doc, context }) {
  const transcriptLines = context.segments.map((seg) => `[${formatTimestamp(seg.start)}–${formatTimestamp(seg.end)}] ${cleanText(seg.text, 2000)}`).join('\n')
  const visualLines = context.visualFindings.map((f) => `[${formatTimestamp(f.time)}] ${cleanText(f.description, 2000)}`).join('\n') || '（无画面核对记录）'
  const markdown = doc?.plainText || ''
  return `你要为下面这份学习笔记生成主动回忆学习包。只能依据给出的笔记、带时间戳的文稿和画面核对记录，不得用常识补全或编造。

视频：${task.title || gen.title || '未知'}
课程：${task.result?.courseType || ''}
版本：v${gen.version ?? '?'}；修订：${context.revisionId || 'original'}
来源链接：${context.sourceUrl || ''}

要求：
1. 生成 5–10 张问答闪卡（front 问，back 答），以及 3–5 道四选一单选题（question、options 恰好 4 项、answerIndex 0–3、explanation）。
2. 每个题目/卡片必须带至少 1 条证据。证据必须能在给定文稿/画面记录中核验：
   - 文稿证据：sourceType="transcript"，start/end 为秒（数字），quote 是从对应时间范围文稿中截取的连续原文（不改写）。
   - 画面证据：sourceType="visual"，start/end 为该画面时间点（秒），quote 是画面核对记录 description 中的连续原文。
3. 先确保证据准确，再保证题目质量；不要给没有证据支持的题目。
4. 只输出一个合法 JSON 对象，不要代码块、不要解释：
{"cards":[{"front":"...","back":"...","evidence":[{"sourceType":"transcript","start":0,"end":10,"quote":"..."}]}],"quizzes":[{"question":"...","options":["A","B","C","D"],"answerIndex":0,"explanation":"...","evidence":[{"sourceType":"transcript","start":0,"end":10,"quote":"..."}]}]}

【笔记正文】
${cleanText(markdown, 30000)}

【带时间戳文稿】
${cleanText(transcriptLines, 60000)}

【画面核对记录】
${cleanText(visualLines, 12000)}`
}

function validateItems(parsed, context) {
  const rawCards = Array.isArray(parsed?.cards) ? parsed.cards : []
  const rawQuizzes = Array.isArray(parsed?.quizzes) ? parsed.quizzes : []
  const cards = []
  const quizzes = []
  let rejectedCards = 0
  let rejectedQuizzes = 0
  for (const raw of rawCards) {
    const front = cleanText(raw?.front, 1200)
    const back = cleanText(raw?.back, 4000)
    const rawEvidence = evidenceList(raw?.evidence)
    const evidence = []
    let valid = Boolean(front && back && rawEvidence.length)
    for (const entry of rawEvidence) {
      const checked = validateEvidence(entry, context)
      if (!checked) { valid = false; break }
      evidence.push(checked)
    }
    if (!valid) { rejectedCards += 1; continue }
    cards.push({ id: `card-${cards.length + 1}`, front, back, evidence })
  }
  for (const raw of rawQuizzes) {
    const question = cleanText(raw?.question, 1200)
    const options = Array.isArray(raw?.options) ? raw.options.map((x) => cleanText(x, 600)).filter(Boolean) : []
    const answerIndex = Number(raw?.answerIndex)
    const explanation = cleanText(raw?.explanation, 4000)
    const rawEvidence = evidenceList(raw?.evidence)
    const evidence = []
    let valid = Boolean(question && options.length === 4 && Number.isInteger(answerIndex) && answerIndex >= 0 && answerIndex <= 3 && rawEvidence.length)
    for (const entry of rawEvidence) {
      const checked = validateEvidence(entry, context)
      if (!checked) { valid = false; break }
      evidence.push(checked)
    }
    if (!valid) { rejectedQuizzes += 1; continue }
    quizzes.push({ id: `quiz-${quizzes.length + 1}`, question, options, answerIndex, explanation, evidence })
  }
  return { cards, quizzes, rejectedCards, rejectedQuizzes }
}

function publicItemContent(item, pack, { includeAnswer = false } = {}) {
  if (!pack) return null
  if (item.kind === 'card') {
    const card = pack.cards.find((x) => x.id === item.contentId)
    return card ? { front: card.front, back: card.back, evidence: card.evidence } : null
  }
  const quiz = pack.quizzes.find((x) => x.id === item.contentId)
  if (!quiz) return null
  const out = { question: quiz.question, options: quiz.options, evidence: quiz.evidence }
  if (includeAnswer) { out.answerIndex = quiz.answerIndex; out.explanation = quiz.explanation }
  return out
}

function formatEvidence(e) {
  const range = e.sourceType === 'visual' ? formatTimestamp(e.start) : `${formatTimestamp(e.start)}–${formatTimestamp(e.end)}`
  return `[${range} · ${e.sourceType}${e.revisionId ? ` · ${e.revisionId}` : ''}] ${e.quote}`
}

export class StudyStore {
  constructor({ dataDir, library, store, log = () => {}, now = () => new Date() }) {
    this.dataDir = dataDir
    this.library = library
    this.store = store
    this.log = log
    this.now = now
    this.dir = joinPath(dataDir, 'library')
    this.file = joinPath(this.dir, 'study.json')
    this.state = this._load()
  }

  _load() {
    const raw = readJson(this.file, null)
    if (raw && raw.version === STUDY_VERSION && raw.packs && raw.items) {
      return { version: STUDY_VERSION, packs: raw.packs, items: raw.items, reviews: Array.isArray(raw.reviews) ? raw.reviews : [], attempts: Array.isArray(raw.attempts) ? raw.attempts : [] }
    }
    return { version: STUDY_VERSION, packs: {}, items: {}, reviews: [], attempts: [] }
  }

  _save() { writeJson(this.file, this.state) }

  _nowDate() { return this.now() instanceof Date ? this.now() : new Date(this.now()) }

  _visibleGeneration(generationId) {
    const gen = this.library.generation(generationId)
    if (!gen || gen.deletedAt) return null
    const task = this.store.get(generationId)
    if (!task || task.status !== 'completed') return null
    return { gen, task }
  }

  listPacks(generationId) {
    const packs = Object.values(this.state.packs).filter((pack) => pack.generationId === generationId)
      .map((pack) => ({
        id: pack.id, generationId: pack.generationId, createdAt: pack.createdAt, model: pack.model,
        sourceRevisionId: pack.sourceRevisionId || null, cardCount: pack.cards.length, quizCount: pack.quizzes.length,
        dueCount: Object.values(this.state.items).filter((item) => item.packId === pack.id && !item.suspended && new Date(item.dueAt).getTime() <= this._nowDate().getTime()).length,
      }))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    return packs
  }

  pack(packId) {
    const pack = this.state.packs[packId]
    if (!pack) return null
    const gen = this.library.generation(pack.generationId)
    return {
      ...pack,
      courseId: gen ? this.library.effectiveCourseId(gen) : null,
      courseName: gen ? (this.library.course(this.library.effectiveCourseId(gen))?.name || '') : '',
      items: Object.values(this.state.items).filter((item) => item.packId === packId),
    }
  }

  async generatePack({ generationId, ctx, config, signal = null }) {
    this.library.syncFromStore()
    const visible = this._visibleGeneration(generationId)
    if (!visible) throw new Error('只有未删除的已完成笔记版本可以生成学习包。')
    const { gen, task } = visible
    const model = await resolveStudyModel(ctx, config)
    const context = loadEvidenceContext({ task, log: this.log })
    const doc = this.library.getNoteDoc(generationId)
    const prompt = packPrompt({ task, gen, doc, context })
    const raw = await callModelText(ctx, model, {
      system: '你是严谨的学习助教。所有题目与答案必须有给出的原文或画面证据支撑；证据不足就不要出题。只输出合法 JSON 对象。',
      messages: [makeUserMessage(prompt)],
      maxTokens: 12000,
      reasoningEffort: 'low',
      timeoutMs: 300000,
      signal,
      purpose: 'dsh-notes-study-pack',
    })
    const parsed = parseFirstJson(raw)
    if (!parsed) throw new Error('模型没有返回可解析的学习包 JSON。')
    const { cards, quizzes, rejectedCards, rejectedQuizzes } = validateItems(parsed, context)
    if (cards.length < 5 || quizzes.length < 3) {
      const error = new Error(`有效闪卡 ${cards.length} 张、有效短测 ${quizzes.length} 道；至少需要 5 张闪卡与 3 道短测。已被拒绝：${rejectedCards} 卡、${rejectedQuizzes} 题。`)
      error.code = 'study_insufficient'
      throw error
    }
    const at = this._nowDate().toISOString()
    const sameGen = Object.keys(this.state.packs).filter((id) => this.state.packs[id].generationId === generationId)
    let seq = sameGen.length + 1
    while (this.state.packs[`pack-${generationId}-v${seq}`]) seq += 1
    const packId = `pack-${generationId}-v${seq}`
    const pack = {
      id: packId, generationId, assetId: gen.assetId, createdAt: at,
      model: `${model.provider}/${model.model}`, sourceRevisionId: context.revisionId,
      cards, quizzes,
    }
    this.state.packs[packId] = pack
    for (const card of cards) {
      const id = `item-${packId}-${card.id}`
      this.state.items[id] = {
        id, packId, generationId, kind: 'card', contentId: card.id, dueAt: at,
        intervalDays: 0, ease: 2.5, lapses: 0, reviewCount: 0, lastReviewedAt: null, suspended: false, createdAt: at,
      }
    }
    for (const quiz of quizzes) {
      const id = `item-${packId}-${quiz.id}`
      this.state.items[id] = {
        id, packId, generationId, kind: 'quiz', contentId: quiz.id, dueAt: at,
        intervalDays: 0, ease: 2.5, lapses: 0, reviewCount: 0, lastReviewedAt: null, suspended: false, createdAt: at,
      }
    }
    this._save()
    return { pack, rejected: { cards: rejectedCards, quizzes: rejectedQuizzes } }
  }

  _itemView(item) {
    const pack = this.state.packs[item.packId]
    if (!pack) return null
    const gen = this.library.generation(item.generationId)
    const task = this.store.get(item.generationId)
    const courseId = gen ? this.library.effectiveCourseId(gen) : null
    const content = publicItemContent(item, pack, { includeAnswer: false })
    if (!content) return null
    return {
      id: item.id, kind: item.kind, packId: item.packId, generationId: item.generationId,
      contentId: item.contentId,
      courseId, courseName: courseId ? this.library.course(courseId)?.name || '' : '',
      sourceUrl: task?.canonicalUrl || task?.args?.url || '', provider: task?.provider || '',
      dueAt: item.dueAt, intervalDays: item.intervalDays, ease: item.ease, lapses: item.lapses,
      reviewCount: item.reviewCount, lastReviewedAt: item.lastReviewedAt, ...content,
    }
  }

  dueItems({ courseId = null, limit = 100 } = {}) {
    const at = this._nowDate().getTime()
    const result = []
    for (const item of Object.values(this.state.items)) {
      if (item.suspended) continue
      const visible = this._visibleGeneration(item.generationId)
      if (!visible) continue
      if (new Date(item.dueAt).getTime() > at) continue
      if (courseId && this.library.effectiveCourseId(visible.gen) !== courseId) continue
      const view = this._itemView(item)
      if (view) result.push(view)
    }
    result.sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
    return result.slice(0, limit)
  }

  dueCount(courseId = null) { return this.dueItems({ courseId, limit: 10000 }).length }

  /** Read-only aggregate used by the Course center's "due" asset filter. */
  dueCountsByAsset(courseId = null) {
    const at = this._nowDate().getTime()
    const counts = new Map()
    for (const item of Object.values(this.state.items)) {
      if (item.suspended) continue
      const visible = this._visibleGeneration(item.generationId)
      if (!visible) continue
      if (courseId && this.library.effectiveCourseId(visible.gen) !== courseId) continue
      if (new Date(item.dueAt).getTime() > at) continue
      const assetId = visible.gen.assetId
      if (!assetId) continue
      counts.set(assetId, (counts.get(assetId) || 0) + 1)
    }
    return Object.fromEntries(counts)
  }

  review(itemId, rating) {
    const item = this.state.items[itemId]
    if (!item) throw new Error('未找到复习项。')
    if (item.suspended) throw new Error('该复习项的来源版本已移入回收站，恢复来源后才能复习。')
    const schedule = nextSchedule(item, rating, this._nowDate())
    Object.assign(item, schedule)
    const at = this._nowDate().toISOString()
    this.state.reviews.push({ id: `rev-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, itemId, packId: item.packId, generationId: item.generationId, rating, at, dueAt: schedule.dueAt, intervalDays: schedule.intervalDays, ease: schedule.ease })
    if (this.state.reviews.length > 50000) this.state.reviews.splice(0, this.state.reviews.length - 50000)
    this._save()
    return { item: { ...item }, card: this._itemView(item), dueAt: schedule.dueAt }
  }

  attemptQuiz(quizId, answerIndex) {
    const index = Number(answerIndex)
    if (!Number.isInteger(index) || index < 0 || index > 3) throw new Error('答案必须是 0–3 的选项序号。')
    let found = null
    for (const pack of Object.values(this.state.packs)) {
      const quiz = pack.quizzes.find((q) => q.id === quizId)
      if (quiz) { found = { pack, quiz }; break }
    }
    if (!found) throw new Error('未找到该短测题。')
    const item = Object.values(this.state.items).find((x) => x.packId === found.pack.id && x.contentId === quizId && x.kind === 'quiz')
    if (!item) throw new Error('未找到该短测题的复习记录。')
    if (item.suspended) throw new Error('该短测的来源版本已移入回收站，恢复来源后才能作答。')
    const correct = index === found.quiz.answerIndex
    const at = this._nowDate()
    const schedule = nextSchedule(item, correct ? 'good' : 'again', at)
    Object.assign(item, schedule)
    const iso = at.toISOString()
    this.state.attempts.push({ id: `att-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, quizItemId: item.id, quizId, packId: found.pack.id, generationId: item.generationId, answerIndex: index, correct, at: iso, dueAt: schedule.dueAt })
    this.state.reviews.push({ id: `rev-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}-quiz`, itemId: item.id, packId: found.pack.id, generationId: item.generationId, rating: correct ? 'good' : 'again', at: iso, dueAt: schedule.dueAt, intervalDays: schedule.intervalDays, ease: schedule.ease })
    if (this.state.attempts.length > 20000) this.state.attempts.splice(0, this.state.attempts.length - 20000)
    if (this.state.reviews.length > 50000) this.state.reviews.splice(0, this.state.reviews.length - 50000)
    this._save()
    return { correct, answerIndex: found.quiz.answerIndex, explanation: found.quiz.explanation || '', evidence: found.quiz.evidence, item: { ...item }, dueAt: schedule.dueAt }
  }

  setGenerationSuspended(generationId, suspended) {
    let changed = false
    for (const item of Object.values(this.state.items)) {
      if (item.generationId !== generationId) continue
      if (item.suspended !== suspended) { item.suspended = suspended; changed = true }
    }
    if (changed) this._save()
    return changed
  }

  deleteGeneration(generationId) {
    const packIds = new Set(Object.values(this.state.packs).filter((pack) => pack.generationId === generationId).map((pack) => pack.id))
    if (!packIds.size) return
    for (const id of packIds) delete this.state.packs[id]
    for (const [id, item] of Object.entries(this.state.items)) if (packIds.has(item.packId)) delete this.state.items[id]
    this.state.reviews = this.state.reviews.filter((r) => !packIds.has(r.packId))
    this.state.attempts = this.state.attempts.filter((a) => !packIds.has(a.packId))
    this._save()
  }

  exportPack(packId, format = 'md') {
    const pack = this.pack(packId)
    if (!pack) throw new Error('未找到该学习包。')
    const tags = [pack.courseName || 'dsh-notes'].map((x) => cleanInline(x).replace(/[,\s]+/g, '_')).join(' ')
    if (format === 'tsv') {
      const rows = []
      for (const card of pack.cards) {
        rows.push([card.front, `${card.back}\n证据：${card.evidence.map(formatEvidence).join('；')}`, tags, card.evidence.map(formatEvidence).join('；')])
      }
      for (const quiz of pack.quizzes) {
        const options = quiz.options.map((option, i) => `${String.fromCharCode(65 + i)}. ${option}`).join('\n')
        rows.push([quiz.question, `${options}\n答案：${String.fromCharCode(65 + quiz.answerIndex)}. ${quiz.options[quiz.answerIndex]}\n解析：${quiz.explanation || '（无）'}\n证据：${quiz.evidence.map(formatEvidence).join('；')}`, tags, quiz.evidence.map(formatEvidence).join('；')])
      }
      const cleanCell = (value) => String(value ?? '').replace(/\t/g, ' ').replace(/\r?\n/g, ' ').trim()
      const lines = ['#separator:Tab', '#html:false', '#tags column:3', '#columns:Front\tBack\tTags\tEvidence', ...rows.map((row) => row.map(cleanCell).join('\t'))]
      return { filename: `${packId}.tsv`, mime: 'text/tab-separated-values; charset=utf-8', content: `${lines.join('\n')}\n` }
    }
    const lines = [`# 学习包 · ${pack.courseName || ''} · ${pack.generationId}`, '', `生成时间：${pack.createdAt}`, `来源修订：${pack.sourceRevisionId || 'original'}`, '']
    for (const card of pack.cards) {
      lines.push(`## 闪卡 · ${card.id}`, '', `**${card.front}**`, '', card.back, '', '证据：', ...card.evidence.map((e) => `- ${formatEvidence(e)}`), '')
    }
    for (const quiz of pack.quizzes) {
      lines.push(`## 短测 · ${quiz.id}`, '', quiz.question, '')
      quiz.options.forEach((option, i) => lines.push(`- ${String.fromCharCode(65 + i)}. ${option}`))
      lines.push('', `答案：${String.fromCharCode(65 + quiz.answerIndex)}`, `解析：${quiz.explanation || '（无）'}`, '', '证据：', ...quiz.evidence.map((e) => `- ${formatEvidence(e)}`), '')
    }
    return { filename: `${packId}.md`, mime: 'text/markdown; charset=utf-8', content: lines.join('\n') }
  }
}
