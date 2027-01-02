import { closeSync, existsSync, openSync, realpathSync, statSync, unlinkSync, writeSync } from 'node:fs'
import { dirname, isAbsolute, parse, relative, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { homedir } from 'node:os'

function fail(message, code) {
  const error = new Error(message)
  error.code = code
  return error
}

function insideOrEqual(parent, child) {
  const norm = (value) => {
    const resolved = resolve(value)
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved
  }
  const parentAbs = norm(parent)
  const childAbs = norm(child)
  if (parentAbs === childAbs) return true
  const rel = relative(parentAbs, childAbs)
  if (!rel) return true
  if (process.platform === 'win32') return !rel.startsWith('..') && !isAbsolute(rel)
  return !rel.startsWith(`..${'/'}`) && rel !== '..' && !isAbsolute(rel)
}

function samePath(a, b) {
  const left = resolve(String(a || ''))
  const right = resolve(String(b || ''))
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
}

export function protectedDestinationRoots({ dataDir } = {}) {
  const roots = new Set()
  const add = (value) => {
    if (!value || typeof value !== 'string') return
    try { roots.add(resolve(value)) } catch {}
  }
  if (process.platform === 'win32') {
    add(process.env.SystemRoot)
    add(process.env.ProgramFiles)
    add(process.env['ProgramFiles(x86)'])
    add(process.env.ProgramW6432)
  } else {
    for (const value of ['/etc', '/usr', '/bin', '/sbin', '/boot', '/dev', '/proc', '/sys']) add(value)
  }
  add(resolve(homedir(), '.dsh'))
  add(dataDir)
  return [...roots]
}

export function isProtectedDestination(path, { dataDir } = {}) {
  const target = resolve(String(path || ''))
  return protectedDestinationRoots({ dataDir }).some((root) => insideOrEqual(root, target))
}

/**
 * Verify write access by creating and immediately deleting a uniquely named
 * file. `wx` guarantees an existing file can never be overwritten. Only call
 * this after the target has passed type, root and protected-directory checks.
 */
export function probeDirectoryWritable(dir) {
  const target = resolve(String(dir || ''))
  const name = `.dsh-notes-write-test-${process.pid}-${randomBytes(6).toString('hex')}.tmp`
  const file = resolve(target, name)
  let fd = null
  try {
    fd = openSync(file, 'wx', 0o600)
    writeSync(fd, 'dsh-notes write probe\n')
    closeSync(fd)
    fd = null
    unlinkSync(file)
    return { ok: true }
  } catch (error) {
    if (fd !== null) { try { closeSync(fd) } catch {} }
    try { if (existsSync(file)) unlinkSync(file) } catch {}
    return { ok: false, error }
  }
}

function identityFor(stat) {
  const dev = stat?.dev !== undefined && stat?.dev !== null ? String(stat.dev) : null
  const ino = stat?.ino !== undefined && stat?.ino !== null ? String(stat.ino) : null
  return { dev, ino }
}

function evaluateDirectory(resolved, code) {
  let info
  try {
    info = statSync(resolved, { bigint: true })
  } catch (error) {
    if (error?.code === 'ENOENT') return { ok: false, code: 'destination_not_found', message: `保存位置不存在：${resolved}` }
    return { ok: false, code, message: `无法读取保存位置：${error?.message || error}` }
  }
  if (!info.isDirectory()) return { ok: false, code: 'destination_not_directory', message: `保存位置不是文件夹：${resolved}` }
  return { ok: true, info }
}

/**
 * Resolve and validate a batch destination. The selected directory is the final
 * course folder: no implicit child folder or ancestor creation is performed.
 */
export function resolveBatchDestination(input, { dataDir, probe = probeDirectoryWritable, now = () => new Date() } = {}) {
  const raw = String(input ?? '').trim()
  if (!raw) throw fail('请选择一个保存文件夹。', 'destination_not_found')
  if (!isAbsolute(raw)) throw fail('保存位置必须是绝对路径。', 'destination_not_found')
  const selectedPath = resolve(raw)
  if (selectedPath === parse(selectedPath).root) throw fail('保存位置不能是磁盘根目录。', 'destination_protected')
  let realPath
  try {
    realPath = realpathSync.native(selectedPath)
  } catch (error) {
    if (error?.code === 'ENOENT') throw fail(`保存位置不存在：${selectedPath}`, 'destination_not_found')
    throw fail(`无法读取保存位置：${error?.message || error}`, 'destination_not_found')
  }
  if (realPath === parse(realPath).root) throw fail('保存位置不能是磁盘根目录。', 'destination_protected')
  const checked = evaluateDirectory(realPath)
  if (!checked.ok) throw fail(checked.message, checked.code)
  if (isProtectedDestination(realPath, { dataDir })) throw fail('保存位置位于系统或 DSH 保护目录中，不能写入。', 'destination_protected')
  const probeResult = probe(realPath)
  if (!probeResult?.ok) {
    const reason = probeResult?.error?.code ? ` (${probeResult.error.code})` : ''
    throw fail(`保存文件夹不可写，请检查权限或更换位置${reason}。`, 'destination_not_writable')
  }
  const { dev, ino } = identityFor(checked.info)
  return {
    selectedPath,
    realPath,
    root: dirname(realPath),
    dev,
    ino,
    checkedAt: now().toISOString(),
  }
}

/** Re-check a frozen destination against its approval-time snapshot. */
export function verifyBatchDestination(destination, { dataDir, probe = probeDirectoryWritable } = {}) {
  if (!destination || typeof destination !== 'object') throw fail('该批次没有可验证的保存位置快照。', 'destination_changed')
  const stored = String(destination.realPath || '').trim()
  if (!stored || !isAbsolute(stored)) throw fail('批次保存位置缺失。', 'destination_changed')
  if (stored === parse(stored).root) throw fail('保存位置不能是磁盘根目录。', 'destination_protected')
  let realPath
  try {
    realPath = realpathSync.native(stored)
  } catch (error) {
    if (error?.code === 'ENOENT') throw fail(`保存位置已不可用：${stored}`, 'destination_changed')
    throw fail(`无法读取保存位置：${error?.message || error}`, 'destination_changed')
  }
  if (!samePath(realPath, stored)) throw fail('保存位置已被移动或替换。', 'destination_changed')
  const checked = evaluateDirectory(realPath, 'destination_changed')
  if (!checked.ok) throw fail(checked.message, checked.code)
  if (isProtectedDestination(realPath, { dataDir })) throw fail('保存位置位于系统或 DSH 保护目录中，不能写入。', 'destination_protected')
  const current = identityFor(checked.info)
  if (destination.dev && current.dev && String(destination.dev) !== current.dev) throw fail('保存文件夹身份已变化。', 'destination_changed')
  if (destination.ino && current.ino && destination.ino !== '0' && current.ino !== '0' && String(destination.ino) !== current.ino) throw fail('保存文件夹身份已变化。', 'destination_changed')
  const probeResult = probe(realPath)
  if (!probeResult?.ok) {
    const reason = probeResult?.error?.code ? ` (${probeResult.error.code})` : ''
    throw fail(`保存文件夹现在不可写，请恢复权限或更换位置${reason}。`, 'destination_not_writable')
  }
  return { realPath, root: dirname(realPath), dev: current.dev, ino: current.ino }
}

export function destinationErrorCode(error) {
  return error?.code || 'destination_failed'
}
