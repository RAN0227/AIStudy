import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function ensureDir(path) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true })
}

export function atomicWrite(file, data) {
  ensureDir(dirname(file))
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`
  writeFileSync(tmp, data)
  renameSync(tmp, file)
}

export function writeJson(file, value) {
  atomicWrite(file, JSON.stringify(value, null, 2) + '\n')
}

export function readJson(file, fallback = undefined) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

export function sha1(text) {
  return createHash('sha1').update(String(text)).digest('hex')
}

export function sha256File(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

export function throwIfAborted(signal) {
  if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('操作已取消')
}

export function cleanInline(text) {
  return String(text ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function formatTimestamp(seconds, { hours = true } = {}) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const hh = String(h).padStart(2, '0')
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return hours || h > 0 ? `${hh}:${mm}:${ss}` : `${mm}:${ss}`
}

export function parseTimestamp(value) {
  const bits = String(value).trim().split(':').map(Number)
  if (bits.some((n) => !Number.isFinite(n) || n < 0)) return null
  if (bits.length === 2) return bits[0] * 60 + bits[1]
  if (bits.length === 3) return bits[0] * 3600 + bits[1] * 60 + bits[2]
  return null
}

export function dateStamp(timeZone = 'Asia/Shanghai', now = new Date()) {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  } catch {
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
}

const RESERVED_WINDOWS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

/** Make one Windows/macOS/Linux-safe path segment. */
export function safeSegment(value, { max = 80, fallback = '未命名' } = {}) {
  let s = cleanInline(value)
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/[. ]+$/g, '')
    .replace(/^[. ]+/g, '')
  if (RESERVED_WINDOWS.test(s)) s = `_${s}`
  if (s.length > max) s = s.slice(0, max).replace(/[. ]+$/g, '')
  return s || fallback
}

export function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function truncateMiddle(text, max = 600) {
  const s = String(text ?? '')
  if (s.length <= max) return s
  return `${s.slice(0, Math.floor(max * 0.6))}\n…（已截断 ${s.length - max} 字）…\n${s.slice(-Math.floor(max * 0.35))}`
}

export function normalizeForMatch(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}_]+/gu, '')
}

/** Parse the first JSON object from a model response, tolerating code fences. */
export function parseFirstJson(text) {
  if (typeof text !== 'string') return null
  const raw = text.trim()
  const candidates = [raw]
  for (const m of raw.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) candidates.push(m[1].trim())
  const firstBrace = raw.indexOf('{')
  const lastBrace = raw.lastIndexOf('}')
  if (firstBrace !== -1 && lastBrace > firstBrace) candidates.push(raw.slice(firstBrace, lastBrace + 1))
  for (const candidate of candidates) {
    try {
      const value = JSON.parse(candidate)
      if (value && typeof value === 'object' && !Array.isArray(value)) return value
    } catch {}
  }
  return null
}

/** Normalize the LLM's trailing section list. */
export function normalizeQuestionList(value) {
  if (Array.isArray(value)) {
    return value.map((x) => cleanInline(x)).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value.split(/\r?\n/).map((x) => cleanInline(x.replace(/^[-*\d.、\s]+/, ''))).filter(Boolean)
  }
  return []
}
