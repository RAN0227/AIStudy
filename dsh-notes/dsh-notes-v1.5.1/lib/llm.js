import { randomUUID } from 'node:crypto'
import { BiliError } from './bilibili.js'

export async function resolveStudyModel(ctx, config) {
  const selection = ctx.get('agentDefaultModel')?.currentSelection?.()
  if (config.provider && config.model) return { provider: config.provider, model: config.model }
  if (selection?.provider && selection?.model) {
    return { provider: selection.provider, model: selection.model }
  }
  const providers = ctx.llm?.listProviders?.() ?? []
  for (const provider of providers) {
    const id = typeof provider === 'string' ? provider : provider?.id
    if (!id) continue
    try {
      const models = await ctx.llm.listModels(id)
      if (models?.length) return { provider: id, model: models[0].id }
    } catch {}
  }
  throw new BiliError('无法确定用于整理笔记的对话模型。请先在 DSH 中选择默认模型，或在插件配置中填写 provider 与 model。', 'model_missing')
}

export async function inspectStudyModel(ctx, model) {
  try {
    return await ctx.llm.resolveModelInfo(model.provider, model.model)
  } catch {
    return null
  }
}

export function makeUserMessage(text, attachments = []) {
  return {
    role: 'user',
    id: randomUUID(),
    content: [{ type: 'text', text }, ...attachments.map((attachment) => ({ type: 'image', attachment }))],
  }
}

/**
 * Stream one text call through the Host's default model. Reasoning deltas are
 * ignored; only the answer text is accumulated.
 */
export async function callModelText(ctx, model, { system, user, messages, maxTokens = 8192, timeoutMs = 360000, signal, purpose = 'study-notes', reasoningEffort }) {
  const ac = new AbortController()
  const onAbort = () => ac.abort(signal?.reason ?? new Error('已取消'))
  if (signal) {
    if (signal.aborted) onAbort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  const timer = setTimeout(() => ac.abort(new Error('模型调用超时')), timeoutMs)
  let text = ''
  let finish = null
  try {
    const requestMessages = messages ?? [makeUserMessage(user)]
    const request = {
      provider: model.provider,
      model: model.model,
      system,
      messages: requestMessages,
      maxTokens,
      signal: ac.signal,
      purpose,
    }
    if (reasoningEffort) request.reasoningEffort = reasoningEffort
    const stream = ctx.llm.stream(request)
    for await (const chunk of stream) {
      if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
      if (chunk?.type === 'block-end' && chunk.block?.type === 'text' && !text) text = String(chunk.block.text ?? '')
      if (chunk?.type === 'finish') finish = chunk.reason
    }
    if (finish?.kind === 'error' || finish?.kind === 'aborted') {
      const reason = finish.failure?.message || finish.failure?.code || finish.kind
      const failure = new BiliError(`模型调用失败：${reason}`, 'llm_failed')
      if (text.trim()) failure.partialText = text.trim()
      throw failure
    }
    if (finish?.kind === 'max-tokens') {
      const failure = new BiliError('模型输出达到 token 上限而被截断；请提高插件配置中的 maxNotesTokens 后重试。', 'llm_truncated')
      if (text.trim()) failure.partialText = text.trim()
      throw failure
    }
    const result = text.trim()
    if (!result) throw new BiliError('模型没有返回可用的文本内容。', 'llm_empty')
    return result
  } catch (error) {
    if (error instanceof BiliError) throw error
    if (ac.signal.aborted) throw new BiliError(`模型调用中止：${ac.signal.reason?.message || ac.signal.reason || '超时或已取消'}`, 'llm_aborted')
    throw new BiliError(`模型调用失败：${error?.message || error}`, 'llm_failed')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}
