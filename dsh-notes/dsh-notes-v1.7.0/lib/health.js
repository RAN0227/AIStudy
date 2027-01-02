import { spawnSync } from 'node:child_process'
import { accessSync, constants, existsSync, statfsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { findBrowser } from './render.js'
import { inspectStudyModel, resolveStudyModel } from './llm.js'
import { findPython, pythonCanImport, runtimePaths } from './runtime.js'
import { resolveOutputRoot } from './workspace.js'

const MODEL_FILES = ['config.json', 'model.bin', 'tokenizer.json', 'vocabulary.txt']

function item(id, label, status, detail, action = '') {
  return { id, label, status, detail, action }
}

function humanBytes(bytes) {
  if (!Number.isFinite(bytes)) return ''
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`
  return `${Math.round(bytes / 1024 ** 2)} MB`
}

export async function runHealth(ctx, config, { workspace = process.cwd() } = {}) {
  const items = []
  const paths = runtimePaths(config.dataDir)
  const outputRoot = resolveOutputRoot(config, workspace)
  let python = null
  try {
    python = findPython(config.pythonPath)
    const version = spawnSync(python, ['--version'], { timeout: 10000, windowsHide: true, encoding: 'utf8' })
    const detail = `${python}${version.status === 0 ? ` · ${String(version.stdout || version.stderr).trim()}` : ''}`
    items.push(item('python', 'Python 运行时', 'ok', detail))
  } catch (error) {
    items.push(item('python', 'Python 运行时', 'fail', error?.message || String(error), '安装 Python 3.10–3.12，或在设置中填写 pythonPath。'))
  }

  if (python) {
    const deps = await pythonCanImport(python, paths)
    items.push(deps.ok
      ? item('asr-deps', 'ASR 依赖（faster-whisper / ctranslate2 / PyAV 等）', 'ok', '依赖可导入')
      : item('asr-deps', 'ASR 依赖（faster-whisper / ctranslate2 / PyAV 等）', 'fail', deps.detail || '缺少依赖', '开启“首次自动准备”，或安装 scripts/requirements.lock.txt 到插件运行库目录后重新检查。'))
    const extractor = await pythonCanImport(python, paths, ['yt_dlp'])
    items.push(extractor.ok
      ? item('video-extractor', '通用视频来源（yt-dlp）', 'ok', 'yt-dlp 可导入，可处理其支持的公开视频网页')
      : item('video-extractor', '通用视频来源（yt-dlp）', 'warn', extractor.detail || '缺少 yt-dlp', '开启“首次自动准备运行库（ASR / 通用视频）”，或在插件运行库目录手动安装 yt-dlp 后重新检查。B 站来源不依赖它。'))
  } else {
    items.push(item('asr-deps', 'ASR 依赖（faster-whisper / ctranslate2 / PyAV 等）', 'fail', 'Python 不可用，无法检查 ASR 依赖', '先修复 Python 运行时。'))
    items.push(item('video-extractor', '通用视频来源（yt-dlp）', 'warn', 'Python 不可用，无法检查通用视频来源', '先修复 Python 运行时。'))
  }

  const requestedModel = String(config.asrModel || 'small')
  let modelReady = false
  let modelPath = ''
  if (/[\\/]/.test(requestedModel) || /^[A-Za-z]:/.test(requestedModel)) {
    modelPath = requestedModel
    modelReady = existsSync(join(modelPath, 'model.bin'))
  } else {
    modelPath = join(paths.models, `faster-whisper-${requestedModel}`)
    modelReady = existsSync(join(modelPath, '.complete.json')) && MODEL_FILES.every((name) => existsSync(join(modelPath, name)))
  }
  items.push(modelReady
    ? item('whisper-model', `Whisper 模型（${requestedModel}）`, 'ok', modelPath)
    : item('whisper-model', `Whisper 模型（${requestedModel}）`, 'warn', `尚未就绪：${modelPath}`, '首次无字幕转写会自动下载；也可先跑一次转写或改用已就绪模型。'))

  try {
    const browser = findBrowser()
    items.push(item('browser', 'Microsoft Edge / Chrome', 'ok', browser))
  } catch (error) {
    items.push(item('browser', 'Microsoft Edge / Chrome', 'fail', error?.message || String(error), '安装 Microsoft Edge 或 Google Chrome，并确保可执行文件在默认路径。'))
  }

  try {
    const model = await resolveStudyModel(ctx, config)
    const info = await inspectStudyModel(ctx, model)
    const vision = Array.isArray(info?.inputModalities) && info.inputModalities.includes('image')
    items.push(vision
      ? item('vision', '当前模型支持图像输入', 'ok', `${model.provider}/${model.model}`)
      : item('vision', '当前模型支持图像输入', 'warn', `未声明支持图像：${model.provider}/${model.model}`, '关键帧核验会跳过；可切换支持图像的模型，或关闭 autoKeyframes。'))
  } catch (error) {
    items.push(item('vision', '当前模型支持图像输入', 'warn', error?.message || String(error), '在 DSH 中选择默认模型，或在设置中填写 provider 与 model。'))
  }

  try {
    if (!existsSync(outputRoot)) throw new Error(`输出根尚不存在：${outputRoot}`)
    accessSync(outputRoot, constants.W_OK)
    let detail = `${outputRoot} 可写`
    let status = 'ok'
    let action = ''
    try {
      const fsInfo = statfsSync(outputRoot)
      const free = Number(fsInfo.bavail) * Number(fsInfo.bsize)
      const total = Number(fsInfo.blocks) * Number(fsInfo.bsize)
      if (Number.isFinite(free)) {
        detail += ` · 剩余约 ${humanBytes(free)}${Number.isFinite(total) ? ` / ${humanBytes(total)}` : ''}`
        if (free < 1024 ** 3) { status = 'warn'; action = '磁盘剩余不足 1 GB，清理空间后再生成 PDF。' }
      }
    } catch {}
    items.push(item('workspace', '输出根可写 / 磁盘空间', status, detail, action))
  } catch (error) {
    items.push(item('workspace', '输出根可写 / 磁盘空间', 'fail', error?.message || String(error), '在设置中修改 outputDir 为已有且可写的目录，或确认当前工作区存在且可写。'))
  }

  items.push(process.env.DSH_BILI_COOKIE
    ? item('cookie', '可选授权 Cookie', 'info', '已设置（不显示、不落盘）')
    : item('cookie', '可选授权 Cookie', 'info', '未设置（可选）'))

  return { ok: items.every((entry) => entry.status !== 'fail'), checkedAt: new Date().toISOString(), outputRoot, items }
}

export function formatHealthText(result) {
  const icon = { ok: '✓', warn: '!', fail: '×', info: '·' }
  const lines = [`运行体检 · ${result.ok ? '可以正常工作' : '存在阻断项'} · ${result.checkedAt}`]
  for (const entry of result.items) {
    lines.push(`${icon[entry.status] || '·'} ${entry.label}：${entry.detail}`)
    if (entry.action) lines.push(`  下一步：${entry.action}`)
  }
  return lines.join('\n')
}
