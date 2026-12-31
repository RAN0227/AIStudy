import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { TaskStore } from '../lib/tasks.js'
import { Library, courseIdForFolder, parseNoteMarkdown } from '../lib/library.js'
import { StudyStore, nextSchedule, validateEvidence, loadEvidenceContext } from '../lib/study.js'
import { RecordManager } from '../lib/records.js'
import { BatchManager, resolvePageSelection, parsePageTokens } from '../lib/batches.js'
import { sha256File } from '../lib/util.js'
import { registerAdminApi, API_PREFIX } from '../lib/admin.js'
import { loadConfig, publicConfig } from '../lib/config.js'
import { saveRevision } from '../lib/revisions.js'

const URL_A = 'https://www.bilibili.com/video/BV1a34y1d7WN'

function fakePdf(path) {
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, '%PDF-1.4\n' + 'x'.repeat(1400))
}

function writeNote(cacheDir, text, date = '2026-12-29') {
  mkdirSync(cacheDir, { recursive: true })
  const markdownPath = join(cacheDir, `notes-${date}.md`)
  const content = `# 视频学习笔记\n\n- 视频标题：测试视频\n- 来源链接：${URL_A}\n- 视频来源：哔哩哔哩\n- UP 主：老师\n- 课程类型：高等数学\n- 整理日期：${date}\n\n## 一、核心结论\n\n${text}\n\n## 二、知识框架\n\n- ${text}\n\n## 三、详细知识点\n\n### 导数与积分\n\n- ${text}\n\n## 四、重点总结\n\n${text}\n\n## 五、疑问与待确认\n\n- 暂无\n`
  writeFileSync(markdownPath, content, 'utf8')
  return markdownPath
}

function completedTask(store, {
  title = '测试视频', videoKey = 'bvid:BV1a34y1d7WN:p1', bvid = 'BV1a34y1d7WN', page = 1,
  courseDir, courseName = '高等数学', pdfName = 'note.pdf', cacheDir, markdownPath, version = 1,
  text = '导数与积分的核心结论', summary = '摘要', provider = 'bilibili', url = URL_A,
}) {
  mkdirSync(courseDir, { recursive: true })
  const pdfPath = join(courseDir, pdfName)
  fakePdf(pdfPath)
  const task = store.create({ origin: 'command', sessionId: 's1', cwd: join(courseDir, '..'), outputRoot: join(courseDir, '..'), args: { url, targetDir: courseDir, courseType: courseName }, config: { timeZone: 'Asia/Shanghai' }, videoKey })
  store.update(task.id, { title, bvid, page, provider, canonicalUrl: url, cacheDir, videoKey })
  const htmlPath = join(cacheDir, `notes-${dateStamp()}-${task.id}.html`)
  if (!existsSync(cacheDir)) mkdirSync(cacheDir, { recursive: true })
  writeFileSync(htmlPath, '<html>note</html>', 'utf8')
  const sourcesPath = join(cacheDir, `sources-${task.id}.json`)
  writeFileSync(sourcesPath, JSON.stringify({ visualFindings: [] }), 'utf8')
  store.finish(task.id, {
    status: 'completed', phaseId: 'completed', phase: '校验完成',
    result: { status: 'completed', courseType: courseName, folderPath: courseDir, pdfPath, summary, questions: [] },
  })
  store.update(task.id, {
    artifacts: { pdf: { path: pdfPath, bytes: readFileSync(pdfPath).length, sha256: sha256File(pdfPath) }, markdown: { path: markdownPath }, html: { path: htmlPath }, sources: { path: sourcesPath }, transcriptRevisionId: null },
    generationVersion: version,
  })
  return { task: store.get(task.id), pdfPath, markdownPath, cacheDir }
}

function dateStamp() { return '2026-12-29' }

test('library backfills courses/assets/versions, parses NoteDoc, searches, tags, reassigns and hides deleted versions', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-library-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const courseA = join(root, '高等数学')
    const courseB = join(root, 'C++编程')
    const cacheA = join(dataDir, 'cache', 'BV1a34y1d7WN', 'p1')
    const cacheB = join(dataDir, 'cache', 'BV1et411b73Z', 'p2')
    const mdA = writeNote(cacheA, '导数与极限的唯一内容甲')
    const mdB = writeNote(cacheB, '积分与指针的唯一内容乙')
    const first = completedTask(store, { title: '高数第一讲', courseDir: courseA, cacheDir: cacheA, markdownPath: mdA, version: 1 })
    const second = completedTask(store, { title: '高数第一讲', courseDir: courseA, cacheDir: cacheA, markdownPath: mdA, pdfName: 'note_2.pdf', version: 2 })
    const third = completedTask(store, { title: 'C++ 第二讲', videoKey: 'bvid:BV1et411b73Z:p2', bvid: 'BV1et411b73Z', page: 2, courseDir: courseB, courseName: 'C++编程', cacheDir: cacheB, markdownPath: mdB })
    const library = new Library({ dataDir, store })
    assert.equal(library.courseViews().length, 2)
    const high = library.courseViews().find((c) => c.name === '高等数学')
    assert.equal(high.videoCount, 1)
    assert.equal(high.versionCount, 2)
    const detail = library.courseDetail(high.id)
    assert.equal(detail.assets.length, 1)
    assert.equal(detail.assets[0].generations[0].version, 2)
    assert.equal(detail.assets[0].generations[1].version, 1)
    const doc = library.getNoteDoc(first.task.id)
    assert.ok(doc.blocks.some((b) => b.text.includes('导数与极限')))
    assert.ok(doc.knowledgePoints.length >= 1)
    assert.equal(library.search('唯一内容甲').total, 2)
    assert.equal(library.search('唯一内容乙').results[0].courseName, 'C++编程')
    const assetId = library.generation(first.task.id).assetId
    library.setTags(assetId, ['高数', '期末'])
    assert.equal(library.search('期末').total, 2)
    assert.equal(library.assetDetail(assetId).tags.length, 2)
    library.markOpened(assetId)
    assert.equal(library.recentAssets()[0].id, assetId)
    const virtual = library.ensureCourseByName('期末冲刺')
    library.setOverrideCourse(first.task.id, virtual.id)
    assert.equal(library.courseDetail(high.id).versionCount, 1)
    assert.equal(library.courseDetail(virtual.id).versionCount, 1)
    assert.equal(first.task.result.courseType, '高等数学')
    library.setOverrideCourse(first.task.id, null)
    library.softDelete(first.task.id)
    assert.equal(library.search('唯一内容甲').total, 1, '版本 2 still contains the note body')
    library.softDelete(second.task.id)
    assert.equal(library.search('唯一内容甲').total, 0)
    library.restore(first.task.id)
    assert.equal(library.search('唯一内容甲').total, 1)
    assert.equal(courseIdForFolder(courseA), courseIdForFolder(courseA + '/'))
    const parsed = parseNoteMarkdown(mdA === '' ? '' : readFileSync(mdA, 'utf8'))
    assert.ok(parsed.sections.some((s) => s.includes('详细知识点')))
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('study pack generation validates evidence, rejects unsupported items, schedules reviews and exports', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-study-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const course = join(root, '课程')
    const cacheDir = join(dataDir, 'cache', 'BV1a34y1d7WN', 'p1')
    mkdirSync(cacheDir, { recursive: true })
    writeFileSync(join(cacheDir, 'transcript-v1.json'), JSON.stringify({
      version: 1, source: 'asr', language: 'zh', model: 'small', fetchedAt: '2026-12-29T00:00:00Z',
      segments: [
        { start: 0, end: 6, text: '引用一旦绑定对象就不能重新绑定，指针可以改变指向。' },
        { start: 6, end: 12, text: '第二段用于说明指针与引用的区别。' },
      ],
    }))
    const md = writeNote(cacheDir, '引用与指针的核心结论')
    const made = completedTask(store, { courseDir: course, cacheDir, markdownPath: md })
    const library = new Library({ dataDir, store })
    const study = new StudyStore({ dataDir, library, store })
    const quote = '引用一旦绑定对象就不能重新绑定，指针可以改变指向。'
    const card = { front: '引用可以重新绑定吗？', back: '不可以；引用初始化后不能改绑，指针可以改变指向。', evidence: [{ sourceType: 'transcript', start: 0, end: 6, quote }] }
    const quiz = { question: '关于引用与指针，哪项正确？', options: ['引用可改绑', '指针可改指向', '两者都不能改', '两者完全一样'], answerIndex: 1, explanation: '引用不能改绑，指针可以改指向。', evidence: [{ sourceType: 'transcript', start: 0, end: 6, quote }] }
    const payload = { cards: Array.from({ length: 5 }, (_, i) => ({ ...card, front: card.front + i })), quizzes: Array.from({ length: 3 }, (_, i) => ({ ...quiz, question: quiz.question + i })) }
    const ctx = { get: () => undefined, llm: { stream: () => (async function* () { yield { type: 'text-delta', text: JSON.stringify(payload) }; yield { type: 'finish', reason: { kind: 'stop' } } })() } }
    const result = await study.generatePack({ generationId: made.task.id, ctx, config: { provider: 'test', model: 'x' } })
    assert.equal(result.pack.cards.length, 5)
    assert.equal(result.pack.quizzes.length, 3)
    assert.equal(study.dueItems().length,8)
    assert.ok(result.pack.cards[0].evidence[0].verifiedAt)
    const context = loadEvidenceContext({ task: made.task })
    assert.ok(validateEvidence({ sourceType: 'transcript', start: 0, end: 6, quote }, context))
    assert.equal(validateEvidence({ sourceType: 'transcript', start: 0, end: 6, quote: '完全不存在的引文' }, context), null)
    assert.equal(validateEvidence({ sourceType: 'visual', start: 0, end: 1, quote }, context), null)
    const now = new Date('2026-12-29T00:00:00Z')
    const again = nextSchedule({ dueAt: now.toISOString(), intervalDays: 0, ease: 2.5, lapses: 0, reviewCount: 0 }, 'again', now)
    assert.equal(again.intervalDays, 0); assert.equal(again.lapses, 1)
    assert.equal(new Date(again.dueAt).getTime() - now.getTime(), 10 * 60 * 1000)
    const good = nextSchedule({ dueAt: now.toISOString(), intervalDays: 0, ease: 2.5, lapses: 0, reviewCount: 0 }, 'good', now)
    assert.equal(good.intervalDays, 3)
    const easy = nextSchedule({ dueAt: now.toISOString(), intervalDays: 0, ease: 2.5, lapses: 0, reviewCount: 0 }, 'easy', now)
    assert.equal(easy.intervalDays, 7)
    const item = study.dueItems()[0]
    const reviewed = study.review(item.id, 'good')
    assert.equal(reviewed.item.reviewCount, 1)
    const quizItem = study.dueItems().find((x) => x.kind === 'quiz')
    const attempt = study.attemptQuiz(quizItem.contentId, 0)
    assert.equal(attempt.correct, false)
    assert.equal(attempt.answerIndex, 1)
    assert.ok(attempt.explanation)
    const wrongItem = study.dueItems().find((x) => x.id === quizItem.id)
    assert.equal(wrongItem, undefined, 'wrong quiz is rescheduled 10 minutes later and no longer due now')
    const mdOut = study.exportPack(result.pack.id, 'md')
    const tsvOut = study.exportPack(result.pack.id, 'tsv')
    assert.match(mdOut.content, /证据：/)
    assert.match(tsvOut.content, /#separator:Tab/)
    assert.ok(tsvOut.content.includes(quote))
    const badPayload = { cards: [card], quizzes: [quiz] }
    const badCtx = { get: () => undefined, llm: { stream: () => (async function* () { yield { type: 'text-delta', text: JSON.stringify(badPayload) }; yield { type: 'finish', reason: { kind: 'stop' } } })() } }
    await assert.rejects(() => study.generatePack({ generationId: made.task.id, ctx: badCtx, config: { provider: 'test', model: 'x' } }), /有效闪卡/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('records can soft-delete/restore, reassign without touching PDFs, and purge with dependency safety', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-records-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const course = join(root, '课程')
    const cache = join(dataDir, 'cache', 'BV1a34y1d7WN', 'p1')
    const md = writeNote(cache, '记录管理测试内容')
    const one = completedTask(store, { courseDir: course, cacheDir: cache, markdownPath: md })
    const two = completedTask(store, { courseDir: course, cacheDir: cache, markdownPath: md, pdfName: 'note_2.pdf', version: 2 })
    const library = new Library({ dataDir, store })
    const calls = []
    const study = { setGenerationSuspended: (...args) => calls.push(['suspend', ...args]), deleteGeneration: (id) => calls.push(['delete', id]) }
    const records = new RecordManager({ store, library, study })
    const list = records.list({ pageSize: 10 })
    assert.equal(list.total, 2)
    assert.equal(list.items[0].id, two.task.id)
    const soft = records.softDelete([one.task.id])
    assert.equal(soft.results[0].ok, true)
    assert.ok(library.generation(one.task.id).deletedAt)
    assert.deepEqual(calls[0], ['suspend', one.task.id, true])
    assert.equal(records.list({ status: 'trash' }).total, 1)
    assert.equal(records.list({}).total, 1, 'default list hides recycle-bin records')
    const restored = records.restore([one.task.id])
    assert.equal(restored.results[0].ok, true)
    assert.equal(library.generation(one.task.id).deletedAt, null)
    const virtual = library.ensureCourseByName('期末冲刺')
    const reassigned = records.reassign([one.task.id], { courseId: virtual.id })
    assert.equal(reassigned.results[0].ok, true)
    assert.equal(library.effectiveCourseId(library.generation(one.task.id)), virtual.id)
    assert.equal(one.task.result.courseType, '高等数学')
    assert.equal(existsSync(one.pdfPath), true)
    const purge = records.purge([one.task.id], {})
    assert.equal(purge.results[0].ok, true)
    assert.equal(existsSync(one.pdfPath), true, 'PDF kept by default')
    assert.equal(store.get(one.task.id), undefined)
    assert.equal(library.generation(one.task.id), null)
    assert.ok(calls.some((c) => c[0] === 'delete' && c[1] === one.task.id))
    // hash mismatch refuses PDF deletion and keeps the record
    const pdfBytes = readFileSync(two.pdfPath)
    writeFileSync(two.pdfPath, Buffer.concat([pdfBytes, Buffer.from('changed')]))
    const bad = records.purge([two.task.id], { pdf: true })
    assert.equal(bad.results[0].ok, false)
    assert.equal(bad.results[0].code, 'pdf_hash_mismatch')
    assert.ok(store.get(two.task.id))
    assert.equal(existsSync(two.pdfPath), true)
    // unique cache cleanup and shared-cache reference counting
    const root2 = join(root, 'unique')
    const cacheU = join(dataDir, 'cache', 'unique', 'p1')
    const mdU = writeNote(cacheU, '独有缓存内容')
    const u = completedTask(store, { courseDir: root2, cacheDir: cacheU, markdownPath: mdU, videoKey: 'bvid:BVunique:p1', bvid: 'BVunique' })
    const purgeU = records.purge([u.task.id], { pluginData: true })
    assert.equal(purgeU.results[0].ok, true)
    assert.equal(existsSync(cacheU), false)
    const sharedDir = join(root, 'shared')
    const cacheS = join(dataDir, 'cache', 'shared', 'p1')
    const mdS = writeNote(cacheS, '共享缓存内容')
    const s1 = completedTask(store, { courseDir: sharedDir, cacheDir: cacheS, markdownPath: mdS, videoKey: 'bvid:BVs:p1', bvid: 'BVs' })
    const s2 = completedTask(store, { courseDir: sharedDir, cacheDir: cacheS, markdownPath: mdS, pdfName: 's2.pdf', videoKey: 'bvid:BVs:p1', bvid: 'BVs', version: 2 })
    const purgeS1 = records.purge([s1.task.id], { pluginData: true })
    assert.equal(purgeS1.results[0].ok, true)
    assert.equal(purgeS1.results[0].sharedCacheKept, true)
    assert.equal(existsSync(cacheS), true)
    const purgeS2 = records.purge([s2.task.id], { pluginData: true })
    assert.equal(purgeS2.results[0].ok, true)
    assert.equal(existsSync(cacheS), false)
    // IDs are never reused after purge
    const before = store.records.map((t) => t.id)
    const nextTask = store.create({ origin: 'command', sessionId: 's1', cwd: root, outputRoot: root, args: { url: URL_A }, config: {}, videoKey: 'bvid:next:p1' })
    assert.ok(!before.includes(nextTask.id))
    assert.match(nextTask.id, /^note-\d{8}-\d{3}$/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('batches select pages, run serially with pause/skip/reuse, and generate a separate overview', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-batches-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const course = join(root, 'C++编程')
    mkdirSync(course, { recursive: true })
    const library = new Library({ dataDir, store })
    const submitted = []
    const scheduler = {
      submit(input) {
        const task = store.create({ ...input })
        store.update(task.id, { title: input.videoKey?.includes(':p2') ? '第二讲' : '第一讲', bvid: 'BVtest', page: input.videoKey?.includes(':p2') ? 2 : 1, provider: 'bilibili' })
        submitted.push(task.id)
        return { record: store.get(task.id), duplicate: false }
      },
      retry(id, opts) {
        const old = store.get(id)
        const next = store.create({ origin: 'batch', sessionId: null, cwd: old.cwd, outputRoot: old.outputRoot, args: old.args, config: old.config, videoKey: old.videoKey, retryOf: id })
        submitted.push(next.id)
        return { record: store.get(next.id), duplicate: false }
      },
      cancel(id) {
        const task = store.get(id)
        if (task && ['queued', 'running'].includes(task.status)) store.finish(id, { status: 'cancelled', phaseId: 'cancelled', phase: '已取消', result: { status: 'cancelled', courseType: '', folderPath: '', pdfPath: '', summary: '已取消', questions: [] } })
        return { ok: true }
      },
    }
    const renderCalls = []
    const manager = new BatchManager({
      dataDir, store, scheduler, library,
      renderHtml: async (html, targetPath) => { renderCalls.push(html); writeFileSync(targetPath, '%PDF-1.4\n' + 'y'.repeat(1500)); return { path: targetPath } },
    })
    assert.deepEqual(parsePageTokens('1-2, 4'), [1, 2, 4])
    assert.deepEqual(resolvePageSelection({ pages: [2, 1] }, [{ page: 1 }, { page: 2 }, { page: 3 }]).map((x) => x.page), [1, 2])
    const sourceItems = [
      { page: 1, title: '第一讲', duration: 60, url: URL_A + '?p=1', videoKey: 'bvid:BVtest:p1' },
      { page: 2, title: '第二讲', duration: 90, url: URL_A + '?p=2', videoKey: 'bvid:BVtest:p2' },
    ]
    const batch = manager.createBatch({
      url: URL_A, provider: 'bilibili', title: 'C++ 系列', items: sourceItems, targetDir: course, courseName: 'C++编程',
      workspace: root, outputRoot: root, config: { timeZone: 'Asia/Shanghai', dataDir },
    })
    assert.equal(submitted.length, 1)
    const firstId = submitted[0]
    // pause before the first task finishes; finishing it must not start the next
    manager.pause(batch.id)
    const t1 = store.get(firstId)
    store.finish(firstId, { status: 'completed', phaseId: 'completed', phase: '校验完成', result: { status: 'completed', courseType: 'C++编程', folderPath: course, pdfPath: join(course, 'p1.pdf'), summary: '第一讲摘要', questions: [] } })
    const pdf1 = join(course, 'p1.pdf'); fakePdf(pdf1)
    store.update(firstId, { artifacts: { pdf: { path: pdf1, bytes: readFileSync(pdf1).length, sha256: sha256File(pdf1) } }, generationVersion: 1 })
    await manager.onTaskTerminal(store.get(firstId))
    assert.equal(submitted.length, 1, 'paused batch does not submit next item')
    assert.equal(manager.getBatch(batch.id).status, 'paused')
    manager.resume(batch.id)
    assert.equal(submitted.length, 2)
    const secondId = submitted[1]
    store.finish(secondId, { status: 'completed', phaseId: 'completed', phase: '校验完成', result: { status: 'completed', courseType: 'C++编程', folderPath: course, pdfPath: join(course, 'p2.pdf'), summary: '第二讲摘要', questions: [] } })
    const pdf2 = join(course, 'p2.pdf'); fakePdf(pdf2)
    store.update(secondId, { artifacts: { pdf: { path: pdf2, bytes: readFileSync(pdf2).length, sha256: sha256File(pdf2) } }, generationVersion: 1 })
    await manager.onTaskTerminal(store.get(secondId))
    const done = manager.getBatch(batch.id)
    assert.equal(done.status, 'completed')
    assert.ok(['pending', 'ready'].includes(done.overview.status))
    for (let i = 0; i < 100 && manager.state.batches[batch.id].overview.status === 'pending'; i++) await new Promise((resolve) => setTimeout(resolve, 10))
    const finished = manager.getBatch(batch.id)
    assert.equal(finished.overview.status, 'ready')
    assert.equal(existsSync(finished.overview.path), true)
    assert.match(readFileSync(finished.overview.path).subarray(0, 5).toString('ascii'), /^%PDF-/)
    assert.ok(renderCalls[0].includes('第一讲摘要'))
    assert.ok(renderCalls[0].includes('第二讲摘要'))
    assert.ok(renderCalls[0].includes('已完成'))
    // skip semantics: skip current queued task; both skipped -> cancelled, no overview
    const b2 = manager.createBatch({
      url: URL_A, provider: 'bilibili', title: '跳过测试', items: [
        { page: 1, title: 'A', url: URL_A + '?p=1', videoKey: 'bvid:BVskip:p1' },
        { page: 2, title: 'B', url: URL_A + '?p=2', videoKey: 'bvid:BVskip:p2' },
      ], targetDir: course, courseName: 'C++编程', workspace: root, outputRoot: root, config: { timeZone: 'Asia/Shanghai', dataDir },
    })
    const skip1 = manager.getBatch(b2.id).items[0]
    const afterFirstSkip = manager.skipItem(b2.id, skip1.id)
    const skip2 = afterFirstSkip.items[1]
    const afterSkip = manager.skipItem(b2.id, skip2.id)
    assert.equal(afterSkip.status, 'cancelled')
    assert.equal(afterSkip.items.every((item) => ['skipped', 'cancelled'].includes(item.status)), true)
    assert.equal(afterSkip.overview.status, 'none')
    // duplicate completed item is reused instead of regenerated
    const doneKey = 'bvid:BVdone:p1'
    fakePdf(join(course, 'existing.pdf'))
    const existing = store.create({ origin: 'command', sessionId: 's1', cwd: root, outputRoot: root, args: { url: URL_A + '?p=1', targetDir: course, courseType: 'C++编程' }, config: {}, videoKey: doneKey })
    store.update(existing.id, { title: '既有笔记', bvid: 'BVdone', page: 1, provider: 'bilibili' })
    store.finish(existing.id, { status: 'completed', phaseId: 'completed', phase: '校验完成', result: { status: 'completed', courseType: 'C++编程', folderPath: course, pdfPath: join(course, 'existing.pdf'), summary: '既有摘要', questions: [] } })
    store.update(existing.id, { artifacts: { pdf: { path: join(course, 'existing.pdf'), sha256: sha256File(join(course, 'existing.pdf')) } }, generationVersion: 1 })
    library.syncFromStore(store.records)
    const beforeReuse = submitted.length
    const b3 = manager.createBatch({ url: URL_A, provider: 'bilibili', title: '复用测试', items: [{ page: 1, title: '既有', url: URL_A + '?p=1', videoKey: doneKey }], targetDir: course, courseName: 'C++编程', workspace: root, outputRoot: root, config: { timeZone: 'Asia/Shanghai', dataDir } })
    assert.equal(submitted.length, beforeReuse, 'existing completed video is reused')
    const reused = manager.getBatch(b3.id)
    assert.equal(reused.items[0].reused, true)
    assert.equal(reused.items[0].reusedTaskId, existing.id)
    assert.equal(reused.status, 'completed')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('admin API exposes v1.6 library and records routes with same-origin write protection', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-notes-admin16-'))
  try {
    const dataDir = join(root, 'data')
    const store = new TaskStore({ dataDir })
    const course = join(root, '高等数学')
    const cache = join(dataDir, 'cache', 'BV1a34y1d7WN', 'p1')
    const md = writeNote(cache, '管理接口测试唯一内容')
    const made = completedTask(store, { courseDir: course, cacheDir: cache, markdownPath: md })
    const library = new Library({ dataDir, store })
    const study = new StudyStore({ dataDir, library, store })
    const records = new RecordManager({ store, library, study })
    const config = loadConfig({ dataDir })
    let route
    const webServer = { register(value) { route = value; return () => {} } }
    const mockCtx = { get: (name) => name === 'webServer' ? webServer : undefined, effect(fn) { fn() } }
    registerAdminApi(mockCtx, {
      getConfig: () => config, publicConfig, getDefaultWorkspace: () => root, getOutputRoot: () => root,
      getHealth: async () => ({ ok: true, checkedAt: 'now', items: [] }),
      applyConfigPatch: (patch) => patch, testWrite: async () => 'ok', store,
      scheduler: {}, saveRevision, retry: () => { throw new Error('not used') }, regenerate: () => { throw new Error('not used') },
      library, study, records,
      batches: { listBatches: () => [], getBatch: () => { throw new Error('not used') }, pause: () => ({}), resume: () => ({}), skipItem: () => ({}), regenerateOverview: async () => ({}) },
      inspectBatchSource: async () => ({ items: [] }), createBatch: async () => ({}),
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
    const overview = await call('GET', `${API_PREFIX}/library/overview`)
    assert.equal(overview.status, 200)
    assert.equal(overview.body.courses.length, 1)
    assert.equal(overview.body.courses[0].videoCount, 1)
    const search = await call('GET', `${API_PREFIX}/library/search?q=${encodeURIComponent('管理接口测试')}`)
    assert.equal(search.status, 200)
    assert.equal(search.body.results.length, 1)
    const courseId = library.generation(made.task.id).originalCourseId
    const detail = await call('GET', `${API_PREFIX}/library/courses/${encodeURIComponent(courseId)}`)
    assert.equal(detail.status, 200)
    assert.equal(detail.body.course.assets.length, 1)
    const assetId = library.generation(made.task.id).assetId
    const asset = await call('GET', `${API_PREFIX}/library/assets/${encodeURIComponent(assetId)}`)
    assert.equal(asset.status, 200)
    assert.ok(asset.body.asset.noteDoc.blocks.some((b) => b.text.includes('管理接口测试')))
    const recordsList = await call('GET', `${API_PREFIX}/records`)
    assert.equal(recordsList.status, 200)
    assert.equal(recordsList.body.total, 1)
    const denied = await call('POST', `${API_PREFIX}/records/delete`, { ids: [made.task.id], mode: 'soft' }, false)
    assert.equal(denied.status, 403)
    const soft = await call('POST', `${API_PREFIX}/records/delete`, { ids: [made.task.id], mode: 'soft' }, true)
    assert.equal(soft.status, 200)
    assert.equal(soft.body.results[0].ok, true)
    const afterDelete = await call('GET', `${API_PREFIX}/records`)
    assert.equal(afterDelete.body.total, 0)
    const trash = await call('GET', `${API_PREFIX}/records?status=trash`)
    assert.equal(trash.body.total, 1)
    const restore = await call('POST', `${API_PREFIX}/records/restore`, { ids: [made.task.id] }, true)
    assert.equal(restore.status, 200)
    const reassign = await call('POST', `${API_PREFIX}/records/reassign`, { ids: [made.task.id], newCourseName: '新归属测试' }, true)
    assert.equal(reassign.status, 200)
    assert.equal(reassign.body.results[0].ok, true)
    assert.equal(library.course(library.effectiveCourseId(library.generation(made.task.id))).name, '新归属测试')
    assert.equal(made.task.result.courseType, '高等数学')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
