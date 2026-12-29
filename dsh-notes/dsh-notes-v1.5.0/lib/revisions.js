import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { BiliError } from './bilibili.js'
import { cleanInline, readJson, writeJson } from './util.js'

function digestSegments(segments) {
  return createHash('sha256').update(JSON.stringify(segments ?? [])).digest('hex')
}

export function revisionsDirectory(cacheDir) {
  return join(cacheDir, 'revisions')
}

export function originalTranscriptDigest(transcript) {
  return digestSegments(transcript?.segments ?? [])
}

export function listRevisions(cacheDir) {
  const dir = revisionsDirectory(cacheDir)
  if (!existsSync(dir)) return []
  const found = []
  for (const name of readdirSync(dir)) {
    if (!/^revision-\d+\.json$/i.test(name)) continue
    const value = readJson(join(dir, name))
    if (value?.version === 1 && Array.isArray(value.segments)) found.push(value)
  }
  return found.sort((a, b) => Number(a.number) - Number(b.number))
}

export function readRevision(cacheDir, id) {
  let raw = String(id ?? '').trim()
  if (/^rev(?:ision)?-/i.test(raw)) raw = raw.replace(/^rev(?:ision)?-/i, '')
  const number = Number(raw)
  if (!Number.isInteger(number) || number < 1) return null
  const value = readJson(join(revisionsDirectory(cacheDir), `revision-${number}.json`))
  if (value?.version === 1 && value.number === number && Array.isArray(value.segments)) return value
  return null
}

export function latestRevision(cacheDir) {
  return listRevisions(cacheDir).at(-1) ?? null
}

export function saveRevision({ cacheDir, transcript, edits, note = '', baseRevisionId = undefined }) {
  const originalSegments = (transcript?.segments ?? []).map((s) => ({ start: Number(s.start) || 0, end: Number(s.end) || 0, text: cleanInline(s.text) }))
  if (!originalSegments.length) throw new BiliError('没有可校对的原始文稿。', 'transcript_missing')
  const previous = listRevisions(cacheDir)
  let baseRevision = null
  if (baseRevisionId === undefined) baseRevision = previous.at(-1) || null
  else if (baseRevisionId && baseRevisionId !== 'original') {
    baseRevision = previous.find((revision) => revision.id === baseRevisionId) || null
    if (!baseRevision) throw new BiliError(`修订稿不存在：${baseRevisionId}`, 'revision_missing')
  }
  const baseSegments = baseRevision ? baseRevision.segments.map((s) => ({ ...s })) : originalSegments.map((s) => ({ ...s }))
  let normalizedEdits
  if (Array.isArray(edits)) normalizedEdits = edits.map((entry) => ({ index: Number(entry.index), text: String(entry.text ?? '') }))
  else if (edits && typeof edits === 'object') normalizedEdits = Object.entries(edits).map(([index, text]) => ({ index: Number(index), text: String(text ?? '') }))
  else normalizedEdits = []
  const seen = new Set()
  for (const edit of normalizedEdits) {
    if (!Number.isInteger(edit.index) || edit.index < 0 || edit.index >= baseSegments.length) throw new BiliError(`校对的段落编号超出范围：${String(edit.index)}`, 'revision_bad_index')
    if (seen.has(edit.index)) throw new BiliError('同一段落被提交了多个修订值。', 'revision_duplicate_index')
    seen.add(edit.index)
    edit.text = cleanInline(edit.text)
    if (edit.text.length > 20000) throw new BiliError('单段修订文本过长，已拒绝保存。', 'revision_too_long')
  }
  if (!normalizedEdits.length) throw new BiliError('没有修改任何段落。', 'revision_empty')
  let changed = 0
  const next = baseSegments.map((segment) => ({ ...segment }))
  const applied = []
  for (const edit of normalizedEdits) {
    const before = baseSegments[edit.index].text
    if (next[edit.index].text === edit.text) continue
    applied.push({ index: edit.index, before: before ?? next[edit.index].text, after: edit.text })
    next[edit.index].text = edit.text
    changed++
  }
  if (!changed) throw new BiliError('修订内容与当前文稿相同，没有保存新版本。', 'revision_unchanged')
  const number = (previous.at(-1)?.number ?? 0) + 1
  const revision = {
    version: 1, id: `rev-${number}`, number, createdAt: new Date().toISOString(),
    originalGeneratedAt: transcript.fetchedAt || null,
    originalSource: transcript.originalSource || transcript.source || 'unknown',
    originalLanguage: transcript.language || null,
    originalDigest: originalTranscriptDigest(transcript),
    sourceRevision: baseRevision?.id || null,
    note: cleanInline(note).slice(0, 500),
    segments: next,
    edits: applied,
  }
  const file = join(revisionsDirectory(cacheDir), `revision-${number}.json`)
  if (existsSync(file)) throw new BiliError('修订文件编号冲突，已停止保存。', 'revision_exists')
  writeJson(file, revision)
  return revision
}

export function applyRevision(transcript, revision) {
  if (!revision) return transcript
  if (transcript?.segments?.length && revision.originalDigest && revision.originalDigest !== originalTranscriptDigest(transcript)) {
    throw new BiliError('修订稿与当前原始文稿不匹配，无法使用；请重新保存修订。', 'revision_stale')
  }
  return {
    ...transcript,
    source: 'revision',
    originalSource: transcript?.originalSource || transcript?.source || 'unknown',
    language: revision.originalLanguage || transcript.language,
    model: transcript.model,
    revisionId: revision.id,
    revisionNumber: revision.number,
    revisionCreatedAt: revision.createdAt,
    revisionSegments: revision.segments,
    segments: revision.segments.map((segment) => ({ start: Number(segment.start) || 0, end: Number(segment.end) || 0, text: String(segment.text ?? '') })),
  }
}

export function revisionSummary(cacheDir, transcript, selectedId = null) {
  const revisions = listRevisions(cacheDir).map((r) => ({ id: r.id, number: r.number, createdAt: r.createdAt, note: r.note || '', editCount: r.edits?.length || 0 }))
  const active = selectedId ? readRevision(cacheDir, selectedId) : (revisions.length ? readRevision(cacheDir, revisions.at(-1).id) : null)
  return {
    originalDigest: originalTranscriptDigest(transcript),
    revisions,
    activeRevisionId: active?.id || null,
    activeSegments: active?.segments || (transcript?.segments ?? []).map((s) => ({ start: s.start, end: s.end, text: s.text })),
  }
}
