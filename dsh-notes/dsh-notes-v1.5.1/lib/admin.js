import { readJson } from './util.js'
import { join } from 'node:path'
import { latestRevision, listRevisions, revisionSummary, saveRevision } from './revisions.js'

export const API_PREFIX = '/api/notes'

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

function readBody(req, limit = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0
    const chunks = []
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > limit) { reject(new Error('请求内容过大')); req.destroy(); return }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve({})
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
      catch { reject(new Error('请求不是合法的 JSON')) }
    })
    req.on('error', reject)
  })
}

function compactTask(task) {
  return {
    id: task.id, createdAt: task.createdAt, updatedAt: task.updatedAt, startedAt: task.startedAt,
    completedAt: task.completedAt, status: task.status, phaseId: task.phaseId, phase: task.phase,
    detail: task.detail, progress: task.progress, origin: task.origin,
    provider: task.provider || null, providerName: task.providerName || null,
    bvid: task.bvid, page: task.page, title: task.title, canonicalUrl: task.canonicalUrl,
    fileName: task.fileName || task.args?.fileName || null, targetDir: task.args?.targetDir || null,
    url: task.args?.url || task.canonicalUrl || '', hasTranscript: Boolean(task.cacheDir),
    revisionId: task.revisionId, retryOf: task.retryOf, regenOf: task.regenOf,
    generationVersion: task.generationVersion, result: task.result, artifacts: task.artifacts,
    error: task.error, stageCount: task.stages?.length || 0, logCount: task.logs?.length || 0,
  }
}

function taskTranscript(task) {
  if (!task.cacheDir) return null
  return readJson(join(task.cacheDir, 'transcript-v1.json'))
}

/**
 * Register the same-origin settings/health/proofreading API. The web server's
 * default route authentication is kept, and state-changing calls additionally
 * need a custom header that a cross-site HTML form cannot send.
 */
export function registerAdminApi(ctx, deps) {
  const web = ctx.get('webServer')
  if (!web?.register) return false
  ctx.effect(() => web.register({
    kind: 'prefix',
    path: API_PREFIX,
    handler: async (req, res) => {
      try {
        const url = new URL(req.url || '/', 'http://localhost')
        const suffix = url.pathname.startsWith(API_PREFIX) ? url.pathname.slice(API_PREFIX.length) : ''
        const method = String(req.method || 'GET').toUpperCase()
        if (method !== 'GET' && method !== 'HEAD' && req.headers['x-dsh-notes'] !== '1') {
          return sendJson(res, 403, { ok: false, error: '缺少同源操作头' })
        }
        if (method === 'GET' && suffix === '/overview') {
          const config = deps.getConfig()
          return sendJson(res, 200, {
            ok: true,
            version: '1.5.1',
            config: deps.publicConfig(config),
            dataDir: config.dataDir,
            defaultWorkspace: deps.getDefaultWorkspace(),
            outputRoot: deps.getOutputRoot(),
            tasks: deps.store.list(40).map(compactTask),
          })
        }
        if (method === 'GET' && suffix === '/health') {
          const result = await deps.getHealth()
          return sendJson(res, 200, { ok: true, health: result })
        }
        if (method === 'POST' && suffix === '/config') {
          const body = await readBody(req)
          const clean = deps.applyConfigPatch(body?.patch)
          deps.onConfigChanged?.(clean)
          return sendJson(res, 200, { ok: true, changed: clean, config: deps.publicConfig(deps.getConfig()) })
        }
        if (method === 'POST' && suffix === '/health/test-write') {
          const result = await deps.testWrite()
          return sendJson(res, 200, { ok: true, result })
        }
        const match = suffix.match(/^\/tasks\/([^/]+)(?:\/(transcript|revisions|retry|regenerate|cancel))?$/)
        if (!match) return sendJson(res, 404, { ok: false, error: '未找到该接口' })
        const taskId = decodeURIComponent(match[1])
        const action = match[2] || ''
        const task = deps.store.get(taskId)
        if (!task) return sendJson(res, 404, { ok: false, error: `未找到任务：${taskId}` })
        if (method === 'GET' && action === 'transcript') {
          const transcript = taskTranscript(task)
          if (!transcript) return sendJson(res, 409, { ok: false, error: '这个任务尚未取得可校对的原始文稿。' })
          const summary = revisionSummary(task.cacheDir, transcript, url.searchParams.get('revision') || null)
          return sendJson(res, 200, {
            ok: true,
            task: compactTask(task),
            transcript: {
              source: transcript.source, originalSource: transcript.originalSource || transcript.source,
              language: transcript.language || null, languageLabel: transcript.languageLabel || '',
              model: transcript.model || null, fetchedAt: transcript.fetchedAt || null,
              originalSegments: transcript.segments, ...summary,
            },
          })
        }
        if (method === 'POST' && action === 'revisions') {
          const transcript = taskTranscript(task)
          if (!transcript) return sendJson(res, 409, { ok: false, error: '这个任务还没有可校对的原始文稿。' })
          const body = await readBody(req)
          try {
            const revision = deps.saveRevision({ cacheDir: task.cacheDir, transcript, edits: body?.edits, note: body?.note || '', baseRevisionId: body?.baseRevisionId })
            return sendJson(res, 200, { ok: true, revision: { id: revision.id, number: revision.number, createdAt: revision.createdAt, editCount: revision.edits.length }, revisions: listRevisions(task.cacheDir).map((r) => ({ id: r.id, number: r.number, createdAt: r.createdAt, editCount: r.edits.length, note: r.note || '' })) })
          } catch (error) {
            return sendJson(res, 400, { ok: false, error: error?.message || String(error) })
          }
        }
        if (method === 'POST' && action === 'retry') {
          try {
            const submitted = deps.retry(taskId)
            if (submitted.duplicate) return sendJson(res, 200, { ok: true, accepted: false, task: compactTask(submitted.record) })
            return sendJson(res, 200, { ok: true, accepted: true, task: compactTask(submitted.record) })
          } catch (error) { return sendJson(res, 409, { ok: false, error: error?.message || String(error) }) }
        }
        if (method === 'POST' && action === 'regenerate') {
          const body = await readBody(req)
          try {
            const revisionId = body && Object.prototype.hasOwnProperty.call(body, 'revisionId') ? body.revisionId : undefined
            const submitted = deps.regenerate(taskId, revisionId)
            if (submitted.duplicate) return sendJson(res, 200, { ok: true, accepted: false, task: compactTask(submitted.record) })
            return sendJson(res, 200, { ok: true, accepted: true, task: compactTask(submitted.record) })
          } catch (error) { return sendJson(res, 409, { ok: false, error: error?.message || String(error) }) }
        }
        if (method === 'POST' && action === 'cancel') {
          const result = deps.cancel(taskId)
          return sendJson(res, 200, { ok: true, ...result })
        }
        return sendJson(res, 405, { ok: false, error: '不支持该请求方法' })
      } catch (error) {
        if (!res.headersSent) sendJson(res, 400, { ok: false, error: error?.message || String(error) })
        else try { res.end() } catch {}
      }
    },
  }), 'dsh-notes: admin API')
  return true
}
