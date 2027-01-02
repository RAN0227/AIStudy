import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { marked } from '../assets/vendor/marked/marked.esm.js'
import katex from '../assets/vendor/katex/katex.mjs'
import { BiliError, getVideoInfo } from './bilibili.js'
import { ensureDir, escapeHtml } from './util.js'
import { PLUGIN_DIR } from './runtime.js'

const inlineKatexNonStandardRule = /^(\${1,2})(?!\$)((?:\\.|[^\\\n])*?(?:\\.|[^\\\n\$]))\1/
const blockKatexRule = /^(\${1,2})\n((?:\\[^]|[^\\])+?)\n\1(?:\n|$)/
const inlineParenRule = /^\\\(([\s\S]*?)\\\)/
const inlineBracketRule = /^\\\[([\s\S]*?)\\\]/

function katexRenderer(options, newlineAfter) {
  return (token) => {
    try {
      return katex.renderToString(token.text, {
        displayMode: token.displayMode,
        throwOnError: false,
        errorColor: '#b42318',
        trust: false,
        strict: 'ignore',
        output: 'html',
        ...options,
      }) + (newlineAfter ? '\n' : '')
    } catch {
      return `<code class="math-fallback">${escapeHtml(token.raw || token.text)}</code>`
    }
  }
}

function inlineKatex(options) {
  const rule = inlineKatexNonStandardRule
  return {
    name: 'inlineKatex',
    level: 'inline',
    start(src) {
      const m = src.match(/\$|\\\(|\\\[/)
      return m ? m.index : undefined
    },
    tokenizer(src) {
      if (src.startsWith('\\(')) {
        const m = src.match(inlineParenRule)
        if (!m) return undefined
        return { type: 'inlineKatex', raw: m[0], text: m[1].trim(), displayMode: false }
      }
      if (src.startsWith('\\[')) {
        const m = src.match(inlineBracketRule)
        if (!m) return undefined
        return { type: 'inlineKatex', raw: m[0], text: m[1].trim(), displayMode: true }
      }
      const match = src.match(rule)
      if (!match) return undefined
      return { type: 'inlineKatex', raw: match[0], text: match[2].trim(), displayMode: match[1].length === 2 }
    },
    renderer: katexRenderer(options, false),
  }
}

function blockKatex(options) {
  return {
    name: 'blockKatex',
    level: 'block',
    tokenizer(src) {
      const backslash = src.match(/^\\\[([\s\S]*?)\\\](?:[ \t]*(?:\n|$))/)
      if (backslash) {
        return { type: 'blockKatex', raw: backslash[0], text: backslash[1].trim(), displayMode: true }
      }
      const match = src.match(blockKatexRule)
      if (!match) return undefined
      return { type: 'blockKatex', raw: match[0], text: match[2].trim(), displayMode: match[1].length === 2 }
    },
    renderer: katexRenderer(options, true),
  }
}

marked.use({ gfm: true, breaks: false, extensions: [inlineKatex({ nonStandard: true }), blockKatex({})] })

/** Strip active content from model-produced HTML before printing. */
export function sanitizeRenderedHtml(html) {
  return String(html)
    .replace(/<(script|style|iframe|object|embed|form|link|meta|base)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|link|meta|base)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\2/gi, '')
}

export function markdownToHtml(markdown) {
  const rendered = marked.parse(String(markdown ?? ''), { async: false })
  return sanitizeRenderedHtml(rendered)
}

function timestampSeconds(token) {
  const bits = token.split(':').map(Number)
  if (bits.some((n) => !Number.isFinite(n))) return null
  if (bits.length === 2) return bits[0] * 60 + bits[1]
  if (bits.length === 3) return bits[0] * 3600 + bits[1] * 60 + bits[2]
  return null
}

function timestampLinkHref(source, seconds) {
  const host = source.hostname.toLowerCase()
  if (host === 'bilibili.com' || host.endsWith('.bilibili.com')) {
    const link = new URL(source.href)
    link.searchParams.set('t', String(seconds))
    return link.href
  }
  if (host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com')) {
    const link = new URL(source.href)
    link.searchParams.set('t', `${seconds}s`)
    return link.href
  }
  return null
}

/** Turn plain transcript timestamps in rendered prose into evidence links. */
export function decorateTimestampLinks(html, markdown) {
  const sourceMatch = String(markdown ?? '').match(/^- 来源链接：\s*(\S+)\s*$/m)
  if (!sourceMatch) return html
  let source
  try { source = new URL(sourceMatch[1]) } catch { return html }
  if (!timestampLinkHref(source, 0)) return html
  const timestamp = /(?<!\d)(\d{2}:\d{2}(?::\d{2})?)(?!\d)/g
  const skipTags = new Set(['a', 'code', 'pre', 'script', 'style'])
  let skipDepth = 0
  const parts = String(html ?? '').split(/(<[^>]*>)/g)
  const out = parts.map((part) => {
    if (part.startsWith('<')) {
      const m = part.match(/^<\s*(\/?)\s*([a-zA-Z0-9]+)/)
      if (m && skipTags.has(m[2].toLowerCase())) {
        const closing = m[1] === '/'
        const selfClosing = /\/\s*>$/.test(part)
        if (closing) skipDepth = Math.max(0, skipDepth - 1)
        else if (!selfClosing) skipDepth++
      }
      return part
    }
    if (skipDepth > 0 || !part) return part
    return part.replace(timestamp, (raw) => {
      const seconds = timestampSeconds(raw)
      if (seconds === null) return raw
      const href = timestampLinkHref(source, seconds)
      if (!href) return raw
      return `<a class="timestamp-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${raw}</a>`
    })
  })
  return out.join('')
}

export function buildHtml(markdown) {
  const css = readFileSync(join(PLUGIN_DIR, 'assets', 'notes.css'), 'utf8')
  const katexCss = pathToFileURL(join(PLUGIN_DIR, 'assets', 'vendor', 'katex', 'katex.min.css')).href
  const body = decorateTimestampLinks(markdownToHtml(markdown), markdown)
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>视频学习笔记</title>
<link rel="stylesheet" href="${katexCss}">
<style>${css}</style>
</head>
<body>
<main class="notes">
${body}
</main>
</body>
</html>
`
}

export function findBrowser() {
  const candidates = [
    process.env.DSH_BILI_BROWSER,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean)
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  const command = 'where.exe'
  for (const name of ['msedge.exe', 'chrome.exe']) {
    try {
      const out = spawnSync(command, [name], { encoding: 'utf8', windowsHide: true, timeout: 5000 })
      const first = (out.stdout || '').split(/\r?\n/).map((x) => x.trim()).find((x) => x && existsSync(x))
      if (first) return first
    } catch {}
  }
  throw new BiliError('没有找到可用于把 HTML 打印为 PDF 的 Microsoft Edge 或 Google Chrome。', 'browser_missing')
}

/** Edge may restart itself when a compat layer is inherited; strip it. */
export function browserEnvironment(env = process.env) {
  const out = { ...env }
  for (const key of Object.keys(out)) if (key.toUpperCase() === '__COMPAT_LAYER') delete out[key]
  return out
}

function sleepSync(ms) {
  const view = new Int32Array(new SharedArrayBuffer(4))
  Atomics.wait(view, 0, 0, ms)
}

/**
 * Edge can exit with code 0 before the PDF is flushed by its restarted
 * process. Wait for two stable sizes and the PDF header before trusting it.
 */
export function waitForPdf(pdfPath, timeoutMs = 10000) {
  const started = Date.now()
  let lastSize = -1
  let stable = 0
  while (Date.now() - started <= timeoutMs) {
    try {
      if (existsSync(pdfPath)) {
        const size = statSync(pdfPath).size
        const header = size >= 5 ? readFileSync(pdfPath).subarray(0, 5).toString('ascii') : ''
        if (size > 1000 && header === '%PDF-' && size === lastSize) stable += 1
        else stable = 0
        lastSize = size
        if (stable >= 1) return true
      } else { stable = 0; lastSize = -1 }
    } catch {}
    sleepSync(250)
  }
  return false
}

function runBrowser(browser, args, timeoutMs = 150000) {
  return new Promise((resolve, reject) => {
    const child = spawnSync(browser, args, { timeout: timeoutMs, windowsHide: true, encoding: 'utf8', env: browserEnvironment() })
    if (child.error && child.error.code !== 'ETIMEDOUT') return reject(child.error)
    resolve(child)
  })
}

/** Render HTML with headless Edge/Chrome to an exact output path. */
export async function renderPdfFromHtml(html, pdfPath, { dataDir, timeoutMs = 150000 } = {}) {
  const browser = findBrowser()
  const work = join(dataDir, 'tmp', `pdf-${Date.now()}-${randomBytes(4).toString('hex')}`)
  ensureDir(work)
  const htmlPath = join(work, 'notes.html')
  const profile = join(work, 'browser-profile')
  writeFileSync(htmlPath, html, 'utf8')
  ensureDir(dirname(pdfPath))
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-sync',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-crash-reporter',
    '--no-pdf-header-footer',
    `--user-data-dir=${profile}`,
    `--print-to-pdf=${pdfPath}`,
    pathToFileURL(htmlPath).href,
  ]
  try {
    const result = await runBrowser(browser, args, timeoutMs)
    if (result.error?.code === 'ETIMEDOUT') throw new BiliError('PDF 渲染超时（Edge/Chrome 无头打印未在限定时间内完成）。', 'pdf_timeout')
    if (result.status !== 0) {
      const detail = `${result.stderr || ''}\n${result.stdout || ''}`.trim().split(/\r?\n/).filter(Boolean).slice(-4).join(' ')
      throw new BiliError(`PDF 渲染失败（浏览器退出码 ${result.status}）：${detail.slice(-500)}`, 'pdf_failed')
    }
    if (!waitForPdf(pdfPath, 10000)) {
      const detail = `${result.stderr || ''}\n${result.stdout || ''}`.trim().split(/\r?\n/).filter(Boolean).slice(-4).join(' ')
      throw new BiliError(`PDF 渲染失败：浏览器退出后 10 秒内没有写出可用的 PDF。${detail ? ` ${detail.slice(-300)}` : ''}`, 'pdf_failed')
    }
    const bytes = readFileSync(pdfPath)
    if (bytes.length < 1000 || bytes.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new BiliError('浏览器没有生成有效的 PDF 文件。', 'pdf_failed')
    }
    return { path: pdfPath, bytes: bytes.length }
  } finally {
    try { rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 }) } catch {}
  }
}

export async function createPdfFile({ markdown, targetPath, dataDir, timeoutMs }) {
  const html = buildHtml(markdown)
  return await renderPdfFromHtml(html, targetPath, { dataDir, timeoutMs })
}
