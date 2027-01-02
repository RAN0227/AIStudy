import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, parse } from 'node:path'
import { TaskStore } from '../lib/tasks.js'
import { Library, courseIdForFolder } from '../lib/library.js'
import { StudyStore } from '../lib/study.js'
import { RecordManager } from '../lib/records.js'
import { BatchManager } from '../lib/batches.js'
import { resolveBatchDestination, verifyBatchDestination } from '../lib/destination.js'
import { registerAdminApi, API_PREFIX } from '../lib/admin.js'
import { loadConfig, publicConfig } from '../lib/config.js'
import { saveRevision } from '../lib/revisions.js'

const URL_A = 'https://www.bilibili.com/video/BV1a34y1d7WN'

function fakePdf(path) {
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, '%PDF-1.4\n' + 'x'.repeat(1400))
}

function completedTask(store, {
  courseDir, courseName = '测试课程', videoKey = 'bvid:BV1a34y1d7WN:p1', bvid = 'BV1a34y1d7WN',
  page = 1, version = 1, title = '测试视频', pdfName = 'note.pdf', status = 'completed',
}) {
  mkdirSync(courseDir, { recursive: true })
  const pdfPath = join(courseDir, pdfName)
  fakePdf(pdfPath)
  const task = store.create({
    origin: 'command', sessionId: 's1', cwd: join(courseDir, '..'), outputRoot: join(courseDir, '..'),
    args: { url: URL_A, targetDir: courseDir, courseType: courseName },
    config: { timeZone: 'Asia/Shanghai' }, videoKey,
  })
  store.update(task.id, { title, bvid, page, provider: 'bilibili', canonicalUrl: URL_A, videoKey })
  if (status === 'completed') {
    store.finish(task.id, {
      status: 'completed', phaseId: 'completed', phase: '校验完成',
      result: { status: 'completed', courseType: courseName, folderPath: courseDir, pdfPath, summary: '摘要', questions: [] },
    })
    store.update(task.id, {
      artifacts: { pdf: { path: pdfPath, bytes: readFileSync(pdfPath).length, sha256: 'x' } },
      generationVersion: version,
    })
  } else {
    store.update(task.id, { status })
  }
  return { task: store.get(task.id), pdfPath }
}

function addDueItem(study, { id, generationId, dueAt, kind = 'card', contentId = 'c1', suspended = false, packId = 'pack-1' }) {
  if (!study.state.packs[packId]) {
    study.state.packs[packId] = {
      id: packId, generationId, cards: [{ id: contentId, front: 'Q', back: 'A', evidence: [] }], quizzes: [],
      createdAt: new Date().toISOString(), model: 'test', sourceRevisionId: null,
    }
  }
  study.state.items[id] = {
    id, packId, generationId, kind, contentId, dueAt, intervalDays: 0, ease: 2.5, lapses: 0,
    reviewCount: 0, lastReviewedAt: null, suspended, createdAt: new Date().toISOString(),
  }
}

test('batch destinations require validated real folders and fail closed when unavailable', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-destination-'))
  try {
    const dataDir = join(root, 'data')
    mkdirSync(dataDir, { recursive: true })
    const folder = join(root, '外部 目录')
    mkdirSync(folder, { recursive: true })
    const result = resolveBatchDestination(folder, { dataDir })
    assert.equal(result.realPath, realpathSync.native(folder))
    assert.equal(result.root, realpathSync.native(root))
    assert.equal(result.selectedPath, realpathSync.native(folder))
    assert.equal(readdirSync(folder).filter((name) => name.startsWith('.dsh-notes-write-test-')).length, 0)
    assert.throws(() => resolveBatchDestination(join(root, '不存在'), { dataDir }), (error) => error.code === 'destination_not_found')
    const file = join(root, 'file.txt')
    writeFileSync(file, 'x', 'utf8')
    assert.throws(() => resolveBatchDestination(file, { dataDir }), (error) => error.code === 'destination_not_directory')
    assert.throws(() => resolveBatchDestination(parse(root).root, { dataDir }), (error) => error.code === 'destination_protected')
    mkdirSync(join(dataDir, 'cache-assets'), { recursive: true })
    assert.throws(() => resolveBatchDestination(join(dataDir, 'cache-assets'), { dataDir }), (error) => error.code === 'destination_protected')
    assert.throws(() => resolveBatchDestination(folder, { dataDir, probe: () => ({ ok: false, error: { code: 'EACCES' } }) }), (error) => error.code === 'destination_not_writable')
    assert.throws(() => verifyBatchDestination({ realPath: join(root, 'gone') }, { dataDir }), (error) => error.code === 'destination_changed')
    verifyBatchDestination(result, { dataDir })
    rmSync(folder, { recursive: true, force: true })
    assert.throws(() => verifyBatchDestination(result, { dataDir }), (error) => error.code === 'destination_changed')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('dueCountsByAsset groups visible due items by asset without writing study state', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-due-assets-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const courseDir = join(root, '高等数学')
    const made = completedTask(store, { courseDir })
    const library = new Library({ dataDir, store })
    library.syncFromStore(store.records)
    const study = new StudyStore({ dataDir, library, store, now: () => new Date('2026-12-29T12:00:00Z') })
    const gen = library.generation(made.task.id)
    const future = new Date('2026-12-30T12:00:00Z').toISOString()
    const past = new Date('2026-12-28T12:00:00Z').toISOString()
    addDueItem(study, { id: 'due-1', generationId: made.task.id, dueAt: past })
    addDueItem(study, { id: 'due-2', generationId: made.task.id, dueAt: past, suspended: true })
    addDueItem(study, { id: 'future-1', generationId: made.task.id, dueAt: future })
    const before = JSON.stringify(study.state)
    const counts = study.dueCountsByAsset(gen.originalCourseId)
    assert.equal(counts[gen.assetId], 1)
    const direct = study.dueItems({ courseId: gen.originalCourseId, limit: 10000 }).filter((item) => item.generationId === made.task.id).length
    assert.equal(counts[gen.assetId], direct)
    assert.equal(JSON.stringify(study.state), before)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('records selection is read-only, uses the same filters as lists, and exposes only lightweight flags', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-selection-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const courseDir = join(root, '线性代数')
    const one = completedTask(store, { courseDir, courseName: '线性代数', videoKey: 'bvid:BVa:p1', bvid: 'BVa', pdfName: 'one.pdf' })
    completedTask(store, { courseDir, courseName: '线性代数', videoKey: 'bvid:BVb:p1', bvid: 'BVb', pdfName: 'two.pdf' })
    const library = new Library({ dataDir, store })
    library.syncFromStore(store.records)
    const study = new StudyStore({ dataDir, library, store })
    const records = new RecordManager({ store, library, study })
    records.softDelete([one.task.id])
    records.sync()
    const before = JSON.stringify(store.records) + JSON.stringify(study.state) + JSON.stringify(library.state)
    const all = records.selection({})
    assert.equal(all.total, 1)
    assert.equal(all.items[0].deleted, false)
    assert.equal(all.items[0].canDelete, true)
    assert.equal(all.items[0].canRestore, false)
    assert.equal('title' in all.items[0], false)
    const trash = records.selection({ status: 'trash' })
    assert.equal(trash.total, 1)
    assert.equal(trash.items[0].id, one.task.id)
    assert.equal(trash.items[0].deleted, true)
    assert.equal(trash.items[0].active, false)
    assert.equal(trash.items[0].canRestore, true)
    assert.equal(records.selection({ status: 'failed' }).total, 0)
    assert.equal(JSON.stringify(store.records) + JSON.stringify(study.state) + JSON.stringify(library.state), before)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

function seedBatch(manager, id, root, { status = 'completed', overviewStatus = 'ready', itemStatus = 'completed', deletedAt = null } = {}) {
  const at = '2026-12-29T06:00:00.000Z'
  manager.state.batches[id] = {
    id, createdAt: at, updatedAt: at, url: URL_A, provider: 'bilibili', title: '测试批次',
    courseId: 'course-x', targetDir: join(root, '课程'), courseName: '测试课程',
    workspace: root, outputRoot: root, config: null, status, paused: status === 'paused', resumeReason: null,
    completedAt: status === 'completed' ? at : null,
    overview: { status: overviewStatus, path: null, markdownPath: null, error: null, generatedAt: null, version: overviewStatus === 'ready' ? 1 : 0 },
    items: [{
      id: `${id}-item-001`, index: 1, page: 1, title: '第1讲', duration: 60, url: URL_A, videoKey: 'bvid:BVtest:p1',
      status: itemStatus, taskId: null, skipRequested: false, recordDeleted: false, summary: '', pdfPath: '',
      revisionId: null, error: null, skipReason: null, reused: false, reusedTaskId: null, createdAt: at, updatedAt: at, completedAt: at,
    }],
    destination: null, deletedAt,
  }
  manager._save()
}

test('batch destinations are frozen, re-checked before work, and pause instead of falling back', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-batch-dest-'))
  try {
    const dataDir = join(root, 'data')
    mkdirSync(dataDir, { recursive: true })
    const external = join(root, '外部 目录')
    mkdirSync(external, { recursive: true })
    const store = new TaskStore({ dataDir })
    const library = new Library({ dataDir, store })
    const submitted = []
    const scheduler = {
      submit(input) {
        const task = store.create({ ...input })
        submitted.push(task.id)
        return { record: store.get(task.id), duplicate: false }
      },
      retry() { throw new Error('not used') },
      cancel() { return { ok: true } },
    }
    const manager = new BatchManager({ dataDir, store, scheduler, library, renderHtml: async (html, targetPath) => { writeFileSync(targetPath, '%PDF-1.4\n' + 'y'.repeat(1400)) } })
    const destination = resolveBatchDestination(external, { dataDir })
    const items = [
      { page: 1, title: 'A', duration: 30, url: URL_A + '?p=1', videoKey: 'bvid:BVdest:p1' },
      { page: 2, title: 'B', duration: 30, url: URL_A + '?p=2', videoKey: 'bvid:BVdest:p2' },
    ]
    const batch = manager.createBatch({
      url: URL_A, items, targetDir: destination.realPath, courseName: '外部课程', workspace: root,
      outputRoot: destination.root, destination, config: { timeZone: 'Asia/Shanghai', dataDir },
    })
    const firstTask = store.get(submitted[0])
    assert.equal(firstTask.args.targetDir, destination.realPath)
    assert.equal(firstTask.outputRoot, destination.root)
    assert.equal(batch.targetDir, destination.realPath)
    assert.equal(batch.destination.realPath, destination.realPath)
    manager.pause(batch.id)
    store.finish(firstTask.id, { status: 'completed', phaseId: 'completed', phase: '校验完成', result: { status: 'completed', courseType: '外部课程', folderPath: destination.realPath, pdfPath: join(destination.realPath, 'a.pdf'), summary: 'A', questions: [] } })
    fakePdf(join(destination.realPath, 'a.pdf'))
    store.update(firstTask.id, { artifacts: { pdf: { path: join(destination.realPath, 'a.pdf'), bytes: 1, sha256: 'x' } }, generationVersion: 1 })
    manager.onTaskTerminal(store.get(firstTask.id))
    assert.equal(submitted.length, 1)
    manager.resume(batch.id)
    assert.equal(submitted.length, 2)
    assert.equal(manager.getBatch(batch.id).status, 'running')

    const pauseDir = join(root, '暂停 目录')
    mkdirSync(pauseDir, { recursive: true })
    const pauseDest = resolveBatchDestination(pauseDir, { dataDir })
    const second = manager.createBatch({ url: URL_A + '?p=1', items: [items[0]], targetDir: pauseDest.realPath, courseName: '暂停课程', workspace: root, outputRoot: pauseDest.root, destination: pauseDest, config: { timeZone: 'Asia/Shanghai', dataDir } })
    manager.pause(second.id)
    rmSync(pauseDir, { recursive: true, force: true })
    assert.throws(() => manager.resume(second.id), (error) => error.code === 'destination_changed')
    const after = manager.getBatch(second.id)
    assert.equal(after.status, 'paused')
    assert.equal(after.paused, true)
    assert.ok(after.destinationError)
    assert.equal(after.items[0].status, 'queued')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('batch records soft-delete and restore without touching artifacts, children, or IDs; guards reject active and pending batches', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-batch-delete-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const library = new Library({ dataDir, store })
    const scheduler = { submit() { const task = store.create({ origin: 'batch', cwd: root, outputRoot: root, args: { url: URL_A, targetDir: join(root, 'c') }, config: {} }); return { record: task, duplicate: false } }, retry() { throw new Error('not used') }, cancel() { return { ok: true } } }
    const manager = new BatchManager({ dataDir, store, scheduler, library, now: () => new Date('2026-12-29T10:00:00Z'), renderHtml: async (html, targetPath) => { writeFileSync(targetPath, '%PDF-1.4\n' + 'z'.repeat(1400)) } })
    const id = 'batch-20261229-001'
    seedBatch(manager, id, root)
    const pdf = join(root, 'keep.pdf')
    fakePdf(pdf)
    const itemsBefore = JSON.stringify(manager.state.batches[id].items)
    const deleted = manager.deleteRecord(id)
    assert.ok(deleted.deletedAt)
    assert.equal(deleted.status, 'completed')
    assert.equal(existsSync(pdf), true)
    assert.equal(JSON.stringify(manager.state.batches[id].items), itemsBefore)
    assert.equal(manager.listBatches().length, 0)
    assert.equal(manager.listBatches({ view: 'trash' }).length, 1)
    assert.equal(manager.listBatches({ view: 'trash' })[0].id, id)
    const again = manager.deleteRecord(id)
    assert.equal(again.deletedAt, deleted.deletedAt)
    assert.equal(manager._newBatchId(), 'batch-20261229-002', 'deleted batch IDs are never reused')
    const restored = manager.restoreRecord(id)
    assert.equal(restored.deletedAt, null)
    assert.equal(manager.listBatches().length, 1)
    assert.equal(JSON.stringify(manager.state.batches[id].items), itemsBefore)

    seedBatch(manager, 'batch-active', root, { status: 'running' })
    assert.throws(() => manager.deleteRecord('batch-active'), (error) => error.code === 'batch_active')
    seedBatch(manager, 'batch-paused', root, { status: 'paused', itemStatus: 'interrupted' })
    assert.throws(() => manager.deleteRecord('batch-paused'), (error) => error.code === 'batch_active')
    seedBatch(manager, 'batch-pending', root, { status: 'completed', overviewStatus: 'pending' })
    assert.throws(() => manager.deleteRecord('batch-pending'), (error) => error.code === 'overview_pending')
    assert.equal(manager.getBatch('batch-pending').deletedAt, null)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('v1.7 admin routes expose dueCount, selection, batch views and guarded delete/restore', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-admin17-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const courseDir = join(root, '高等数学')
    const made = completedTask(store, { courseDir, courseName: '高等数学' })
    const library = new Library({ dataDir, store })
    library.syncFromStore(store.records)
    const study = new StudyStore({ dataDir, library, store, now: () => new Date('2026-12-29T12:00:00Z') })
    const gen = library.generation(made.task.id)
    addDueItem(study, { id: 'admin-due', generationId: made.task.id, dueAt: '2026-12-28T12:00:00Z' })
    const records = new RecordManager({ store, library, study })
    const scheduler = { submit() { throw new Error('not used') }, retry() { throw new Error('not used') }, cancel() { return { ok: true } } }
    const batches = new BatchManager({ dataDir, store, scheduler, library, renderHtml: async () => {} })
    seedBatch(batches, 'batch-admin-terminal', root)
    let route
    const webServer = { register(value) { route = value; return () => {} } }
    const ctx = { get: (name) => name === 'webServer' ? webServer : undefined, effect(fn) { fn() } }
    const config = loadConfig({ dataDir })
    registerAdminApi(ctx, {
      getConfig: () => config, publicConfig, getDefaultWorkspace: () => root, getOutputRoot: () => root,
      getHealth: async () => ({ ok: true, items: [] }), applyConfigPatch: (patch) => patch, testWrite: async () => 'ok',
      store, scheduler, saveRevision, retry: () => { throw new Error('not used') }, regenerate: () => { throw new Error('not used') },
      library, study, records, batches, inspectBatchSource: async () => ({ items: [] }), createBatch: async () => ({}),
      generateStudyPack: async () => { throw new Error('not used') },
    })
    const call = async (method, path, payload, header = false) => {
      const req = Readable.from(payload === undefined ? [] : [Buffer.from(JSON.stringify(payload))])
      req.method = method; req.url = path; req.headers = header ? { 'x-dsh-notes': '1' } : {}
      let status, body = ''
      const res = { writeHead(value) { status = value }, end(value) { body = String(value || '') }, headersSent: false }
      await route.handler(req, res)
      return { status, body: body ? JSON.parse(body) : null }
    }
    const course = await call('GET', `${API_PREFIX}/library/courses/${encodeURIComponent(gen.originalCourseId)}`)
    assert.equal(course.status, 200)
    assert.equal(course.body.course.assets[0].dueCount, 1)
    const selection = await call('GET', `${API_PREFIX}/records/selection?status=completed`)
    assert.equal(selection.status, 200)
    assert.equal(selection.body.total, 1)
    assert.equal(selection.body.items[0].active, false)
    const out = join(root, '可选 目录')
    mkdirSync(out, { recursive: true })
    const denied = await call('POST', `${API_PREFIX}/batches/destination/check`, { targetFolder: out })
    assert.equal(denied.status, 403)
    const check = await call('POST', `${API_PREFIX}/batches/destination/check`, { targetFolder: out }, true)
    assert.equal(check.status, 200)
    assert.equal(check.body.destination.root, realpathSync.native(root))
    const badCheck = await call('POST', `${API_PREFIX}/batches/destination/check`, { targetFolder: join(root, 'missing') }, true)
    assert.equal(badCheck.status, 400)
    assert.equal(badCheck.body.code, 'destination_not_found')
    const activeList = await call('GET', `${API_PREFIX}/batches`)
    assert.equal(activeList.body.batches.length, 1)
    assert.equal(activeList.body.counts.active, 1)
    assert.equal(activeList.body.counts.trash, 0)
    const deleteDenied = await call('POST', `${API_PREFIX}/batches/batch-admin-terminal/delete`, {})
    assert.equal(deleteDenied.status, 403)
    const remove = await call('POST', `${API_PREFIX}/batches/batch-admin-terminal/delete`, {}, true)
    assert.equal(remove.status, 200)
    assert.ok(remove.body.batch.deletedAt)
    assert.equal((await call('GET', `${API_PREFIX}/batches`)).body.batches.length, 0)
    assert.equal((await call('GET', `${API_PREFIX}/batches?view=trash`)).body.batches.length, 1)
    const back = await call('POST', `${API_PREFIX}/batches/batch-admin-terminal/restore`, {}, true)
    assert.equal(back.status, 200)
    assert.equal(back.body.batch.deletedAt, null)
  } finally { rmSync(root, { recursive: true, force: true }) }
})
