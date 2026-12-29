import { existsSync, lstatSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path'
import { BiliError, parseVideoInput } from './bilibili.js'
import { canonicalizeCourseName } from './notes.js'
import { cleanInline } from './util.js'

export const NOTE_USAGE = '用法：/note <视频链接> [保存文件夹]。示例：/note https://www.bilibili.com/video/BV1a34y1d7WN 高等数学。只接受一个视频链接；不填文件夹时自动分类，填写时 PDF 直接保存到该文件夹。'

export function formatNoteUsage(command = 'note') {
  return NOTE_USAGE.replaceAll('/note', `/${command}`)
}

function stripOuterQuotes(text) {
  const s = String(text ?? '').trim()
  if (!s) return { text: '' }
  const first = s[0]
  const last = s[s.length - 1]
  if (first === '"' || first === "'") {
    if (last !== first || s.length < 2) return { error: '保存文件夹的外层引号不成对。' }
    return { text: s.slice(1, -1).trim() }
  }
  if (last === '"' || last === "'") return { error: '保存文件夹的外层引号不成对。' }
  return { text: s }
}

export function parseNoteCommand(rawInput, command = 'note') {
  const usage = formatNoteUsage(command)
  const raw = String(rawInput ?? '').trim()
  if (!raw) return { ok: false, code: 'missing', text: usage }
  const match = raw.match(/^(\S+)(?:[ \t]+([\s\S]*))?$/)
  const urlToken = match?.[1] || ''
  const folderPart = match?.[2] ?? ''
  if (folderPart && /https?:\/\//i.test(folderPart)) return { ok: false, code: 'multiple_urls', text: '只接受一个视频链接；请在链接后面只填写保存文件夹。本次未创建任何文件。' }
  let parsed
  try {
    parsed = parseVideoInput(urlToken)
  } catch (error) {
    return { ok: false, code: 'invalid_url', text: `未识别到有效的 B 站视频链接，请检查链接后重试（${error?.message || error}）。本次未创建任何文件。` }
  }
  const cleaned = stripOuterQuotes(folderPart)
  if (cleaned.error) return { ok: false, code: 'bad_quotes', text: `${cleaned.error}本次未创建任何文件。` }
  const folder = cleaned.text.replace(/\s+/g, ' ').trim()
  const key = parsed.kind === 'short'
    ? `short:${parsed.url.toLowerCase()}`
    : `${parsed.bvid ? `bvid:${parsed.bvid}` : `av:${parsed.aid}`}:p${parsed.page || 1}`
  return { ok: true, usage, url: urlToken, folder: folder || null, parsed, key }
}

const INVALID_SEGMENT = /[<>:"|?*\u0000-\u001f]/
const RESERVED_SEGMENT = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i

function normalizeSegments(text) {
  const unified = String(text ?? '').replace(/\\/g, '/').trim()
  const parts = []
  for (const rawPart of unified.split('/')) {
    const part = cleanInline(rawPart)
    if (!part || part === '.') continue
    if (part === '..') return { error: 'traversal' }
    if (INVALID_SEGMENT.test(part) || RESERVED_SEGMENT.test(part) || /[. ]$/.test(part)) return { error: 'invalid_char', part }
    parts.push(part)
  }
  return { parts }
}

function realExistingAncestor(target) {
  let current = resolve(target)
  const tail = []
  while (!existsSync(current)) {
    const parent = dirname(current)
    if (parent === current) break
    try {
      const info = lstatSync(current)
      if (info.isSymbolicLink()) return { brokenSymlink: true, path: current }
    } catch {}
    tail.unshift(basename(current))
    current = parent
  }
  let real
  try { real = realpathSync.native(current) } catch { real = current }
  return { path: join(real, ...tail) }
}

function containsPath(root, target) {
  const rel = relative(root, target)
  if (process.platform === 'win32') {
    if (!rel) return true
    return !isAbsolute(rel) && rel !== '..' && !rel.toLowerCase().startsWith(`..${sep}`) && !rel.toLowerCase().startsWith('../')
  }
  return rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`))
}

export function pathErrorText(root, code = 'traversal') {
  if (code === 'pdf_filename') return '请填写文件夹，不要填写文件名。PDF 文件名仍由插件自动生成，同名不覆盖。本次未创建任何文件。'
  if (code === 'is_file' || code === 'broken_symlink') return '保存位置不是可用的文件夹，或指向了不可用的链接。请换一个文件夹。本次未创建任何文件。'
  if (code === 'invalid_char') return '保存文件夹名称包含 Windows 不支持的字符，或使用了保留名称。请修改后再试。本次未创建任何文件。'
  if (code === 'root') return '保存文件夹不能是工作区根目录本身，请填写一个子文件夹。本次未创建任何文件。'
  return `保存位置必须位于当前工作区（${root}）内；请去掉 .. 或改用工作区内的相对路径。本次未创建任何文件。`
}

export function resolveExplicitFolder({ root, input, existingFolders = [] }) {
  const rootAbs = resolve(root)
  const raw = String(input ?? '').trim()
  if (!raw) return { ok: false, code: 'empty', text: pathErrorText(rootAbs, 'invalid_char') }
  if (raw === '.' || raw === './' || raw === '.\\') return { ok: false, code: 'root', text: pathErrorText(rootAbs, 'root') }
  const absolute = isAbsolute(raw)
  let rawWithoutRoot = raw.replace(/\\/g, '/')
  if (absolute) rawWithoutRoot = rawWithoutRoot.slice(parse(raw).root.replace(/\\/g, '/').length)
  const normalized = normalizeSegments(rawWithoutRoot)
  if (normalized.error === 'traversal') return { ok: false, code: 'traversal', text: pathErrorText(rootAbs) }
  if (normalized.error) return { ok: false, code: normalized.error, text: pathErrorText(rootAbs, normalized.error) }
  const parts = normalized.parts
  if (!parts.length) return { ok: false, code: 'root', text: pathErrorText(rootAbs, 'root') }
  if (/\.pdf$/i.test(parts[parts.length - 1])) return { ok: false, code: 'pdf_filename', text: pathErrorText(rootAbs, 'pdf_filename') }
  let target = absolute ? resolve(raw) : resolve(rootAbs, ...parts)
  let courseType = parts[parts.length - 1]
  let aliasApplied = false
  if (!absolute && parts.length === 1) {
    const canonical = canonicalizeCourseName(parts[0], existingFolders)
    if (existingFolders.some((name) => canonical === name)) {
      target = join(rootAbs, canonical)
      courseType = canonical
      aliasApplied = canonical !== parts[0]
    }
  }
  try {
    const rootInfo = statSync(rootAbs)
    if (!rootInfo.isDirectory()) return { ok: false, code: 'is_file', text: pathErrorText(rootAbs, 'is_file') }
  } catch {
    if (existsSync(rootAbs)) return { ok: false, code: 'is_file', text: pathErrorText(rootAbs, 'is_file') }
  }
  try {
    const info = lstatSync(target)
    if (info.isSymbolicLink()) {
      try { if (!statSync(target).isDirectory()) return { ok: false, code: 'is_file', text: pathErrorText(rootAbs, 'is_file') } }
      catch { return { ok: false, code: 'broken_symlink', text: pathErrorText(rootAbs, 'broken_symlink') } }
    } else if (!info.isDirectory()) {
      return { ok: false, code: 'is_file', text: pathErrorText(rootAbs, 'is_file') }
    }
  } catch (error) {
    if (error?.code && error.code !== 'ENOENT') return { ok: false, code: 'is_file', text: pathErrorText(rootAbs, 'is_file') }
  }
  const rootReal = realExistingAncestor(rootAbs)
  const targetReal = realExistingAncestor(target)
  if (rootReal.brokenSymlink || targetReal.brokenSymlink || !containsPath(rootReal.path, targetReal.path)) return { ok: false, code: 'traversal', text: pathErrorText(rootAbs) }
  if (!containsPath(rootAbs, target)) return { ok: false, code: 'traversal', text: pathErrorText(rootAbs) }
  if (target === rootAbs) return { ok: false, code: 'root', text: pathErrorText(rootAbs, 'root') }
  return { ok: true, targetDir: target, root: rootAbs, courseType, aliasApplied, relative: relative(rootAbs, target) || '.' }
}

export function assertFolderTargetInsideRoot(root, target) {
  const result = resolveExplicitFolder({ root, input: target })
  if (!result.ok) throw new BiliError(result.text, result.code)
  if (resolve(result.targetDir) !== resolve(target)) throw new BiliError('保存位置在任务排队期间发生了变化，已停止写入，请重新提交。', 'path_changed')
  return result
}

export function resolveOutputRoot(config, workspace) {
  if (!config?.outputDir) return resolve(workspace)
  return isAbsolute(config.outputDir) ? resolve(config.outputDir) : resolve(workspace, config.outputDir)
}

export function outputLabel(root, target) {
  return relative(root, target) || '当前工作区'
}

