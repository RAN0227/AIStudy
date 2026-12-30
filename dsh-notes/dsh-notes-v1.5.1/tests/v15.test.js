import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseNoteCommand, resolveExplicitFolder } from '../lib/workspace.js'
import { TaskScheduler, TaskStore } from '../lib/tasks.js'
import { applyRevision, readRevision, saveRevision, listRevisions } from '../lib/revisions.js'
import { buildHtml } from '../lib/render.js'
import { loadConfig, publicConfig, saveConfigPatch, validateConfigPatch } from '../lib/config.js'
import { apply as applyPlugin } from '../index.js'
import { API_PREFIX, registerAdminApi } from '../lib/admin.js'

const URL_A = 'https://www.bilibili.com/video/BV1a34y1d7WN'

test('/note grammar accepts bare link and quoted folder, rejects ambiguous input', () => {
  const bare = parseNoteCommand(` ${URL_A} `)
  assert.equal(bare.ok, true)
  assert.equal(bare.folder, null)
  assert.equal(bare.parsed.bvid, 'BV1a34y1d7WN')
  const withFolder = parseNoteCommand(`${URL_A} " 学习资料 / 期末  高数 "`)
  assert.equal(withFolder.ok, true)
  assert.equal(withFolder.folder, '学习资料 / 期末 高数')
  assert.equal(parseNoteCommand('').ok, false)
  assert.equal(parseNoteCommand('不是链接').ok, false)
  assert.equal(parseNoteCommand(`${URL_A} ${URL_A}`).code, 'multiple_urls')
  assert.equal(parseNoteCommand(`${URL_A} "没有闭合`).code, 'bad_quotes')
})

test('explicit save folder stays inside root, omits extra course layer, and aliases existing folders', () => {
  const root = mkdtempSync(join(tmpdir(), 'bili-note-root-'))
  const outside = mkdtempSync(join(tmpdir(), 'bili-note-outside-'))
  try {
    mkdirSync(join(root, '高等数学'))
    writeFileSync(join(root, 'notes.pdf'), 'x')
    writeFileSync(join(root, 'file.txt'), 'x')
    const alias = resolveExplicitFolder({ root, input: '高数', existingFolders: ['高等数学'] })
    assert.equal(alias.ok, true)
    assert.equal(alias.targetDir, join(root, '高等数学'))
    assert.equal(alias.courseType, '高等数学')
    const nested = resolveExplicitFolder({ root, input: '学习资料 / 期末  高数' })
    assert.equal(nested.ok, true)
    assert.equal(nested.courseType, '期末 高数')
    assert.equal(nested.relative, join('学习资料', '期末 高数'))
    for (const bad of ['../outside', join(outside, 'escape'), 'notes.pdf', 'file.txt', '.', 'CON']) {
      const result = resolveExplicitFolder({ root, input: bad })
      assert.equal(result.ok, false, `should reject ${bad}`)
    }
    const lexicalInside = resolveExplicitFolder({ root, input: join(root, 'allowed') })
    assert.equal(lexicalInside.ok, true)
    let link
    try { link = join(root, 'escape-link'); symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir') } catch {}
    if (link) assert.equal(resolveExplicitFolder({ root, input: 'escape-link' }).ok, false)
  } finally {
    rmSync(root, { recursive: true, force: true })
    rmSync(outside, { recursive: true, force: true })
  }
})

test('task store persists attempts and marks unfinished work interrupted after reload', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bili-note-tasks-'))
  try {
    const store = new TaskStore({ dataDir: dir })
    const first = store.create({ origin: 'command', sessionId: 's1', cwd: dir, outputRoot: dir, args: { url: URL_A }, config: { timeZone: 'Asia/Shanghai' }, videoKey: 'bvid:BV1a34y1d7WN:p1' })
    assert.match(first.id, /^note-\d{8}-001$/)
    store.update(first.id, { status: 'running', phaseId: 'transcript', phase: '取得文稿' })
    store.enterStage(first.id, { id: 'transcript', label: '取得文稿', detail: '转写中' })
    store.log(first.id, '第一段日志')
    const again = new TaskStore({ dataDir: dir })
    assert.equal(again.get(first.id).status, 'interrupted')
    assert.match(again.get(first.id).detail, /重启/)
    assert.ok(again.get(first.id).logs.length >= 2)
    const second = again.create({ sessionId: 's1', cwd: dir, outputRoot: dir, args: {}, config: {} })
    assert.equal(second.id.endsWith('-002'), true)
    assert.ok(JSON.parse(readFileSync(join(dir, 'state', 'tasks.json'), 'utf8')).tasks.length === 2)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('task scheduler dedupes, serializes and turns cancel into cancelled without late success', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'bili-note-scheduler-'))
  try {
    const store = new TaskStore({ dataDir: dir })
    const started = []
    const pending = []
    let releaseFirst
    const scheduler = new TaskScheduler({
      ctx: { get: () => undefined },
      store,
      runTask: async (task, { signal, report }) => {
        started.push(task.id)
        report.stage('generate', '生成学习笔记', '测试')
        if (started.length === 1) {
          await new Promise((resolve, reject) => {
            const onAbort = () => reject(new Error('取消'))
            signal.addEventListener('abort', onAbort, { once: true })
            releaseFirst = resolve
            pending.push({ resolve, onAbort, signal })
          })
        }
        return { result: { status: 'completed', courseType: 'x', folderPath: dir, pdfPath: join(dir, 'x.pdf'), summary: 's', questions: [] } }
      },
    })
    const first = scheduler.submit({ origin: 'command', sessionId: 's1', cwd: dir, outputRoot: dir, args: { url: URL_A }, config: {}, videoKey: 'v:p1' })
    assert.equal(first.duplicate, false)
    const duplicate = scheduler.submit({ origin: 'command', sessionId: 's1', cwd: dir, outputRoot: dir, args: { url: URL_A }, config: {}, videoKey: 'v:p1' })
    assert.equal(duplicate.duplicate, true)
    const second = scheduler.submit({ origin: 'command', sessionId: 's1', cwd: dir, outputRoot: dir, args: { url: URL_A }, config: {}, videoKey: 'v:p2' })
    for (let i = 0; i < 20 && started.length < 1; i++) await new Promise((resolve) => setTimeout(resolve, 10))
    assert.equal(started.length, 1)
    assert.equal(store.get(second.record.id).status, 'queued')
    scheduler.cancel(first.record.id, '用户取消')
    const cancelled = await scheduler.wait(first.record.id)
    assert.equal(cancelled.status, 'cancelled')
    for (let i = 0; i < 40 && store.get(second.record.id).status !== 'completed'; i++) await new Promise((resolve) => setTimeout(resolve, 10))
    assert.equal(store.get(second.record.id).status, 'completed')
    assert.equal(scheduler.cancel(first.record.id).ok, false)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('transcript revisions are append-only, layered, and restore original for regeneration', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bili-note-revisions-'))
  try {
    const transcript = { source: 'asr', language: 'zh', fetchedAt: '2026-12-28T00:00:00Z', segments: [
      { start: 0, end: 3, text: 'system pause 在代码里' },
      { start: 3, end: 6, text: '第二个段落' },
    ] }
    const originalText = transcript.segments[0].text
    const r1 = saveRevision({ cacheDir: dir, transcript, edits: [{ index: 0, text: 'system("pause") 在代码里' }] })
    assert.equal(r1.id, 'rev-1')
    assert.equal(transcript.segments[0].text, originalText)
    const r2 = saveRevision({ cacheDir: dir, transcript, edits: [{ index: 1, text: '第二段已修订' }] })
    assert.equal(r2.id, 'rev-2')
    assert.equal(r2.segments[0].text, 'system("pause") 在代码里')
    assert.equal(r2.segments[1].text, '第二段已修订')
    assert.equal(readRevision(dir, 'rev-2').number, 2)
    assert.equal(listRevisions(dir).length, 2)
    const applied = applyRevision(transcript, r2)
    assert.equal(applied.source, 'revision')
    assert.equal(applied.revisionNumber, 2)
    assert.equal(applied.segments[1].text, '第二段已修订')
    assert.equal(transcript.segments[1].text, '第二个段落')
    assert.equal(JSON.parse(readFileSync(join(dir, 'revisions', 'revision-1.json'), 'utf8')).segments[1].text, '第二个段落')
    assert.throws(() => saveRevision({ cacheDir: dir, transcript, edits: [] }), /没有修改/)
    assert.equal(existsSync(join(dir, 'revisions', 'revision-3.json')), false)
    const r3 = saveRevision({ cacheDir: dir, transcript, edits: [{ index: 0, text: '从原文重新开始' }], baseRevisionId: 'original' })
    assert.equal(r3.id, 'rev-3')
    assert.equal(r3.sourceRevision, null)
    assert.equal(r3.segments[0].text, '从原文重新开始')
    assert.equal(r3.segments[1].text, '第二个段落')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('PDF timestamp references become clickable links for the original page and second', () => {
  const markdown = '# 视频学习笔记\n\n- 来源链接：https://www.bilibili.com/video/BV1et411b73Z?p=2\n- 整理日期：2026-12-28\n\n## 一、核心结论\n\n在 00:07:03 附近讲解代码，不要动 `00:00:01` 或 $00:00:02$。\n'
  const html = buildHtml(markdown)
  assert.match(html, /class="timestamp-link" href="https:\/\/www\.bilibili\.com\/video\/BV1et411b73Z\?p=2&amp;t=423"/)
  assert.ok(html.includes('<code>00:00:01</code>'))
  assert.ok(!html.includes('href="https://www.bilibili.com/video/BV1et411b73Z?p=2&amp;t=1"'))
  assert.ok(html.includes('katex'))
})

test('settings overlay validates, persists and rejects dataDir edits', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bili-note-config-'))
  try {
    const raw = { dataDir: dir, asrModel: 'base', maxKeyframes: 4 }
    const config = loadConfig(raw)
    assert.equal(config.asrModel, 'base')
    const clean = saveConfigPatch(config, { asrModel: 'small', maxKeyframes: 2, autoKeyframes: false, timeZone: 'Asia/Shanghai' })
    assert.equal(clean.maxKeyframes, 2)
    const reloaded = loadConfig(raw)
    assert.equal(reloaded.asrModel, 'small')
    assert.equal(reloaded.maxKeyframes, 2)
    assert.equal(reloaded.autoKeyframes, false)
    assert.throws(() => validateConfigPatch(config, { dataDir: dir }), /dataDir/)
    assert.throws(() => validateConfigPatch(config, { maxKeyframes: 0 }), /正数/)
    assert.throws(() => validateConfigPatch(config, { provider: 'x', model: null }), /同时/)
    assert.equal(readFileSync(join(dir, 'state', 'settings.json'), 'utf8').includes('small'), true)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('plugin apply registers /note, /study-note and legacy /bili-note; an existing /note is never overwritten', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'bili-note-apply-'))
  try {
    const commands = new Map()
    const tools = []
    const notified = []
    const make = (seed = null) => {
      const registered = new Map()
      if (seed) registered.set(seed.name, seed)
      const services = {
        commands: {
          register(definition) {
            if (registered.has(definition.name)) throw new Error(`command "${definition.name}" is already registered`)
            registered.set(definition.name, definition)
            return () => registered.delete(definition.name)
          },
        },
        systemPrompt: { section: () => () => {} },
        workingDirectory: { defaultDirectory: dir, get: () => dir },
      }
      const effects = []
      const ctx = {
        tools: { register(definition) { tools.push(definition); return () => {} } },
        get(name) { return services[name] },
        effect(fn) { const disposer = fn(); if (typeof disposer === 'function') effects.push(disposer); return disposer },
        inject(names, callback) {
          if (!names.every((name) => services[name])) return
          const child = Object.create(ctx)
          for (const name of names) child[name] = services[name]
          callback(child)
        },
      }
      applyPlugin(ctx, { dataDir: dir })
      return { registered, effects }
    }
    const first = make()
    assert.equal(first.registered.has('note'), true)
    assert.equal(first.registered.has('study-note'), true)
    assert.equal(first.registered.has('bili-note'), true)
    assert.equal(tools.some((tool) => tool.name === 'study_notes'), true)
    assert.equal(tools.some((tool) => tool.name === 'bili_study_notes'), false)
    const missing = await first.registered.get('note').handler({ rawInput: '', agent: { id: 's1' } })
    assert.equal(missing.kind, 'error')
    assert.match(missing.text, /用法：\/note/)
    const bad = await first.registered.get('note').handler({ rawInput: 'not-a-url', agent: { id: 's1' } })
    assert.equal(bad.kind, 'error')
    assert.match(bad.text, /未创建任何文件/)
    assert.equal(existsSync(join(dir, 'state', 'tasks.json')), false)
    const good = await first.registered.get('note').handler({
      rawInput: `${URL_A} 测试目录`,
      agent: { id: 's1', session: { id: 's1' }, followup(message) { notified.push(message) } },
    })
    assert.equal(good.kind, 'success')
    assert.match(good.text, /已受理任务/)
    let savedTasks = []
    for (let i = 0; i < 80; i++) {
      await new Promise((resolve) => setTimeout(resolve, 10))
      if (!existsSync(join(dir, 'state', 'tasks.json'))) continue
      savedTasks = JSON.parse(readFileSync(join(dir, 'state', 'tasks.json'), 'utf8')).tasks
      if (savedTasks[0] && !['queued', 'running', 'cancelling'].includes(savedTasks[0].status)) break
    }
    assert.equal(savedTasks.length, 1)
    assert.equal(savedTasks[0].args.targetDir, join(dir, '测试目录'))
    assert.equal(savedTasks[0].result.status, 'failed')
    assert.ok(notified.length >= 1)
    assert.match(notified[0].content[0].text, /后台任务已结束/)
    for (const dispose of first.effects.reverse()) dispose()

    const existing = { name: 'note', description: 'other plugin', handler: () => ({ kind: 'success', text: 'other' }) }
    const fallback = make(existing)
    assert.equal(fallback.registered.get('note'), existing)
    assert.equal(fallback.registered.has('study-note'), true)
    assert.equal(fallback.registered.has('bili-note'), true)
    const help = await fallback.registered.get('bili-note').handler({ rawInput: 'help', agent: { id: 's1' } })
    assert.equal(help.kind, 'success')
    assert.match(help.text, /\/bili-note/)
    for (const dispose of fallback.effects.reverse()) dispose()
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('admin API serves overview, rejects headerless writes, and exposes revision editing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'bili-note-admin-'))
  try {
    let config = loadConfig({ dataDir: dir })
    const store = new TaskStore({ dataDir: dir })
    const cacheDir = join(dir, 'cache')
    mkdirSync(cacheDir, { recursive: true })
    writeFileSync(join(cacheDir, 'transcript-v1.json'), JSON.stringify({ source: 'asr', language: 'zh', segments: [{ start: 0, end: 3, text: '原始片段' }] }), 'utf8')
    const task = store.create({ sessionId: 's1', cwd: dir, outputRoot: dir, args: { url: URL_A }, config: {}, videoKey: 'bvid:BV1a34y1d7WN:p1' })
    store.update(task.id, { bvid: 'BV1a34y1d7WN', page: 1, cacheDir, title: '测试视频' })
    let route
    const webServer = { register(value) { route = value; return () => {} } }
    const mockCtx = { get: (name) => name === 'webServer' ? webServer : undefined, effect(fn) { fn() } }
    registerAdminApi(mockCtx, {
      getConfig: () => config, publicConfig, getDefaultWorkspace: () => dir, getOutputRoot: () => dir,
      getHealth: async () => ({ ok: true, checkedAt: 'now', items: [] }),
      applyConfigPatch: (patch) => { const clean = saveConfigPatch(config, patch); Object.assign(config, clean); return clean },
      testWrite: async () => 'ok', store,
      scheduler: { cancel: () => ({ ok: true, text: 'cancelled' }) },
      saveRevision,
      retry: () => { throw new Error('not used') }, regenerate: () => { throw new Error('not used') },
    })
    assert.equal(route.path, API_PREFIX)
    const call = async (method, path, payload, header = false) => {
      const req = Readable.from(payload === undefined ? [] : [Buffer.from(JSON.stringify(payload))])
      req.method = method; req.url = path; req.headers = header ? { 'x-dsh-notes': '1' } : {}
      let status, body = ''
      const res = { writeHead(value) { status = value }, end(value) { body = String(value || '') } }
      await route.handler(req, res)
      return { status, body: body ? JSON.parse(body) : null }
    }
    const overview = await call('GET', `${API_PREFIX}/overview`)
    assert.equal(overview.status, 200)
    assert.equal(overview.body.version, '1.5.1')
    assert.equal(overview.body.tasks[0].id, task.id)
    assert.equal((await call('POST', `${API_PREFIX}/config`, { patch: { asrModel: 'base' } })).status, 403)
    const saved = await call('POST', `${API_PREFIX}/config`, { patch: { asrModel: 'base' } }, true)
    assert.equal(saved.status, 200)
    assert.equal(config.asrModel, 'base')
    const transcript = await call('GET', `${API_PREFIX}/tasks/${task.id}/transcript`)
    assert.equal(transcript.status, 200)
    assert.equal(transcript.body.transcript.originalSegments[0].text, '原始片段')
    const revision = await call('POST', `${API_PREFIX}/tasks/${task.id}/revisions`, { edits: [{ index: 0, text: '修订后的片段' }] }, true)
    assert.equal(revision.status, 200)
    assert.equal(revision.body.revision.id, 'rev-1')
    assert.equal(revision.body.revisions.length, 1)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
