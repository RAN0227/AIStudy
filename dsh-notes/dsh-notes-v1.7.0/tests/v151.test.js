import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { nextAvailablePdfPath, parseNoteCommand, pdfBaseNameFor, validateExplicitFileName } from '../lib/workspace.js'
import { parseVideoSourceInput, videoKeyForRef } from '../lib/sources.js'
import { buildGenericMetadata, listSubtitleCandidates, parseJson3Subtitles, parseVttSubtitles } from '../lib/generic.js'
import { decorateTimestampLinks } from '../lib/render.js'
import { TaskScheduler, TaskStore } from '../lib/tasks.js'

const URL_BILI = 'https://www.bilibili.com/video/BV1a34y1d7WN'
const URL_WIKI = 'https://commons.wikimedia.org/wiki/File:Basics_of_photography_%E2%80%93_how_you_learn_to_shoot_better_photos.webm'

test('/note accepts a quoted destination plus optional custom file name', () => {
  const named = parseNoteCommand(`${URL_BILI} "学习资料 / 期末 高数" "第3讲 极限"`)
  assert.equal(named.ok, true)
  assert.equal(named.folder, '学习资料 / 期末 高数')
  assert.equal(named.fileName, '第3讲 极限.pdf')
  assert.equal(named.fileStem, '第3讲 极限')
  assert.equal(named.parsed.provider, 'bilibili')
  assert.equal(named.key, 'bvid:BV1a34y1d7WN:p1')
  const withPdf = parseNoteCommand(`${URL_BILI} 高数 讲义.PDF`)
  assert.equal(withPdf.fileName, '讲义.pdf')
  assert.equal(parseNoteCommand(`${URL_BILI} 高数 讲义 多余`).code, 'too_many_args')
  assert.equal(parseNoteCommand(`${URL_BILI} "" 讲义`).code, 'missing_folder')
  assert.equal(parseNoteCommand(`${URL_BILI} 高数 "未闭合`).code, 'bad_quotes')
  assert.equal(parseNoteCommand(`${URL_BILI} 高数 "说明.txt`).code, 'bad_quotes')
})

test('explicit file name validation rejects path components and Windows-invalid names', () => {
  assert.deepEqual(validateExplicitFileName('第3讲 极限'), { ok: true, fileName: '第3讲 极限.pdf', stem: '第3讲 极限' })
  assert.equal(validateExplicitFileName('第3讲.PDF').fileName, '第3讲.pdf')
  for (const bad of ['a/b', 'a\\b', 'C:evil', 'CON', 'con.pdf', 'NUL.txt', 'bad:name', 'bad?name', 'x.', 'x.pdf.', '..']) {
    assert.equal(validateExplicitFileName(bad).ok, false, `should reject ${bad}`)
  }
})

test('custom PDF names never overwrite and suffix before .pdf', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-notes-name-'))
  try {
    const base = pdfBaseNameFor({ title: '这是一段会被忽略的标题', date: '2026-12-28', fileName: '第3讲.pdf' })
    assert.equal(base, '第3讲')
    const first = nextAvailablePdfPath(dir, base)
    assert.equal(first.ok, true)
    assert.equal(first.path, join(dir, '第3讲.pdf'))
    writeFileSync(first.path, 'old version', 'utf8')
    const second = nextAvailablePdfPath(dir, base)
    assert.equal(second.ok, true)
    assert.equal(second.path, join(dir, '第3讲_2.pdf'))
    assert.equal(readFileSync(first.path, 'utf8'), 'old version')
    assert.match(pdfBaseNameFor({ title: '标题', date: '2026-12-28' }), /^标题_知识点总结_2026-12-28$/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('video sources are provider-aware and localhost/private addresses are rejected', () => {
  const bili = parseVideoSourceInput(URL_BILI)
  assert.equal(bili.provider, 'bilibili')
  assert.equal(videoKeyForRef(bili), 'bvid:BV1a34y1d7WN:p1')
  const wiki = parseVideoSourceInput(URL_WIKI)
  assert.equal(wiki.provider, 'ytdlp')
  assert.match(wiki.key, /^ytdlp:url:/)
  const yt = parseVideoSourceInput('https://youtu.be/abc123?si=share')
  assert.equal(yt.key, 'ytdlp:youtube:abc123')
  assert.throws(() => parseVideoSourceInput('not-a-link'), /受支持的公开视频/)
  assert.throws(() => parseVideoSourceInput('http://localhost/video'), /公开视频/)
  assert.throws(() => parseVideoSourceInput('http://192.168.1.20/x'), /公开视频/)
})

test('generic metadata keeps source-specific identity and caption preferences', () => {
  const info = {
    extractor_key: 'Wikimedia', id: '41886082', title: 'Photo lesson', duration: 212.5,
    uploader: 'Example', webpage_url: URL_WIKI, description: 'A lesson',
    chapters: [{ start_time: 0, end_time: 30, title: 'Intro' }], language: 'en',
    subtitles: { en: [{ ext: 'vtt', url: 'https://example.test/en.vtt' }], de: [{ ext: 'vtt', url: 'https://example.test/de.vtt' }] },
    automatic_captions: { en: [{ ext: 'json3', url: 'https://example.test/auto-en.json3' }], zh: [{ ext: 'json3', url: 'https://example.test/auto-zh.json3' }] },
  }
  const meta = buildGenericMetadata(info, { url: URL_WIKI })
  assert.equal(meta.provider, 'ytdlp')
  assert.equal(meta.providerName, '维基共享资源')
  assert.equal(meta.videoKey, 'ytdlp:wikimedia:41886082')
  assert.equal(meta.pages.length, 1)
  assert.equal(meta.pages[0].duration, 212.5)
  assert.equal(meta.chapters[0].title, 'Intro')
  const top = listSubtitleCandidates(info)[0]
  assert.equal(top.language, 'en')
  assert.equal(top.automatic, false)
  assert.equal(top.ext, 'vtt')
})

test('VTT and YouTube json3 subtitle parsers retain timed text', () => {
  const vtt = [
    'WEBVTT', '',
    '00:00:01.000 --> 00:00:03.250 align:start position:0%',
    '<c.colorE5E5E5>Hello &amp; welcome</c>', '',
    '2',
    '00:00:04.000 --> 00:00:05.000',
    'Second line', 'continues here', '',
  ].join('\n')
  const cues = parseVttSubtitles(vtt)
  assert.equal(cues.length, 2)
  assert.equal(cues[0].text, 'Hello & welcome')
  assert.equal(cues[0].start, 1)
  assert.equal(cues[0].end, 3.25)
  assert.equal(cues[1].text, 'Second line continues here')
  const json3 = JSON.stringify({ events: [
    { tStartMs: 1000, dDurationMs: 2000, segs: [{ utf8: 'Hello ' }, { utf8: 'world' }] },
    { tStartMs: 4000, dDurationMs: 1500, segs: [{ utf8: 'Next' }] },
    { tStartMs: 0, segs: [] },
  ] })
  assert.deepEqual(parseJson3Subtitles(json3), [
    { start: 1, end: 3, text: 'Hello world' },
    { start: 4, end: 5.5, text: 'Next' },
  ])
})

test('timestamp links use each platform convention; unknown hosts stay plain', () => {
  const body = '<p>见 00:01:02。</p>'
  const youtube = decorateTimestampLinks(body, '# 视频学习笔记\n\n- 来源链接：https://www.youtube.com/watch?v=abc\n')
  assert.match(youtube, /href="https:\/\/www\.youtube\.com\/watch\?v=abc&amp;t=62s"/)
  assert.equal(decorateTimestampLinks(body, '# 视频学习笔记\n\n- 来源链接：https://example.com/watch?v=abc\n'), body)
})

test('scheduler dedupe includes destination and requested file name', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-notes-dedupe-'))
  const scheduler = new TaskScheduler({
    ctx: { get: () => undefined },
    store: new TaskStore({ dataDir: dir }),
    runTask: async (task) => ({ result: { status: 'completed', courseType: '', folderPath: dir, pdfPath: join(dir, 'x.pdf'), summary: 's', questions: [] } }),
  })
  try {
    const input = { origin: 'command', sessionId: 's1', cwd: dir, outputRoot: dir, videoKey: 'v:1', args: { targetDir: join(dir, 'A'), fileName: 'x.pdf' } }
    const first = scheduler.submit(input)
    assert.equal(first.duplicate, false)
    assert.equal(first.record.fileName, 'x.pdf')
    assert.equal(scheduler.submit({ ...input, args: { ...input.args } }).duplicate, true)
    assert.equal(scheduler.submit({ ...input, args: { ...input.args, fileName: 'y.pdf' } }).duplicate, false)
    assert.equal(scheduler.submit({ ...input, args: { ...input.args, targetDir: join(dir, 'B') } }).duplicate, false)
  } finally {
    scheduler.shutdown('test cleanup')
    rmSync(dir, { recursive: true, force: true })
  }
})
