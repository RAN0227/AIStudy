import { closeSync, existsSync, lstatSync, openSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path'
import { BiliError } from './bilibili.js'
import { canonicalizeCourseName } from './notes.js'
import { parseVideoSourceInput, videoKeyForRef } from './sources.js'
import { cleanInline, safeSegment } from './util.js'

export const NOTE_USAGE = '用法：/note <视频链接> [存储地址] [文件名字]。存储地址是保存文件夹，文件名字可选；不填文件夹时自动分类，不填文件名字时自动生成。支持 B 站及通用公开视频网页。'

export function formatNoteUsage(command = 'note') {
  return NOTE_USAGE.replaceAll('/note', `/${command}`)
}

/** Split up to two path/name arguments, allowing a whole argument to be quoted. */
export function splitNoteArguments(rawInput) {
  const text = String(rawInput ?? '').trim()
  const args = []
  let i = 0
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i++
    if (i >= text.length) break
    const quote = text[i]
    if (quote === '"' || quote === "'") {
      i++
      let value = ''
      let closed = false
      while (i < text.length) {
        if (text[i] === quote) { closed = true; i++; break }
        value += text[i++]
      }
      if (!closed) return { error: '引号不成对。' }
      if (i < text.length && !/\s/.test(text[i])) return { error: '引号必须包住整个参数。' }
      args.push(value.trim().replace(/\s+/g, ' '))
    } else {
      let value = ''
      while (i < text.length && !/\s/.test(text[i])) value += text[i++]
      args.push(value)
    }
  }
  return { args }
}

export function parseNoteCommand(rawInput, command = 'note') {
  const usage = formatNoteUsage(command)
  const raw = String(rawInput ?? '').trim()
  if (!raw) return { ok: false, code: 'missing', text: usage }
  const split = splitNoteArguments(raw)
  if (split.error) return { ok: false, code: 'bad_quotes', text: `${split.error}本次未创建任何文件。` }
  const args = split.args
  const urlToken = args[0] || ''
  if (!urlToken) return { ok: false, code: 'missing', text: usage }
  if (args.length > 3) return { ok: false, code: 'too_many_args', text: `参数过多。${usage}本次未创建任何文件。` }
  const rest = args.slice(1)
  if (rest.some((arg) => /https?:\/\//i.test(arg))) return { ok: false, code: 'multiple_urls', text: '只接受一个视频链接；请在链接后面填写存储地址和可选文件名字。本次未创建任何文件。' }
  let parsed
  try {
    parsed = parseVideoSourceInput(urlToken)
  } catch (error) {
    return { ok: false, code: 'invalid_url', text: `未识别到有效的视频链接，请检查链接后重试（${error?.message || error}）。本次未创建任何文件。` }
  }
  const folder = String(args[1] ?? '').trim().replace(/\s+/g, ' ')
  let fileName = null
  let fileStem = null
  if (args.length === 3) {
    if (!folder) return { ok: false, code: 'missing_folder', text: `填写文件名字时还需要先填写存储地址。${usage}本次未创建任何文件。` }
    const validated = validateExplicitFileName(args[2])
    if (!validated.ok) return { ok: false, code: 'invalid_filename', text: validated.text }
    fileName = validated.fileName
    fileStem = validated.stem
  }
  return { ok: true, usage, url: urlToken, folder: folder || null, fileName, fileStem, parsed, key: videoKeyForRef(parsed) }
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
  if (code === 'pdf_filename') return '第二个参数是存储文件夹，不能写成 PDF 文件名。要自定义文件名，请使用“/note <视频链接> <存储地址> <文件名字>”。本次未创建任何文件。'
  if (code === 'is_file' || code === 'broken_symlink') return '保存位置不是可用的文件夹，或指向了不可用的链接。请换一个文件夹。本次未创建任何文件。'
  if (code === 'invalid_char') return '保存文件夹名称包含 Windows 不支持的字符，或使用了保留名称。请修改后再试。本次未创建任何文件。'
  if (code === 'root') return '保存文件夹不能是工作区根目录本身，请填写一个子文件夹。本次未创建任何文件。'
  return `保存位置必须位于当前允许的输出根（${root}）内；请去掉 .. 或改用输出根内的相对路径。本次未创建任何文件。`
}

/**
 * Validate a filename supplied by the user. Unlike automatic title cleanup,
 * an explicit filename is never silently repaired because that could target a
 * different file than the one the user asked for.
 */
export function validateExplicitFileName(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return { ok: true, fileName: null, stem: null }
  const name = cleanInline(raw)
  const fail = (why) => ({ ok: false, text: `文件名字无效：${why}。请只填写不含路径的文件名，本次未创建任何文件。` })
  if (!name) return fail('不能为空')
  if (name === '.' || name === '..') return fail('不能是 . 或 ..')
  if (name.includes('/') || name.includes('\\') || /^[A-Za-z]:/.test(name)) return fail('不能包含文件夹路径或盘符')
  if (INVALID_SEGMENT.test(name) || RESERVED_SEGMENT.test(name) || /[. ]$/.test(name)) return fail('包含 Windows 不支持的字符、保留名称或以点/空格结尾')
  const stem = /\.pdf$/i.test(name) ? name.slice(0, -4) : name
  if (!stem.trim() || /[. ]$/.test(stem) || INVALID_SEGMENT.test(stem) || RESERVED_SEGMENT.test(stem)) return fail('扩展名前的文件名无效')
  const fileName = `${stem}.pdf`
  if (fileName.length > 180) return fail('文件名过长（最多 180 个字符，含 .pdf）')
  return { ok: true, fileName, stem }
}

export function pdfBaseNameFor({ title, date, fileName }) {
  if (fileName) return String(fileName).replace(/\.pdf$/i, '')
  return `${safeSegment(title, { max: 72, fallback: '未命名视频' })}_知识点总结_${date}`
}

/** Reserve a non-existing PDF path with wx; old files are never overwritten. */
export function nextAvailablePdfPath(dir, baseName) {
  for (let seq = 1; seq <= 999; seq++) {
    const candidate = join(dir, `${baseName}${seq === 1 ? '' : `_${seq}`}.pdf`)
    try {
      const fd = openSync(candidate, 'wx')
      closeSync(fd)
      return { ok: true, path: candidate }
    } catch (error) {
      if (error?.code === 'EEXIST') continue
      return { ok: false, error: `无法创建 PDF 目标文件：${error?.message || error}` }
    }
  }
  return { ok: false, error: '同一文件名已占用 999 个序号，未继续覆盖。' }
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
