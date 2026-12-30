import { spawn, spawnSync } from 'node:child_process'
import { createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { BiliError } from './bilibili.js'
import { ensureDir, writeJson } from './util.js'

export const PLUGIN_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const SCRIPTS_DIR = join(PLUGIN_DIR, 'scripts')

const MODEL_REPOS = {
  tiny: 'Systran/faster-whisper-tiny',
  'tiny.en': 'Systran/faster-whisper-tiny.en',
  base: 'Systran/faster-whisper-base',
  'base.en': 'Systran/faster-whisper-base.en',
  small: 'Systran/faster-whisper-small',
  'small.en': 'Systran/faster-whisper-small.en',
  medium: 'Systran/faster-whisper-medium',
  'medium.en': 'Systran/faster-whisper-medium.en',
  'large-v3': 'Systran/faster-whisper-large-v3',
}
// Current Systran/faster-whisper-* repositories ship exactly these four files.
// (Some older converted models also have preprocessor_config.json, but it is not required.)
const MODEL_FILES = ['config.json', 'model.bin', 'tokenizer.json', 'vocabulary.txt']
const YTDLP_PACKAGE = 'yt-dlp==2026.12.12'

export function runtimePaths(dataDir) {
  const base = resolve(dataDir)
  return {
    base,
    runtime: join(base, 'runtime'),
    site: join(base, 'runtime', 'site'),
    models: join(base, 'models'),
    cache: join(base, 'cache'),
    tmp: join(base, 'tmp'),
    pipCache: join(base, 'pip-cache'),
  }
}

export function defaultDataDir() {
  return join(homedir(), '.dsh', 'bili-notes')
}

export function findPython(preferred = '') {
  const candidates = []
  if (preferred) candidates.push(preferred)
  if (process.env.DSH_NOTES_PYTHON) candidates.push(process.env.DSH_NOTES_PYTHON)
  if (process.env.DSH_BILI_PYTHON) candidates.push(process.env.DSH_BILI_PYTHON)
  try {
    const rtRoot = join(homedir(), '.dsh', 'dsh-runtimes')
    for (const name of readdirSync(rtRoot)) {
      candidates.push(join(rtRoot, name, 'dependencies', 'python', 'python.exe'))
      candidates.push(join(rtRoot, name, 'dependencies', 'python', 'bin', 'python3'))
    }
  } catch {}
  candidates.push('python', 'python3')
  for (const candidate of [...new Set(candidates)]) {
    try {
      const out = spawnSync(candidate, ['--version'], { timeout: 10000, windowsHide: true, encoding: 'utf8' })
      if (out.status === 0) return candidate
    } catch {}
  }
  throw new BiliError('找不到可用的 Python 运行时；请安装 Python 3.10–3.12，或配置 DSH_BILI_PYTHON。', 'python_missing')
}

export function pythonEnv(paths, extra = {}) {
  return {
    ...process.env,
    PYTHONIOENCODING: 'utf-8',
    PYTHONUTF8: '1',
    PYTHONPATH: [paths.site, process.env.PYTHONPATH].filter(Boolean).join(process.platform === 'win32' ? ';' : ':'),
    TEMP: paths.tmp,
    TMP: paths.tmp,
    HF_ENDPOINT: process.env.HF_ENDPOINT || 'https://hf-mirror.com',
    HF_HOME: join(paths.base, 'huggingface'),
    ...extra,
  }
}

export async function runProcess(command, args, { timeoutMs = 30 * 60 * 1000, env, cwd, onLine, signal } = {}) {
  return await new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { env, cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    let pending = ''
    let settled = false
    let timer
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      fn(value)
    }
    const abort = () => {
      try { child.kill() } catch {}
      finish(reject, new Error('操作已取消'))
    }
    if (signal) {
      if (signal.aborted) return abort()
      signal.addEventListener('abort', abort, { once: true })
    }
    timer = setTimeout(() => {
      try { child.kill() } catch {}
      finish(reject, new Error(`子进程超过 ${Math.round(timeoutMs / 1000)} 秒未结束`))
    }, timeoutMs)
    child.stdout.on('data', (chunk) => {
      const text = chunk.toString('utf8')
      stdout += text
      pending += text
      if (onLine) {
        const lines = pending.split(/\r?\n/)
        pending = lines.pop() ?? ''
        for (const line of lines) {
          try { onLine(line) } catch {}
        }
      }
    })
    child.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8') })
    child.on('error', (error) => finish(reject, error))
    child.on('close', (code, sig) => {
      if (onLine && pending.trim()) { try { onLine(pending) } catch {} }
      finish(resolvePromise, { code, signal: sig, stdout, stderr })
    })
  })
}

export async function pythonCanImport(python, paths, modules = ['faster_whisper', 'ctranslate2', 'av', 'onnxruntime', 'tokenizers']) {
  try {
    const code = `import importlib.util as u,sys; mods=${JSON.stringify(modules)}; missing=[m for m in mods if u.find_spec(m) is None]; print('OK' if not missing else 'MISSING:'+','.join(missing)); sys.exit(0 if not missing else 3)`
    const result = await runProcess(python, ['-c', code], { timeoutMs: 30000, env: pythonEnv(paths) })
    return { ok: result.code === 0, detail: (result.stdout + result.stderr).trim() }
  } catch (error) {
    return { ok: false, detail: error.message }
  }
}

/** Install/check the extractor used by the generic public-video provider. */
export async function ensureVideoExtractor({ python, paths, autoInstall = true, onLog }) {
  ensureDir(paths.site)
  ensureDir(paths.tmp)
  ensureDir(paths.pipCache)
  const check = await pythonCanImport(python, paths, ['yt_dlp'])
  if (check.ok) return check.detail
  if (!autoInstall) {
    throw new BiliError('本机缺少 yt-dlp，无法读取 B 站之外的通用视频来源。请把插件配置 asrAutoInstall 设为 true 后重试，或手动把 yt-dlp 安装到 <dataDir>/runtime/site。', 'extractor_missing')
  }
  onLog?.(`首次使用通用来源：安装 yt-dlp 到 ${paths.site}…`)
  const env = pythonEnv(paths, { PIP_CACHE_DIR: paths.pipCache, PIP_DISABLE_PIP_VERSION_CHECK: '1' })
  const args = ['-m', 'pip', 'install', '--disable-pip-version-check', '--no-input', '--progress-bar', 'off', '--timeout', '120', '--retries', '5', '--upgrade', '--target', paths.site, YTDLP_PACKAGE]
  const result = await runProcess(python, args, { timeoutMs: 15 * 60 * 1000, env })
  if (result.code !== 0) {
    const tail = `${result.stderr}\n${result.stdout}`.trim().split(/\r?\n/).slice(-8).join('\n')
    throw new BiliError(`yt-dlp 安装失败；请检查网络后重试。\n${tail.slice(-1200)}`, 'extractor_install_failed')
  }
  const after = await pythonCanImport(python, paths, ['yt_dlp'])
  if (!after.ok) throw new BiliError(`yt-dlp 安装后仍不可用：${after.detail}`, 'extractor_install_failed')
  return after.detail
}

/** Install the pinned ASR runtime on first use. */
export async function ensureAsrRuntime({ python, paths, autoInstall = true, onLog }) {
  ensureDir(paths.site)
  ensureDir(paths.tmp)
  ensureDir(paths.pipCache)
  const check = await pythonCanImport(python, paths)
  if (check.ok) return check.detail
  if (!autoInstall) {
    throw new BiliError('本机缺少 faster-whisper 转写运行库。请将插件配置 asrAutoInstall 设为 true 后重试，或手动把 scripts/requirements.lock.txt 安装到 <dataDir>/runtime/site。', 'asr_runtime_missing')
  }
  const requirements = join(SCRIPTS_DIR, 'requirements.lock.txt')
  if (!existsSync(requirements)) throw new BiliError('插件缺少 scripts/requirements.lock.txt，无法安装转写运行库。', 'runtime_broken')
  onLog?.(`首次转写准备：安装本地 ASR 运行库（${paths.site}）…`)
  const env = pythonEnv(paths, { PIP_CACHE_DIR: paths.pipCache, PIP_DISABLE_PIP_VERSION_CHECK: '1' })
  const args = ['-m', 'pip', 'install', '--disable-pip-version-check', '--no-input', '--progress-bar', 'off', '--timeout', '120', '--retries', '5', '--upgrade', '--target', paths.site, '-r', requirements]
  const result = await runProcess(python, args, { timeoutMs: 25 * 60 * 1000, env })
  if (result.code !== 0) {
    const tail = `${result.stderr}\n${result.stdout}`.trim().split(/\r?\n/).slice(-8).join('\n')
    throw new BiliError(`ASR 运行库安装失败；请检查网络后重试。\n${tail.slice(-1200)}`, 'asr_install_failed')
  }
  const after = await pythonCanImport(python, paths)
  if (!after.ok) throw new BiliError(`ASR 运行库安装后仍不可用：${after.detail}`, 'asr_install_failed')
  return after.detail
}

async function streamDownload(url, part, { timeoutMs, fetchImpl = fetch }) {
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(new Error('下载超时')), timeoutMs)
  try {
    const res = await fetchImpl(url, { signal: ac.signal, redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 dsh-notes' } })
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
    await pipeline(Readable.fromWeb(res.body), createWriteStream(part))
    return statSync(part).size
  } finally {
    clearTimeout(timer)
  }
}

async function rangedDownload(url, dest, part, { total, timeoutMs }) {
  const fs = await import('node:fs/promises')
  const handle = await fs.open(part, 'w+')
  const chunkSize = 512 * 1024
  const concurrency = 24
  let next = 0
  let done = 0
  const started = Date.now()
  let failed = null
  try {
    await handle.truncate(total)
    const worker = async () => {
      while (true) {
        if (failed) return
        const index = next++
        if (index * chunkSize >= total) return
        const start = index * chunkSize
        const end = Math.min(total - 1, start + chunkSize - 1)
        let lastError
        for (let attempt = 0; attempt < 4; attempt++) {
          const ac = new AbortController()
          const timer = setTimeout(() => ac.abort(new Error('分段下载超时')), Math.max(60000, timeoutMs / 4))
          try {
            const res = await fetch(url, {
              headers: { Range: `bytes=${start}-${end}`, 'User-Agent': 'Mozilla/5.0 dsh-notes' },
              signal: ac.signal,
              redirect: 'follow',
            })
            if (res.status !== 206) throw new Error(`HTTP ${res.status}（需要 Range 206）`)
            const buffer = Buffer.from(await res.arrayBuffer())
            if (buffer.length !== end - start + 1) throw new Error(`分段长度不符：${buffer.length}/${end - start + 1}`)
            await handle.write(buffer, 0, buffer.length, start)
            done += buffer.length
            lastError = undefined
            break
          } catch (error) {
            lastError = error
            if (Date.now() - started > timeoutMs) throw new Error('分段下载总超时')
            await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)))
          } finally {
            clearTimeout(timer)
          }
        }
        if (lastError) { failed = lastError; return }
      }
    }
    await Promise.all(Array.from({ length: concurrency }, () => worker()))
    if (failed) throw failed
    if (done !== total) throw new Error(`下载总字节数不符：${done}/${total}`)
  } finally {
    await handle.close()
  }
}

async function downloadFile(url, dest, { timeoutMs = 20 * 60 * 1000 } = {}) {
  ensureDir(dirname(dest))
  const part = `${dest}.part-${process.pid}`
  try {
    let usedRange = false
    // Probe Range support with a one-byte request. The HF mirror's CDN handles
    // ranged requests well, while a plain fetch of model.bin can stall.
    try {
      const probe = await fetch(url, { headers: { Range: 'bytes=0-0', 'User-Agent': 'Mozilla/5.0 dsh-notes' }, redirect: 'follow' })
      const range = probe.headers.get('content-range') || ''
      try { await probe.body?.cancel() } catch {}
      const m = range.match(/\/(\d+)$/)
      if (probe.status === 206 && m && Number(m[1]) > 1024 * 1024) {
        await rangedDownload(url, dest, part, { total: Number(m[1]), timeoutMs })
        usedRange = true
      }
    } catch (error) {
      try { rmSync(part, { force: true }) } catch {}
      throw error
    }
    if (!usedRange) await streamDownload(url, part, { timeoutMs })
    const size = statSync(part).size
    if (size < 10) throw new Error('下载的文件过小')
    rmSync(dest, { force: true })
    renameSync(part, dest)
    return size
  } catch (error) {
    try { rmSync(part, { force: true }) } catch {}
    throw error
  }
}

/** Download (once) the converted CTranslate2 Whisper model files from the HF mirror. */
export async function ensureWhisperModel({ model, paths, onLog }) {
  const requested = String(model || 'small').trim()
  if (existsSync(requested) && statSync(requested).isDirectory()) {
    if (!existsSync(join(requested, 'model.bin'))) throw new BiliError(`本地 Whisper 模型目录缺少 model.bin：${requested}`, 'model_missing')
    return requested
  }
  const repo = MODEL_REPOS[requested]
  if (!repo) {
    throw new BiliError(`不支持的 asrModel「${requested}」。可填：${Object.keys(MODEL_REPOS).join('、')}，或填本地 faster-whisper 模型目录。`, 'model_unknown')
  }
  const target = join(paths.models, repo.split('/').pop())
  const marker = join(target, '.complete.json')
  if (existsSync(marker) && MODEL_FILES.every((name) => existsSync(join(target, name)))) return target
  ensureDir(target)
  const endpoints = [process.env.HF_ENDPOINT || 'https://hf-mirror.com', 'https://huggingface.co']
  let lastError
  for (const endpoint of [...new Set(endpoints)]) {
    let endpointOk = true
    for (const name of MODEL_FILES) {
      const dest = join(target, name)
      if (existsSync(dest) && statSync(dest).size > 10) continue
      const url = `${endpoint}/${repo}/resolve/main/${name}?download=true`
      onLog?.(`首次转写准备：下载 Whisper ${requested} 模型文件 ${name}…`)
      let ok = false
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await downloadFile(url, dest)
          ok = true
          break
        } catch (error) {
          lastError = error
        }
      }
      if (!ok) { endpointOk = false; break }
    }
    if (endpointOk) {
      writeJson(marker, { model: requested, repo, downloadedAt: new Date().toISOString(), files: MODEL_FILES })
      return target
    }
  }
  throw new BiliError(`Whisper 模型下载失败：${lastError?.message || lastError}`, 'model_download_failed')
}

export async function transcribeAudio({ python, paths, modelPath, audioPath, outJson, language = 'auto', device = 'cpu', computeType = 'int8', onLog, onProgress, signal }) {
  ensureDir(dirname(outJson))
  const script = join(SCRIPTS_DIR, 'transcribe.py')
  const args = [script, '--audio', audioPath, '--model', modelPath, '--out', outJson, '--language', language || 'auto', '--device', device || 'cpu', '--compute-type', computeType || 'int8']
  const result = await runProcess(python, args, {
    timeoutMs: 2 * 60 * 60 * 1000,
    env: pythonEnv(paths),
    signal,
    onLine: (line) => {
      try {
        const ev = JSON.parse(line)
        if (ev?.type === 'progress') {
          onLog?.(`转写中 ${Math.round((ev.progress || 0) * 100)}%（${ev.text || ''}）`)
          try { onProgress?.(Math.max(0, Math.min(1, Number(ev.progress) || 0)), ev.text || '') } catch {}
        }
        else if (ev?.type === 'log') onLog?.(ev.text || '')
      } catch { if (line.trim()) onLog?.(line.trim()) }
    },
  })
  if (result.code !== 0) {
    const tail = `${result.stderr}\n${result.stdout}`.trim().split(/\r?\n/).slice(-8).join('\n')
    throw new BiliError(`本地转写失败：${tail.slice(-1400) || `退出码 ${result.code}`}`, 'asr_failed')
  }
  const parsed = JSON.parse(readFileSync(outJson, 'utf8'))
  if (!Array.isArray(parsed.segments) || !parsed.segments.length) {
    throw new BiliError('转写没有返回任何可用文本。', 'asr_empty')
  }
  return parsed
}

export async function extractFrames({ python, paths, videoPath, requests, outDir, maxHeight = 720 }) {
  ensureDir(outDir)
  const script = join(SCRIPTS_DIR, 'extract_frames.py')
  const args = [script, '--video', videoPath, '--times', JSON.stringify(requests), '--out-dir', outDir]
  const result = await runProcess(python, args, { timeoutMs: 10 * 60 * 1000, env: pythonEnv(paths) })
  if (result.code !== 0) {
    const tail = `${result.stderr}\n${result.stdout}`.trim().split(/\r?\n/).slice(-8).join('\n')
    throw new BiliError(`关键帧提取失败：${tail.slice(-1200)}`, 'frames_failed')
  }
  const parsed = JSON.parse(readFileSync(join(outDir, 'frames.json'), 'utf8'))
  return parsed.frames || []
}
