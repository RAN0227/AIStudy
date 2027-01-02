import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { BiliError, assessSubtitle, parseDescriptionChapters } from './bilibili.js'
import { cleanInline, ensureDir, readJson, sleep, writeJson } from './util.js'
import { pythonEnv, runProcess } from './runtime.js'
import { videoKeyForGenericInfo } from './sources.js'

const SUBTITLE_LIMIT = 8
const SOURCE_LABELS = {
  Youtube: 'YouTube',
  Wikimedia: '维基共享资源',
  Vimeo: 'Vimeo',
  Ted: 'TED',
  Generic: '通用公开视频',
}

function lastLines(stderr, stdout, count = 6) {
  return `${stderr || ''}\n${stdout || ''}`.trim().split(/\r?\n/).filter(Boolean).slice(-count).join(' ')
}

function extractorFailure(result) {
  const detail = lastLines(result.stderr, result.stdout)
  if (result.code === 0) return ''
  return detail || `yt-dlp 退出码 ${result.code}`
}

/** Fetch metadata only; no media is downloaded by this step. */
export async function getGenericVideoInfo({ python, paths, url, signal, timeoutMs = 180000 }) {
  const args = ['-m', 'yt_dlp', '--ignore-config', '--no-playlist', '--skip-download', '--no-warnings', '--socket-timeout', '60', '--retries', '3', '--dump-single-json', url]
  const result = await runProcess(python, args, { timeoutMs, env: pythonEnv(paths), signal })
  if (result.code !== 0) {
    const detail = extractorFailure(result)
    const unsupported = /Unsupported URL|is not a valid URL|Invalid URL/i.test(detail)
    throw new BiliError(unsupported
      ? `该链接不是受支持的视频页面：${detail.slice(0, 700)}`
      : `通用视频来源读取失败：${detail.slice(0, 1200)}`, unsupported ? 'unsupported_url' : 'extractor_failed')
  }
  let info
  try { info = JSON.parse(result.stdout.trim()) }
  catch {
    const start = result.stdout.indexOf('{')
    const end = result.stdout.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try { info = JSON.parse(result.stdout.slice(start, end + 1)) } catch {}
    }
  }
  if (!info || typeof info !== 'object' || Array.isArray(info)) {
    throw new BiliError('通用视频来源没有返回可解析的视频信息。', 'extractor_bad_json')
  }
  if (info._type === 'playlist' || Array.isArray(info.entries)) {
    throw new BiliError('一次只能整理一个视频，不展开播放列表。请提供单个视频页面链接。', 'unsupported_playlist')
  }
  return info
}

/**
 * Read metadata for a batch source. A single video becomes one item; a
 * playlist is flattened to its entry videos. Child items still go through the
 * normal single-video pipeline, so a playlist never gets merged into one note.
 */
export async function getGenericBatchInfo({ python, paths, url, signal, timeoutMs = 180000 }) {
  const args = ['-m', 'yt_dlp', '--ignore-config', '--yes-playlist', '--flat-playlist', '--skip-download', '--no-warnings', '--socket-timeout', '60', '--retries', '3', '--dump-single-json', url]
  const result = await runProcess(python, args, { timeoutMs, env: pythonEnv(paths), signal })
  if (result.code !== 0) {
    const detail = extractorFailure(result)
    const unsupported = /Unsupported URL|is not a valid URL|Invalid URL/i.test(detail)
    throw new BiliError(unsupported
      ? `该链接不是受支持的视频页面：${detail.slice(0, 700)}`
      : `通用视频来源读取失败：${detail.slice(0, 1200)}`, unsupported ? 'unsupported_url' : 'extractor_failed')
  }
  let info
  try { info = JSON.parse(result.stdout.trim()) }
  catch {
    const start = result.stdout.indexOf('{')
    const end = result.stdout.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try { info = JSON.parse(result.stdout.slice(start, end + 1)) } catch {}
    }
  }
  if (!info || typeof info !== 'object' || Array.isArray(info)) {
    throw new BiliError('通用视频来源没有返回可解析的视频信息。', 'extractor_bad_json')
  }
  const extractor = String(info.extractor_key || info.extractor || '').toLowerCase()
  const entries = info._type === 'playlist' || Array.isArray(info.entries)
    ? (Array.isArray(info.entries) ? info.entries.filter(Boolean) : [])
    : [info]
  if (!entries.length) throw new BiliError('没有从该链接读到任何可处理的视频。', 'unsupported_playlist')
  const items = []
  let truncated = false
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index]
    let itemUrl = String(entry.webpage_url || entry.original_url || entry.url || '').trim()
    const entryExtractor = String(entry.extractor_key || entry.ie_key || extractor || '').toLowerCase()
    if (!/^https?:\/\//i.test(itemUrl) && entry.id) {
      if (entryExtractor.includes('youtube')) itemUrl = `https://www.youtube.com/watch?v=${entry.id}`
      else if (entryExtractor.includes('bilibili')) itemUrl = `https://www.bilibili.com/video/${entry.id}`
    }
    if (!/^https?:\/\//i.test(itemUrl)) continue
    if (items.length >= 200) { truncated = true; break }
    const title = cleanInline(entry.title || entry.fulltitle || entry.id || `第 ${index + 1} 项`)
    const id = String(entry.id || '').trim()
    const itemKey = id ? `ytdlp:${entryExtractor.replace(/[^a-z0-9_-]+/g, '-')}:${id}` : null
    items.push({
      page: index + 1, title, duration: Number(entry.duration) || 0, url: itemUrl,
      videoKey: itemKey, cid: null,
    })
  }
  if (!items.length) throw new BiliError('该播放列表的条目缺少可读取的视频链接。', 'unsupported_playlist')
  return {
    provider: 'ytdlp', providerName: sourceLabel(info), title: cleanInline(info.title || (entries.length === 1 ? entries[0].title : '') || '系列课程'),
    url: String(info.webpage_url || info.original_url || url), items, truncated, total: entries.length,
  }
}

function sourceLabel(info) {
  const key = String(info?.extractor_key || info?.extractor || '').trim()
  return SOURCE_LABELS[key] || cleanInline(key) || '通用公开视频'
}

function uploadDate(info) {
  const value = String(info?.upload_date || '')
  return /^\d{8}$/.test(value) ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : ''
}

/** Convert yt-dlp's, sometimes sparse, info dictionary to the same model used by Bilibili. */
export function buildGenericMetadata(info, ref) {
  const title = cleanInline(info?.title || info?.fulltitle || '') || '未命名视频'
  const duration = Number(info?.duration) || 0
  const chapters = (Array.isArray(info?.chapters) ? info.chapters : [])
    .map((chapter) => ({
      start: Number(chapter.start_time ?? chapter.start) || 0,
      end: Number(chapter.end_time ?? chapter.end) || 0,
      title: cleanInline(chapter.title || ''),
      source: 'source',
    }))
    .filter((chapter) => chapter.title)
    .sort((a, b) => a.start - b.start)
  const descriptionChapters = chapters.length ? [] : parseDescriptionChapters(info?.description || '')
  const part = title
  const page = { page: 1, part, duration, cid: String(info?.id || ''), width: undefined, height: undefined }
  return {
    provider: 'ytdlp',
    providerName: sourceLabel(info),
    extractorKey: String(info?.extractor_key || info?.extractor || ''),
    videoId: String(info?.id || ''),
    title,
    description: String(info?.description || '').trim(),
    uploader: cleanInline(info?.uploader || info?.channel || info?.creator || info?.album_artist || ''),
    category: cleanInline(Array.isArray(info?.categories) ? info.categories.slice(0, 2).join(' / ') : (info?.extractor || '')),
    duration,
    publishDate: uploadDate(info),
    pages: [page],
    selectedPage: page,
    requestedPage: 1,
    canonicalUrl: String(info?.webpage_url || info?.original_url || ref?.url || '').trim(),
    chapters: chapters.length ? chapters : descriptionChapters.map((c) => ({ ...c, end: 0, source: 'description' })),
    videoKey: videoKeyForGenericInfo(info),
  }
}

function normalizedLanguage(value) {
  return String(value || '').trim().toLowerCase().replaceAll('_', '-')
}

function subtitleScore(language, originalLanguage, automatic) {
  const lang = normalizedLanguage(language)
  let score = automatic ? 0 : 20
  const spoken = normalizedLanguage(originalLanguage)
  if (spoken && (lang === spoken || lang.startsWith(`${spoken}-`) || spoken.startsWith(`${lang}-`))) score += 100
  if (lang === 'zh' || lang.startsWith('zh-')) score += 60
  if (lang === 'en' || lang.startsWith('en-')) score += 35
  if (/live_chat|danmaku/.test(lang)) score -= 200
  return score
}

/** Rank human/source captions before automatic captions and usable formats first. */
export function listSubtitleCandidates(info) {
  const candidates = []
  for (const [field, automatic] of [['subtitles', false], ['automatic_captions', true]]) {
    const groups = info?.[field]
    if (!groups || typeof groups !== 'object') continue
    for (const [language, formats] of Object.entries(groups)) {
      if (!Array.isArray(formats)) continue
      for (const format of formats) {
        if (!format || typeof format !== 'object' || typeof format.url !== 'string') continue
        const ext = String(format.ext || '').toLowerCase()
        if (ext !== 'json3' && ext !== 'vtt') continue
        candidates.push({
          language,
          ext,
          url: format.url.startsWith('//') ? `https:${format.url}` : format.url,
          automatic,
          score: subtitleScore(language, info?.language, automatic) + (ext === 'json3' ? 2 : 0),
        })
      }
    }
  }
  return candidates.sort((a, b) => b.score - a.score)
}

function decodeEntities(text) {
  return String(text ?? '')
    .replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(Number(n)) } catch { return '' } })
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => { try { return String.fromCodePoint(parseInt(n, 16)) } catch { return '' } })
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
}

export function parseVttSubtitles(text) {
  const blocks = String(text ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/)
  const segments = []
  for (const block of blocks) {
    const lines = block.split('\n')
    const timeIndex = lines.findIndex((line) => line.includes('-->'))
    if (timeIndex < 0) continue
    const sides = lines[timeIndex].split('-->')
    if (sides.length !== 2) continue
    const start = parseVttTime(sides[0].trim().split(/\s+/)[0])
    const end = parseVttTime(sides[1].trim().split(/\s+/)[0])
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue
    const body = lines.slice(timeIndex + 1).join(' ').replace(/<[^>]*>/g, ' ')
    const content = cleanInline(decodeEntities(body))
    if (content) segments.push({ start: round(start), end: round(end), text: content })
  }
  return dedupeCues(segments)
}

function parseVttTime(raw) {
  const match = String(raw).trim().match(/^(?:(\d{1,2}):)?(\d{2}):(\d{2})[.,](\d{3})$/)
  if (!match) return NaN
  return (Number(match[1] || 0) * 3600) + (Number(match[2]) * 60) + Number(match[3]) + Number(match[4]) / 1000
}

function round(value) {
  return Math.round(Number(value) * 1000) / 1000
}

function dedupeCues(segments) {
  const sorted = [...segments].sort((a, b) => a.start - b.start)
  const result = []
  for (const segment of sorted) {
    const previous = result[result.length - 1]
    if (previous && previous.text === segment.text && segment.start <= previous.end + 0.5) {
      previous.end = Math.max(previous.end, segment.end)
    } else {
      result.push({ ...segment })
    }
  }
  return result
}

export function parseJson3Subtitles(text) {
  let data
  try { data = JSON.parse(String(text ?? '')) } catch { return [] }
  const events = Array.isArray(data?.events) ? data.events : []
  const segments = []
  for (const event of events) {
    if (!Array.isArray(event?.segs)) continue
    const content = cleanInline(event.segs.map((seg) => seg?.utf8 || '').join(''))
    if (!content) continue
    const start = Number(event.tStartMs) / 1000
    const end = start + (Number(event.dDurationMs) || 0) / 1000
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue
    segments.push({ start: round(start), end: round(end), text: content })
  }
  return dedupeCues(segments)
}

async function fetchSubtitleText(url, { signal, timeoutMs = 25000 } = {}) {
  let lastError
  for (let attempt = 0; attempt < 3; attempt++) {
    if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('操作已取消')
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(new Error('字幕下载超时')), timeoutMs)
    const onAbort = () => ac.abort(signal?.reason ?? new Error('操作已取消'))
    if (signal?.aborted) onAbort()
    else signal?.addEventListener('abort', onAbort, { once: true })
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: ac.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 dsh-notes' },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.text()
    } catch (error) {
      lastError = error
      if (signal?.aborted) throw error
      if (attempt < 2) await sleep(600 * (attempt + 1))
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
    }
  }
  throw lastError
}

export async function getGenericSubtitle({ info, duration, signal }) {
  const candidates = listSubtitleCandidates(info).slice(0, SUBTITLE_LIMIT)
  let firstReason = '视频来源没有提供可用字幕'
  for (const candidate of candidates) {
    try {
      const text = await fetchSubtitleText(candidate.url, { signal })
      const segments = candidate.ext === 'json3' ? parseJson3Subtitles(text) : parseVttSubtitles(text)
      const assessment = assessSubtitle(segments, duration)
      if (assessment.usable) {
        return {
          ok: true,
          source: 'source-subtitle',
          language: candidate.language,
          languageLabel: candidate.language,
          automatic: candidate.automatic,
          segments,
          assessment,
          candidateCount: candidates.length,
        }
      }
      firstReason = `${candidate.language} 字幕${assessment.reason ? `：${assessment.reason}` : '不可用'}`
    } catch (error) {
      firstReason = `字幕下载失败：${error?.message || error}`
      if (signal?.aborted) throw error
    }
  }
  return { ok: false, source: 'source-subtitle', segments: [], reason: firstReason, candidateCount: candidates.length }
}

function findAudioFile(cacheDir) {
  let best = null
  for (const name of readdirSync(cacheDir)) {
    if (!/^audio-source\.[^.]+$/.test(name)) continue
    const file = join(cacheDir, name)
    try {
      const info = statSync(file)
      if (!info.isFile() || info.size < 1000) continue
      if (!best || info.mtimeMs > best.mtimeMs) best = { file, mtimeMs: info.mtimeMs }
    } catch {}
  }
  return best?.file || null
}

/** Download only the best available audio stream. Deliberately does not run an ffmpeg postprocessor. */
export async function downloadGenericAudio({ python, paths, url, cacheDir, signal }) {
  ensureDir(cacheDir)
  const marker = join(cacheDir, 'generic-audio.json')
  const old = readJson(marker)
  if (old?.path && existsSync(old.path) && statSync(old.path).size >= 1000) return old.path
  const cached = findAudioFile(cacheDir)
  if (cached) return cached
  const template = join(cacheDir, 'audio-source.%(ext)s')
  const args = ['-m', 'yt_dlp', '--ignore-config', '--no-playlist', '--no-warnings', '--socket-timeout', '60', '--retries', '3', '--fragment-retries', '5', '--no-progress', '--no-part', '--format', 'bestaudio/best', '--output', template, url]
  const result = await runProcess(python, args, { timeoutMs: 30 * 60 * 1000, env: pythonEnv(paths), signal })
  if (result.code !== 0) {
    throw new BiliError(`通用视频来源的音轨下载失败：${extractorFailure(result).slice(0, 1200)}`, 'audio_unavailable')
  }
  const audioPath = findAudioFile(cacheDir)
  if (!audioPath) throw new BiliError('通用视频来源没有返回可下载的音轨，无法本地转写。', 'audio_unavailable')
  writeJson(marker, { path: audioPath, downloadedAt: new Date().toISOString() })
  return audioPath
}
