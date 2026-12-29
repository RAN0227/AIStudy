import { createWriteStream, existsSync, rmSync, statSync } from 'node:fs'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { cleanInline, ensureDir, sleep } from './util.js'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const BASE_HEADERS = {
  'User-Agent': UA,
  Referer: 'https://www.bilibili.com/',
  Accept: 'application/json, text/plain, */*',
}
const API = 'https://api.bilibili.com'

export class BiliError extends Error {
  constructor(message, code = 'bili_error', details = undefined) {
    super(message)
    this.name = 'BiliError'
    this.code = code
    this.details = details
  }
}

let buvid3Promise

async function getBuvid3(fetchImpl) {
  if (!buvid3Promise) {
    buvid3Promise = (async () => {
      try {
        const res = await fetchImpl(`${API}/x/frontend/finger/spi`, { headers: BASE_HEADERS })
        const json = await res.json()
        return String(json?.data?.b_3 ?? '')
      } catch {
        return ''
      }
    })()
  }
  return buvid3Promise
}

function headersFor(cookie = '', buvid3 = '') {
  const parts = []
  if (buvid3) parts.push(`buvid3=${buvid3}`)
  if (cookie) parts.push(String(cookie).trim())
  return { ...BASE_HEADERS, ...(parts.length ? { Cookie: parts.join('; ') } : {}) }
}

async function biliJson(url, { cookie = '', timeoutMs = 25000, retries = 2, fetchImpl = fetch, signal } = {}) {
  const absolute = url.startsWith('http') ? url : `${API}${url}`
  const buvid3 = await getBuvid3(fetchImpl)
  let lastError
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw new BiliError('操作已取消', 'cancelled')
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(new Error('B站接口请求超时')), timeoutMs)
    const onAbort = () => ac.abort(signal.reason ?? new Error('操作已取消'))
    signal?.addEventListener('abort', onAbort, { once: true })
    try {
      const res = await fetchImpl(absolute, { headers: headersFor(cookie, buvid3), signal: ac.signal })
      const text = await res.text()
      if (!res.ok) throw new BiliError(`B站接口 HTTP ${res.status}`, 'http_error')
      let json
      try { json = JSON.parse(text) } catch { throw new BiliError('B站接口返回了非 JSON 内容', 'bad_json') }
      if (json?.code !== 0) {
        const code = json?.code
        if ((code === -412 || code === -352 || code === -509) && attempt < retries) {
          await sleep(800 * (attempt + 1))
          continue
        }
        throw new BiliError(`B站接口错误 ${code}：${json?.message || '未知错误'}`, `bili_${code}`, { code })
      }
      return json.data
    } catch (error) {
      lastError = error
      if (signal?.aborted) throw new BiliError('操作已取消', 'cancelled')
      if (error instanceof BiliError && error.code.startsWith('bili_') && !/^bili_(-412|-352|-509)$/.test(error.code)) throw error
      if (attempt < retries) await sleep(600 * (attempt + 1))
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
    }
  }
  if (lastError instanceof BiliError) throw lastError
  throw new BiliError(`无法连接 B站接口：${lastError?.message || lastError}`, 'network_error')
}

function stripTrailingPunctuation(value) {
  return String(value).replace(/[),.;:!?\]}，。；：！？、）】〉》]+$/u, '')
}

/**
 * Recognize only explicit Bilibili video URLs (or bare BV/av ids). Never guesses
 * a video from arbitrary text.
 */
export function parseVideoInput(input) {
  const raw = String(input ?? '').trim()
  if (!raw) throw new BiliError('缺少 B 站视频链接。', 'invalid_url')
  if (/^BV[0-9A-Za-z]{10}$/.test(raw)) {
    return { kind: 'video', bvid: raw, aid: null, page: 1, url: `https://www.bilibili.com/video/${raw}`, original: raw }
  }
  if (/^av\d+$/i.test(raw)) {
    const aid = Number(raw.slice(2))
    return { kind: 'video', bvid: null, aid, page: 1, url: `https://www.bilibili.com/video/${raw}`, original: raw }
  }
  const urls = [...raw.matchAll(/https?:\/\/[^\s<>"']+/gi)].map((m) => stripTrailingPunctuation(m[0]))
  if (urls.length === 0) throw new BiliError('没有识别到有效的 B 站视频链接，请确认后再试。', 'invalid_url')
  if (urls.length > 1) throw new BiliError('一次只能处理一个 B 站视频链接，请确认使用哪一个。', 'multiple_urls')
  let url
  try { url = new URL(urls[0]) } catch { throw new BiliError('链接格式无效，请确认后再试。', 'invalid_url') }
  const host = url.hostname.toLowerCase()
  if (host === 'b23.tv' || host.endsWith('.b23.tv')) {
    return { kind: 'short', url: url.href, original: raw }
  }
  if (host !== 'bilibili.com' && !host.endsWith('.bilibili.com')) {
    throw new BiliError('这不是哔哩哔哩视频链接，请提供 bilibili.com/video/… 或 b23.tv/… 链接。', 'invalid_url')
  }
  const m = url.pathname.match(/\/video\/(BV[0-9A-Za-z]{10})/i)
  const am = url.pathname.match(/\/video\/av(\d+)/i)
  if (!m && !am) {
    throw new BiliError('这不是具体的 B 站视频页面，请提供包含 BV 号或 av 号的视频链接。', 'invalid_url')
  }
  let page = 1
  const rawPage = url.searchParams.get('p')
  if (rawPage !== null) {
    const parsed = Number(rawPage)
    if (!Number.isInteger(parsed) || parsed < 1) throw new BiliError('链接中的分 P 参数无效，请确认后再试。', 'invalid_url')
    page = parsed
  }
  if (m) {
    const bvid = `BV${m[1].slice(2)}`
    return { kind: 'video', bvid, aid: null, page, url: url.href, canonicalUrl: `https://www.bilibili.com/video/${bvid}${page > 1 ? `?p=${page}` : ''}`, original: raw }
  }
  const aid = Number(am[1])
  return { kind: 'video', bvid: null, aid, page, url: url.href, canonicalUrl: `https://www.bilibili.com/video/av${aid}${page > 1 ? `?p=${page}` : ''}`, original: raw }
}

export async function resolveVideoInput(input, { fetchImpl = fetch, timeoutMs = 18000, signal } = {}) {
  const parsed = parseVideoInput(input)
  if (parsed.kind !== 'short') return parsed
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(new Error('短链接解析超时')), timeoutMs)
  const onAbort = () => ac.abort(signal?.reason ?? new Error('操作已取消'))
  if (signal?.aborted) onAbort()
  else signal?.addEventListener('abort', onAbort, { once: true })
  try {
    const res = await fetchImpl(parsed.url, { redirect: 'follow', headers: BASE_HEADERS, signal: ac.signal })
    try { await res.body?.cancel() } catch {}
    const resolved = parseVideoInput(res.url)
    if (resolved.kind === 'short') throw new BiliError('短链接没有跳转到具体的 B 站视频页面。', 'invalid_url')
    return { ...resolved, original: parsed.original, shareUrl: parsed.url }
  } catch (error) {
    if (error instanceof BiliError) throw error
    throw new BiliError(`短链接解析失败：${error?.message || error}`, 'invalid_url')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

/** Parse common "00:00 标题" chapter lists embedded in an uploader's description. */
export function parseDescriptionChapters(description) {
  const lines = String(description ?? '').split(/\r?\n/)
  const found = []
  for (const line of lines) {
    const m = line.trim().match(/^[【\[（(]?\s*(\d{1,2}:\d{2}(?::\d{2})?)\s*[】\]）)]?\s*(?:[-–—~至]\s*\d{1,2}:\d{2}(?::\d{2})?)?\s+[.\-、:：]?\s*(.+)$/)
    if (!m) continue
    const bits = m[1].split(':').map(Number)
    const seconds = bits.length === 2 ? bits[0] * 60 + bits[1] : bits[0] * 3600 + bits[1] * 60 + bits[2]
    const title = cleanInline(m[2]).replace(/^[：:、.\-\s]+/, '')
    if (title.length >= 1) found.push({ start: seconds, title })
  }
  if (found.length < 2) return []
  found.sort((a, b) => a.start - b.start)
  return found
}

export async function getVideoInfo(ref, { cookie = '', fetchImpl = fetch, signal } = {}) {
  const query = ref.bvid ? `bvid=${encodeURIComponent(ref.bvid)}` : `aid=${encodeURIComponent(ref.aid)}`
  let d
  try {
    d = await biliJson(`/x/web-interface/view?${query}`, { cookie, fetchImpl, signal })
  } catch (error) {
    if (error instanceof BiliError) {
      if (String(error.code) === 'bili_-404' || String(error.code) === 'bili_62002') {
        throw new BiliError('该视频不存在、已删除或当前账号无权访问。', 'video_unavailable')
      }
      if (String(error.code) === 'bili_-403') throw new BiliError('该视频受访问权限限制，无法读取。', 'access_denied')
    }
    throw error
  }
  if (!d || typeof d !== 'object' || !Array.isArray(d.pages) || !d.pages.length) {
    if (d?.redirect_url) throw new BiliError('该链接不是可直接整理的普通投稿视频（可能是番剧或跳转页）。', 'unsupported_video')
    throw new BiliError('B站没有返回可用的视频信息。', 'video_unavailable')
  }
  const bvid = d.bvid || ref.bvid
  const pages = d.pages.map((p) => ({
    cid: p.cid,
    page: p.page,
    part: cleanInline(p.part || `第 ${p.page} P`),
    duration: Number(p.duration) || 0,
    width: p.dimension?.width,
    height: p.dimension?.height,
  }))
  const selected = pages.find((p) => p.page === (ref.page || 1))
  if (!selected) throw new BiliError(`该视频没有第 ${ref.page} P（共 ${pages.length} P）。`, 'invalid_page')
  const chaptersFromDescription = parseDescriptionChapters(d.desc)
  return {
    bvid,
    aid: d.aid,
    title: cleanInline(d.title),
    description: String(d.desc ?? '').trim(),
    uploader: cleanInline(d.owner?.name),
    uploaderMid: d.owner?.mid,
    cover: d.pic || '',
    duration: Number(d.duration) || pages.reduce((sum, p) => sum + p.duration, 0),
    publishDate: d.pubdate ? new Date(d.pubdate * 1000).toISOString().slice(0, 10) : '',
    category: cleanInline(d.tname_v2 || d.tname || ''),
    pages,
    selectedPage: selected,
    requestedPage: ref.page || 1,
    canonicalUrl: `https://www.bilibili.com/video/${bvid}${(ref.page || 1) > 1 ? `?p=${ref.page}` : ''}`,
    chaptersFromDescription,
    rights: d.rights ?? {},
    viewSubtitle: d.subtitle ?? null,
  }
}

export async function getPlayerInfo(bvid, cid, { cookie = '', fetchImpl = fetch, signal } = {}) {
  try {
    return await biliJson(`/x/player/v2?bvid=${encodeURIComponent(bvid)}&cid=${encodeURIComponent(cid)}`, { cookie, fetchImpl, signal })
  } catch (error) {
    if (signal?.aborted) throw error
    return { _error: String(error?.message || error) }
  }
}

export function normalizeChapters(viewPoints, descriptionChapters = []) {
  if (Array.isArray(viewPoints) && viewPoints.length) {
    return [...viewPoints]
      .map((c) => ({
        start: Number(c.from) || 0,
        end: Number(c.to) || 0,
        title: cleanInline(c.content),
      }))
      .filter((c) => c.title)
      .sort((a, b) => a.start - b.start)
      .map((c) => ({ ...c, source: 'bilibili' }))
  }
  return (descriptionChapters || []).map((c) => ({ ...c, end: 0, source: 'description' }))
}

function scoreSubtitle(s) {
  const lan = String(s?.lan ?? '').toLowerCase()
  const doc = `${s?.lan_doc ?? ''} ${s?.lan ?? ''}`
  let score = 0
  if (lan.startsWith('zh')) score += 100
  if (/zh-cn|zh-hans|中文（中国）|简体/.test(doc.toLowerCase())) score += 25
  if (/^ai-/.test(lan)) score += 8
  if (s?.type === 0) score += 1
  return score
}

export function normalizeSubtitleBody(body, duration = 0) {
  const items = Array.isArray(body?.body) ? body.body : Array.isArray(body) ? body : []
  return items
    .map((b) => {
      const start = Number(b.from ?? b.start ?? b.startTime)
      const end = Number(b.to ?? b.end ?? b.endTime)
      const text = cleanInline(b.content ?? b.text)
      return { start: Number.isFinite(start) ? start : 0, end: Number.isFinite(end) ? end : 0, text }
    })
    .filter((s) => s.text)
    .sort((a, b) => a.start - b.start)
}

export function assessSubtitle(segments, duration = 0) {
  const text = segments.map((s) => s.text).join('')
  const chars = (text.match(/[\p{L}\p{N}]/gu) || []).length
  const maxEnd = segments.reduce((m, s) => Math.max(m, s.end || 0), 0)
  const coverage = duration > 0 ? maxEnd / duration : 0
  const cps = duration > 0 ? chars / duration : 0
  let reason = ''
  if (chars < 30) reason = '字幕正文过短'
  else if (duration > 60 && coverage < 0.25) reason = `字幕仅覆盖约 ${Math.round(coverage * 100)}% 的时长`
  else if (duration > 60 && cps < 0.22) reason = '字幕内容密度明显偏低'
  return { usable: !reason, reason, chars, coverage: Number(coverage.toFixed(3)), charsPerSecond: Number(cps.toFixed(2)) }
}

async function fetchSubtitleUrl(url, { cookie, fetchImpl, timeoutMs = 25000, signal } = {}) {
  const absolute = url.startsWith('//') ? `https:${url}` : url.replace(/^http:\/\//, 'https://')
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(new Error('字幕下载超时')), timeoutMs)
  const onAbort = () => ac.abort(signal?.reason ?? new Error('操作已取消'))
  if (signal?.aborted) onAbort()
  else signal?.addEventListener('abort', onAbort, { once: true })
  try {
    const res = await fetchImpl(absolute, { headers: headersFor(cookie), signal: ac.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

/**
 * Prefer an accessible human/CC subtitle. If none is usable, return a reason
 * instead of pretending the video was read.
 */
export async function getOfficialSubtitle({ video, player, duration, cookie = '', fetchImpl = fetch, signal }) {
  const all = [
    ...(player?.subtitle?.subtitles ?? []),
    ...(video?.viewSubtitle?.list ?? []),
  ]
  const withUrl = all.filter((s) => s && typeof s.subtitle_url === 'string' && s.subtitle_url.length > 0)
  const seen = new Set()
  const candidates = withUrl
    .filter((s) => {
      const u = s.subtitle_url.startsWith('//') ? `https:${s.subtitle_url}` : s.subtitle_url
      if (seen.has(u)) return false
      seen.add(u)
      return true
    })
    .sort((a, b) => scoreSubtitle(b) - scoreSubtitle(a))
  let firstReason = 'B站接口未返回可用的官方字幕'
  for (const candidate of candidates) {
    try {
      const body = await fetchSubtitleUrl(candidate.subtitle_url, { cookie, fetchImpl, signal })
      const segments = normalizeSubtitleBody(body, duration)
      const assessment = assessSubtitle(segments, duration)
      if (assessment.usable) {
        return {
          ok: true,
          source: 'official-subtitle',
          language: candidate.lan || candidate.lan_doc || '',
          languageLabel: candidate.lan_doc || candidate.lan || '',
          segments,
          assessment,
        }
      }
      firstReason = assessment.reason
    } catch (error) {
      firstReason = `字幕下载失败：${error?.message || error}`
    }
  }
  return { ok: false, source: 'official-subtitle', segments: [], reason: firstReason, candidateCount: withUrl.length }
}

export async function getPlayUrl(bvid, cid, { cookie = '', fetchImpl = fetch, signal } = {}) {
  const q = `bvid=${encodeURIComponent(bvid)}&cid=${encodeURIComponent(cid)}&fnval=4048&fnver=0&fourk=0&qn=80`
  const data = await biliJson(`/x/player/playurl?${q}`, { cookie, fetchImpl, timeoutMs: 30000, signal })
  if (!data) throw new BiliError('B站没有返回音视频流。', 'playurl_empty')
  return data
}

function usableUrls(stream) {
  const urls = [stream?.baseUrl || stream?.base_url || stream?.url, ...(stream?.backupUrl || stream?.backup_url || [])]
  return [...new Set(urls.filter((u) => typeof u === 'string' && /^https?:\/\//.test(u)))]
}

export function chooseAudioStream(play) {
  if (play?.dash) {
    const all = [
      ...(play.dash.audio ?? []),
      ...(play.dash.dolby?.audio ? [play.dash.dolby.audio] : []),
      ...(play.dash.flac?.audio ? [play.dash.flac.audio] : []),
    ].filter(Boolean)
    all.sort((a, b) => Number(b.bandwidth || 0) - Number(a.bandwidth || 0))
    for (const stream of all) {
      const urls = usableUrls(stream)
      if (urls.length) return { kind: 'audio', urls, bandwidth: stream.bandwidth, codecs: stream.codecs, mimeType: stream.mimeType }
    }
  }
  if (Array.isArray(play?.durl) && play.durl.length) {
    return { kind: 'progressive', urls: usableUrls(play.durl[0]), bandwidth: 0 }
  }
  return null
}

export function chooseVideoStream(play, { maxHeight = 720 } = {}) {
  if (!play?.dash || !Array.isArray(play.dash.video)) return null
  const streams = play.dash.video.filter((v) => usableUrls(v).length)
  if (!streams.length) return null
  const below = streams.filter((v) => (Number(v.height) || 0) <= maxHeight)
  const pool = below.length ? below : [...streams].sort((a, b) => (Number(a.height) || 0) - (Number(b.height) || 0)).slice(0, 1)
  pool.sort((a, b) => {
    const ac = /^avc/i.test(String(a.codecs || '')) ? 1 : 0
    const bc = /^avc/i.test(String(b.codecs || '')) ? 1 : 0
    return Number(b.height || 0) - Number(a.height || 0) || bc - ac
  })
  const chosen = pool[0]
  return { kind: 'video', urls: usableUrls(chosen), height: chosen.height, width: chosen.width, codecs: chosen.codecs, id: chosen.id }
}

export async function downloadMedia(urls, dest, { cookie = '', timeoutMs = 240000, fetchImpl = fetch, referer = 'https://www.bilibili.com/', signal } = {}) {
  ensureDir(dest.slice(0, Math.max(dest.lastIndexOf('/'), dest.lastIndexOf('\\'))))
  const list = Array.isArray(urls) ? urls : [urls]
  let lastError
  for (const url of list) {
    const part = `${dest}.part-${process.pid}`
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(new Error('媒体下载超时')), timeoutMs)
    const onAbort = () => ac.abort(signal?.reason ?? new Error('操作已取消'))
    if (signal?.aborted) onAbort()
    else signal?.addEventListener('abort', onAbort, { once: true })
    try {
      const res = await fetchImpl(url, {
        headers: { 'User-Agent': UA, Referer: referer, ...(cookie ? { Cookie: cookie } : {}) },
        signal: ac.signal,
      })
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
      await pipeline(Readable.fromWeb(res.body), createWriteStream(part))
      if (existsSync(dest)) rmSync(dest, { force: true })
      const size = statSync(part).size
      if (size < 1000) throw new Error(`下载内容过小（${size} 字节）`)
      // Rename after a successful download; keep .part only long enough to avoid partial files at the destination.
      const { renameSync } = await import('node:fs')
      renameSync(part, dest)
      return { path: dest, bytes: size }
    } catch (error) {
      lastError = error
      try { if (existsSync(part)) rmSync(part, { force: true }) } catch {}
      if (ac.signal.aborted) break
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
    }
  }
  throw new BiliError(signal?.aborted ? '操作已取消' : `媒体下载失败：${lastError?.message || lastError}`, signal?.aborted ? 'cancelled' : 'download_failed')
}

export function formatTranscript(segments) {
  return segments
    .map((s) => `[${String(Math.floor((s.start || 0) / 3600)).padStart(2, '0')}:${String(Math.floor(((s.start || 0) % 3600) / 60)).padStart(2, '0')}:${String(Math.floor((s.start || 0) % 60)).padStart(2, '0')}] ${s.text}`)
    .join('\n')
}
