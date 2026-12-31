import { isIP } from 'node:net'
import { BiliError, parseVideoInput as parseBilibiliVideoInput, resolveVideoInput as resolveBilibiliVideoInput } from './bilibili.js'

const URL_RE = /https?:\/\/[^\s<>"']+/gi

function stripTrailingPunctuation(value) {
  return String(value).replace(/[),.;:!?\]}，。；：！？、）】〉》]+$/u, '')
}

function isPrivateHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (!host) return true
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return true
  const ip = isIP(host)
  if (ip === 4) {
    const p = host.split('.').map(Number)
    return p[0] === 0 || p[0] === 10 || p[0] === 127 || p[0] >= 224 ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168)
  }
  if (ip === 6) {
    const compact = host.replace(/^::ffff:/, '')
    return host === '::1' || host === '::' || /^f[cd]/.test(host) || /^fe[89ab]/.test(host) || compact === '127.0.0.1'
  }
  return false
}

function youtubeVideoId(url) {
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] || null
  if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
    const fromQuery = url.searchParams.get('v')
    if (fromQuery) return fromQuery
    const match = url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/)
    if (match) return match[1]
  }
  return null
}

function genericKey(url) {
  const ytId = youtubeVideoId(url)
  if (ytId) return `ytdlp:youtube:${ytId}`
  const copy = new URL(url.href)
  copy.hash = ''
  for (const key of [...copy.searchParams.keys()]) {
    if (/^(utm_|spm$|vd_source$|fbclid$|gclid$|yclid$|_hs)/i.test(key)) copy.searchParams.delete(key)
  }
  copy.searchParams.sort()
  return `ytdlp:url:${copy.href}`
}

/**
 * Recognize a single public web video page outside Bilibili. This is only the
 * URL-shape/provider boundary; yt-dlp performs the actual source extraction.
 */
export function parseGenericVideoInput(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return null
  const urls = [...raw.matchAll(URL_RE)].map((match) => stripTrailingPunctuation(match[0]))
  if (!urls.length) {
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) throw new BiliError('只支持 http(s) 的公开视频网页链接。', 'invalid_url')
    return null
  }
  if (urls.length > 1) throw new BiliError('一次只能处理一个视频链接，请确认使用哪一个。', 'multiple_urls')
  let url
  try { url = new URL(urls[0]) } catch { throw new BiliError('视频链接格式无效，请确认后再试。', 'invalid_url') }
  const host = url.hostname.toLowerCase()
  if (host === 'bilibili.com' || host.endsWith('.bilibili.com') || host === 'b23.tv' || host.endsWith('.b23.tv')) return null
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new BiliError('只支持 http(s) 的公开视频网页链接。', 'invalid_url')
  if (isPrivateHost(host)) throw new BiliError('只接受公开视频网页链接，不接受 localhost 或私有网络地址。', 'invalid_url')
  return {
    kind: 'generic',
    provider: 'ytdlp',
    url: url.href,
    canonicalUrl: url.href,
    original: raw,
    key: genericKey(url),
  }
}

/** Provider-aware replacement for the old Bilibili-only parser. */
export function parseVideoSourceInput(input) {
  const generic = parseGenericVideoInput(input)
  if (generic) return generic
  const raw = String(input ?? '').trim()
  try {
    return { ...parseBilibiliVideoInput(raw), provider: 'bilibili' }
  } catch (error) {
    const biliLike = /(?:bilibili\.com|b23\.tv)/i.test(raw) || /^BV[0-9A-Za-z]{10}$/.test(raw) || /^av\d+$/i.test(raw)
    if (biliLike || error?.code === 'multiple_urls') throw error
    throw new BiliError('未识别到有效的视频链接。请提供受支持的公开视频网页链接（例如 bilibili.com/video/… 或 yt-dlp 支持的站点）。', error?.code || 'invalid_url')
  }
}

export async function resolveVideoSourceInput(input, options = {}) {
  const ref = parseVideoSourceInput(input)
  if (ref.provider !== 'bilibili') return ref
  const resolved = await resolveBilibiliVideoInput(input, options)
  return { ...resolved, provider: 'bilibili' }
}

export function videoKeyForRef(ref) {
  if (!ref) return null
  if (ref.provider === 'ytdlp') return ref.key || `ytdlp:url:${String(ref.url || '').trim()}`
  if (ref.kind === 'short') return `short:${String(ref.url || '').toLowerCase()}`
  return `${ref.bvid ? `bvid:${ref.bvid}` : `av:${ref.aid}`}:p${ref.page || 1}`
}

export function videoKeyForGenericInfo(info) {
  const extractor = String(info?.extractor_key || info?.extractor || 'generic').toLowerCase().replace(/[^a-z0-9_-]+/g, '-')
  const id = String(info?.id || '').trim()
  return id ? `ytdlp:${extractor}:${id}` : null
}
