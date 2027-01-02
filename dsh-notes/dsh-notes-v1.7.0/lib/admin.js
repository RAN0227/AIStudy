import { createReadStream, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { latestRevision, listRevisions, revisionSummary, saveRevision } from './revisions.js'
import { readJson } from './util.js'
import { resolveBatchDestination } from './destination.js'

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

function resultResponse(res, result) {
  const allOk = result.results.every((r) => r.ok)
  const anyOk = result.results.some((r) => r.ok)
  if (allOk) return sendJson(res, 200, { ok: true, allOk: true, results: result.results })
  if (anyOk) return sendJson(res, 207, { ok: true, partial: true, allOk: false, results: result.results, error: '部分操作未完成，详见逐项结果。' })
  const conflict = result.results.some((r) => r.code === 'active_task')
  return sendJson(res, conflict ? 409 : 400, { ok: false, allOk: false, results: result.results, error: result.results[0]?.message || '操作未完成' })
}

function safeDecode(value) {
  try { return decodeURIComponent(value) } catch { return value }
}

/**
 * Same-origin settings/health/library/proofreading/study/batch API. All
 * state-changing calls need the custom x-dsh-notes header, which a cross-site
 * HTML form cannot send.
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
        const query = Object.fromEntries(url.searchParams.entries())

        // ----- existing v1.5 endpoints (kept compatible) -----
        if (method === 'GET' && suffix === '/overview') {
          deps.library?.syncFromStore(deps.store.records)
          const config = deps.getConfig()
          return sendJson(res, 200, {
            ok: true,
            version: '1.7.0',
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

        // ----- v1.6 library / course center -----
        if (method === 'GET' && suffix === '/library/overview') {
          deps.library.syncFromStore(deps.store.records)
          const courses = deps.library.courseViews().map((course) => ({ ...course, dueCount: deps.study.dueCount(course.id) }))
          const dueCount = deps.study.dueCount(null)
          const pausedBatches = deps.batches.listBatches().filter((batch) => batch.status === 'paused' || batch.counts?.interrupted > 0)
          const unfinishedTasks = deps.store.records
            .filter((task) => ['failed', 'interrupted', 'cancelled', 'queued', 'running', 'cancelling'].includes(task.status))
            .sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)))
            .slice(0, 20)
            .map((task) => ({ id: task.id, title: task.title || task.args?.url || '', status: task.status, error: task.error || task.result?.summary || task.detail || '', updatedAt: task.updatedAt || task.createdAt, createdAt: task.createdAt, page: task.page, provider: task.provider || '' }))
          const assets = Object.values(deps.library.state.assets)
          return sendJson(res, 200, {
            ok: true,
            courses, recent: deps.library.recentAssets(8), dueCount, unfinishedTasks, pausedBatches,
            stats: { courses: courses.length, assets: assets.length, generations: Object.values(deps.library.state.generations).filter((gen) => !gen.deletedAt && gen.status === 'completed').length, dueCount },
            defaultWorkspace: deps.getDefaultWorkspace(), outputRoot: deps.getOutputRoot(),
          })
        }
        const libraryCourse = suffix.match(/^\/library\/courses\/([^/]+)$/)
        if (method === 'GET' && libraryCourse) {
          deps.library.syncFromStore(deps.store.records)
          const id = safeDecode(libraryCourse[1])
          const detail = deps.library.courseDetail(id)
          if (!detail) return sendJson(res, 404, { ok: false, error: '未找到该课程。' })
          const dueByAsset = deps.study.dueCountsByAsset(id)
          return sendJson(res, 200, {
            ok: true,
            course: {
              ...detail,
              dueCount: deps.study.dueCount(id),
              assets: (detail.assets || []).map((asset) => ({ ...asset, dueCount: dueByAsset[asset.id] || 0 })),
            },
          })
        }
        const libraryAsset = suffix.match(/^\/library\/assets\/([^/]+)(?:\/(open|tags))?$/)
        if (libraryAsset) {
          const id = safeDecode(libraryAsset[1])
          const action = libraryAsset[2] || ''
          if (action === 'open' && method === 'POST') {
            const body = await readBody(req)
            const asset = deps.library.markOpened(id, body?.generationId || null)
            return sendJson(res, 200, { ok: true, asset: { id: asset.id, lastOpenedAt: asset.lastOpenedAt } })
          }
          if (action === 'tags' && method === 'POST') {
            const body = await readBody(req)
            const asset = deps.library.setTags(id, body?.tags)
            return sendJson(res, 200, { ok: true, asset: { id: asset.id, tags: asset.tags } })
          }
          if (action) return sendJson(res, 405, { ok: false, error: '不支持该请求方法' })
          if (method !== 'GET') return sendJson(res, 405, { ok: false, error: '不支持该请求方法' })
          deps.library.syncFromStore(deps.store.records)
          const detail = deps.library.assetDetail(id, query.generation || null)
          if (!detail) return sendJson(res, 404, { ok: false, error: '未找到该学习资产。' })
          return sendJson(res, 200, { ok: true, asset: { ...detail, packs: deps.study.listPacks(detail.selectedGenerationId) } })
        }
        if (method === 'GET' && suffix === '/library/search') {
          deps.library.syncFromStore(deps.store.records)
          const result = deps.library.search(query.q || '', { courseId: query.courseId || null, limit: Math.min(100, Math.max(1, Number(query.limit) || 30)) })
          return sendJson(res, 200, { ok: true, ...result })
        }
        const noteMatch = suffix.match(/^\/library\/generations\/([^/]+)\/note$/)
        if (method === 'GET' && noteMatch) {
          const id = safeDecode(noteMatch[1])
          const gen = deps.library.generation(id)
          if (!gen || gen.deletedAt) return sendJson(res, 404, { ok: false, error: '未找到该笔记版本。' })
          const noteDoc = deps.library.getNoteDoc(id)
          if (!noteDoc) return sendJson(res, 404, { ok: false, error: '该版本没有可解析的笔记正文。' })
          return sendJson(res, 200, { ok: true, noteDoc })
        }
        const pdfMatch = suffix.match(/^\/library\/generations\/([^/]+)\/pdf$/)
        if (method === 'GET' && pdfMatch) {
          const id = safeDecode(pdfMatch[1])
          const gen = deps.library.generation(id)
          const task = deps.store.get(id)
          if (!gen || gen.deletedAt || !task || task.status !== 'completed') return sendJson(res, 404, { ok: false, error: '未找到可打开的 PDF。' })
          const pdfPath = task.result?.pdfPath || task.artifacts?.pdf?.path
          if (!pdfPath || !existsSync(pdfPath) || !statSync(pdfPath).isFile()) return sendJson(res, 404, { ok: false, error: `PDF 文件不存在：${pdfPath || '（未记录）'}` })
          const info = statSync(pdfPath)
          res.writeHead(200, {
            'content-type': 'application/pdf', 'content-length': info.size, 'cache-control': 'no-store',
            'content-disposition': 'inline; filename="dsh-notes.pdf"',
          })
          const stream = createReadStream(pdfPath)
          stream.on('error', () => { try { res.destroy() } catch {} })
          stream.pipe(res)
          return
        }

        // ----- v1.6 records & versions management -----
        if (method === 'GET' && suffix === '/records') {
          const result = deps.records.list(query)
          return sendJson(res, 200, { ok: true, ...result })
        }
        if (method === 'GET' && suffix === '/records/selection') {
          return sendJson(res, 200, { ok: true, ...deps.records.selection(query) })
        }
        if (method === 'POST' && suffix === '/records/delete') {
          const body = await readBody(req)
          const result = body?.mode === 'purge' ? deps.records.purge(body?.ids, body?.cleanup) : deps.records.softDelete(body?.ids)
          return resultResponse(res, result)
        }
        if (method === 'POST' && suffix === '/records/restore') {
          const body = await readBody(req)
          return resultResponse(res, deps.records.restore(body?.ids))
        }
        if (method === 'POST' && suffix === '/records/reassign') {
          const body = await readBody(req)
          let result
          try { result = deps.records.reassign(body?.ids, { courseId: body?.courseId || null, newCourseName: body?.newCourseName || '' }) }
          catch (error) { return sendJson(res, 400, { ok: false, error: error?.message || String(error) }) }
          return resultResponse(res, result)
        }

        // ----- v1.6 batches -----
        if (method === 'POST' && suffix === '/batches/inspect') {
          const body = await readBody(req)
          try {
            const source = await deps.inspectBatchSource(String(body?.url || '').trim())
            return sendJson(res, 200, { ok: true, source })
          } catch (error) {
            return sendJson(res, 400, { ok: false, error: error?.message || String(error) })
          }
        }
        if (method === 'POST' && suffix === '/batches/destination/check') {
          const body = await readBody(req)
          try {
            const destination = resolveBatchDestination(String(body?.targetFolder || '').trim(), { dataDir: deps.getConfig().dataDir })
            return sendJson(res, 200, { ok: true, destination })
          } catch (error) {
            return sendJson(res, 400, { ok: false, error: error?.message || String(error), code: error?.code || 'destination_failed' })
          }
        }
        if (method === 'GET' && suffix === '/batches') {
          try {
            const view = String(query.view || 'active')
            const batches = deps.batches.listBatches({ view })
            const all = view === 'all' ? batches : deps.batches.listBatches({ view: 'all' })
            return sendJson(res, 200, {
              ok: true, view, batches,
              counts: { active: all.filter((b) => !b.deletedAt).length, trash: all.filter((b) => b.deletedAt).length, all: all.length },
            })
          } catch (error) {
            return sendJson(res, 400, { ok: false, error: error?.message || String(error), code: error?.code || 'bad_view' })
          }
        }
        if (method === 'POST' && suffix === '/batches') {
          const body = await readBody(req)
          try {
            const result = await deps.createBatch(body)
            return sendJson(res, 200, { ok: true, ...result })
          } catch (error) {
            return sendJson(res, 400, { ok: false, error: error?.message || String(error), code: error?.code || 'batch_create_failed' })
          }
        }
        const batchOverviewPdf = suffix.match(/^\/batches\/([^/]+)\/overview\.pdf$/)
        if (method === 'GET' && batchOverviewPdf) {
          try {
            const batch = deps.batches.getBatch(safeDecode(batchOverviewPdf[1]))
            const overviewPath = batch.overview?.status === 'ready' ? batch.overview.path : null
            if (!overviewPath || !existsSync(overviewPath) || !statSync(overviewPath).isFile()) return sendJson(res, 404, { ok: false, error: '课程总览文件尚未生成。' })
            const info = statSync(overviewPath)
            res.writeHead(200, {
              'content-type': 'application/pdf', 'content-length': info.size, 'cache-control': 'no-store',
              'content-disposition': 'inline; filename="course-overview.pdf"',
            })
            const stream = createReadStream(overviewPath)
            stream.on('error', () => { try { res.destroy() } catch {} })
            stream.pipe(res)
          } catch (error) { sendJson(res, 404, { ok: false, error: error?.message || String(error) }) }
          return
        }
        const batchMatch = suffix.match(/^\/batches\/([^/]+)(?:\/(pause|resume|overview|delete|restore))?$/)
        if (batchMatch) {
          const id = safeDecode(batchMatch[1]); const action = batchMatch[2] || ''
          if (action === 'pause' && method === 'POST') {
            try { return sendJson(res, 200, { ok: true, batch: deps.batches.pause(id) }) }
            catch (error) { return sendJson(res, 409, { ok: false, error: error?.message || String(error) }) }
          }
          if (action === 'resume' && method === 'POST') {
            try { return sendJson(res, 200, { ok: true, batch: deps.batches.resume(id) }) }
            catch (error) { return sendJson(res, 409, { ok: false, error: error?.message || String(error), code: error?.code || 'batch_resume_failed' }) }
          }
          if (action === 'delete' && method === 'POST') {
            try { return sendJson(res, 200, { ok: true, batch: deps.batches.deleteRecord(id) }) }
            catch (error) { return sendJson(res, /未找到批次/.test(String(error?.message || '')) ? 404 : 409, { ok: false, error: error?.message || String(error), code: error?.code || 'batch_delete_failed' }) }
          }
          if (action === 'restore' && method === 'POST') {
            try { return sendJson(res, 200, { ok: true, batch: deps.batches.restoreRecord(id) }) }
            catch (error) { return sendJson(res, /未找到批次/.test(String(error?.message || '')) ? 404 : 409, { ok: false, error: error?.message || String(error), code: error?.code || 'batch_restore_failed' }) }
          }
          if (action === 'overview' && method === 'POST') {
            try {
              const overview = await deps.batches.regenerateOverview(id)
              return sendJson(res, 200, { ok: true, overview, batch: deps.batches.getBatch(id) })
            } catch (error) { return sendJson(res, 409, { ok: false, error: error?.message || String(error) }) }
          }
          if (!action && method === 'GET') {
            try { return sendJson(res, 200, { ok: true, batch: deps.batches.getBatch(id) }) }
            catch (error) { return sendJson(res, 404, { ok: false, error: error?.message || String(error) }) }
          }
          return sendJson(res, 405, { ok: false, error: '不支持该请求方法' })
        }
        const batchItemMatch = suffix.match(/^\/batches\/([^/]+)\/items\/([^/]+)\/skip$/)
        if (method === 'POST' && batchItemMatch) {
          try {
            const batch = deps.batches.skipItem(safeDecode(batchItemMatch[1]), safeDecode(batchItemMatch[2]))
            return sendJson(res, 200, { ok: true, batch })
          } catch (error) { return sendJson(res, 409, { ok: false, error: error?.message || String(error) }) }
        }

        // ----- v1.6 study packs / review -----
        if (method === 'POST' && suffix === '/study/packs/generate') {
          const body = await readBody(req)
          try {
            const result = await deps.generateStudyPack(String(body?.generationId || ''))
            return sendJson(res, 200, { ok: true, ...result })
          } catch (error) {
            return sendJson(res, 409, { ok: false, error: error?.message || String(error), code: error?.code || null })
          }
        }
        if (method === 'GET' && suffix === '/study/due') {
          const courseId = query.courseId || null
          const items = deps.study.dueItems({ courseId, limit: Math.min(200, Math.max(1, Number(query.limit) || 100)) })
          return sendJson(res, 200, { ok: true, items, dueCount: deps.study.dueCount(courseId) })
        }
        if (method === 'POST' && suffix === '/study/review') {
          const body = await readBody(req)
          try {
            const result = deps.study.review(String(body?.itemId || ''), String(body?.rating || ''))
            return sendJson(res, 200, { ok: true, ...result })
          } catch (error) { return sendJson(res, 400, { ok: false, error: error?.message || String(error) }) }
        }
        if (method === 'POST' && suffix === '/study/quiz/attempt') {
          const body = await readBody(req)
          try {
            const result = deps.study.attemptQuiz(String(body?.quizId || ''), body?.answerIndex)
            return sendJson(res, 200, { ok: true, ...result })
          } catch (error) { return sendJson(res, 400, { ok: false, error: error?.message || String(error) }) }
        }
        const packMatch = suffix.match(/^\/study\/packs\/([^/]+)$/)
        if (method === 'GET' && packMatch) {
          const pack = deps.study.pack(safeDecode(packMatch[1]))
          if (!pack) return sendJson(res, 404, { ok: false, error: '未找到该学习包。' })
          return sendJson(res, 200, { ok: true, pack })
        }
        if (method === 'GET' && suffix === '/study/export') {
          try {
            const out = deps.study.exportPack(String(query.packId || ''), String(query.format || 'md'))
            res.writeHead(200, {
              'content-type': out.mime, 'cache-control': 'no-store',
              'content-disposition': `attachment; filename="${out.filename.replace(/["\\]/g, '_')}"`,
            })
            res.end(out.content)
          } catch (error) { sendJson(res, 404, { ok: false, error: error?.message || String(error) }) }
          return
        }

        // ----- existing task actions (proofread / regenerate / retry / cancel) -----
        const match = suffix.match(/^\/tasks\/([^/]+)(?:\/(transcript|revisions|retry|regenerate|cancel))?$/)
        if (!match) return sendJson(res, 404, { ok: false, error: '未找到该接口' })
        const taskId = safeDecode(match[1])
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
