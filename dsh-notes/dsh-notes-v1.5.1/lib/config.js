import { isAbsolute } from 'node:path'
import { defaultDataDir } from './runtime.js'
import { readJson, writeJson } from './util.js'
import { dirname, join } from 'node:path'

export const DEFAULTS = {
  outputDir: null,
  dataDir: null,
  provider: null,
  model: null,
  asrModel: 'small',
  asrAutoInstall: true,
  asrDevice: 'cpu',
  asrComputeType: 'int8',
  asrLanguage: 'auto',
  autoKeyframes: true,
  maxKeyframes: 4,
  frameMaxHeight: 720,
  maxKeyframeDurationSec: 3600,
  maxChunkChars: 12000,
  maxNotesTokens: 16384,
  timeZone: 'Asia/Shanghai',
  pythonPath: null,
}

export const CONFIG_KEYS = Object.freeze(Object.keys(DEFAULTS))
export const EDITABLE_CONFIG_KEYS = Object.freeze(CONFIG_KEYS.filter((key) => key !== 'dataDir'))

export function normalizeConfig(raw, { env = process.env, defaultData = defaultDataDir } = {}) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const config = { ...DEFAULTS, ...input }
  for (const key of Object.keys(input)) {
    if (!(key in DEFAULTS)) throw new Error(`dsh-notes: 未知配置项 "${key}"`)
  }
  for (const key of ['asrAutoInstall', 'autoKeyframes']) {
    if (typeof config[key] !== 'boolean') throw new Error(`dsh-notes: ${key} 必须是布尔值`)
  }
  for (const key of ['maxKeyframes', 'frameMaxHeight', 'maxKeyframeDurationSec', 'maxChunkChars', 'maxNotesTokens']) {
    if (!Number.isFinite(config[key]) || config[key] <= 0) throw new Error(`dsh-notes: ${key} 必须是正数`)
  }
  for (const key of ['outputDir', 'dataDir', 'provider', 'model', 'asrModel', 'asrDevice', 'asrComputeType', 'asrLanguage', 'timeZone', 'pythonPath']) {
    if (config[key] !== null && typeof config[key] !== 'string') throw new Error(`dsh-notes: ${key} 必须是字符串或 null`)
  }
  if ((config.provider && !config.model) || (!config.provider && config.model)) throw new Error('dsh-notes: provider 与 model 必须同时填写或同时留空')
  if (input.dataDir && !isAbsolute(input.dataDir)) throw new Error('dsh-notes: dataDir 必须是绝对路径')
  config.dataDir = input.dataDir || env.DSH_NOTES_DATA || env.DSH_BILI_NOTES_DATA || defaultData()
  return config
}

export function settingsFile(dataDir) {
  return join(dataDir, 'state', 'settings.json')
}

/** Load the settings-page overlay. A corrupt file never prevents the plugin from starting. */
export function loadConfig(raw, onWarning = () => {}) {
  const base = normalizeConfig(raw)
  const saved = readJson(settingsFile(base.dataDir), {})
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base
  try {
    const accepted = {}
    for (const key of EDITABLE_CONFIG_KEYS) if (Object.hasOwn(saved, key)) accepted[key] = saved[key]
    return normalizeConfig({ ...raw, ...accepted, dataDir: base.dataDir }, { env: {}, defaultData: () => base.dataDir })
  } catch (error) {
    onWarning?.(`无法读取设置页配置覆盖，使用原始配置：${error.message}`)
    return base
  }
}

export function validateConfigPatch(current, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('配置修改必须是一个 JSON 对象')
  const keys = Object.keys(patch)
  if (!keys.length) throw new Error('没有要保存的配置项')
  for (const key of keys) {
    if (key === 'dataDir') throw new Error('dataDir 只能在 profile 配置中修改，设置页仅展示当前值')
    if (!EDITABLE_CONFIG_KEYS.includes(key)) throw new Error(`未知配置项：${key}`)
  }
  const normalized = normalizeConfig({ ...current, ...patch }, { env: {}, defaultData: () => current.dataDir })
  const clean = {}
  for (const key of keys) clean[key] = normalized[key]
  return clean
}

export function saveConfigPatch(current, patch) {
  const clean = validateConfigPatch(current, patch)
  const file = settingsFile(current.dataDir)
  const saved = readJson(file, {})
  const next = { ...(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}), ...clean }
  writeJson(file, next)
  return clean
}

export function publicConfig(config) {
  const out = {}
  for (const key of CONFIG_KEYS) if (key !== 'dataDir') out[key] = config[key]
  return out
}
