import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  assessSubtitle,
  chooseAudioStream,
  normalizeChapters,
  normalizeSubtitleBody,
  parseDescriptionChapters,
  parseVideoInput,
} from '../lib/bilibili.js'
import {
  briefSummary,
  canonicalizeCourseName,
  chunkTranscriptLines,
  ensureKnownCaveats,
  listCourseFolders,
  makeTranscriptLines,
  normalizeFinalNotes,
  splitFinalSections,
  validateNotesStructure,
} from '../lib/notes.js'
import { buildHtml, markdownToHtml } from '../lib/render.js'
import { callModelText } from '../lib/llm.js'
import { dateStamp, parseFirstJson, safeSegment, formatTimestamp } from '../lib/util.js'

test('parseVideoInput accepts explicit Bilibili video forms and rejects guesses', () => {
  const a = parseVideoInput('https://www.bilibili.com/video/BV1GJ411x7h7/?spm_id_from=333.337')
  assert.equal(a.kind, 'video')
  assert.equal(a.bvid, 'BV1GJ411x7h7')
  assert.equal(a.page, 1)
  const b = parseVideoInput('https://m.bilibili.com/video/BV1GJ411x7h7?p=3')
  assert.equal(b.page, 3)
  assert.equal(b.canonicalUrl, 'https://www.bilibili.com/video/BV1GJ411x7h7?p=3')
  assert.equal(parseVideoInput('BV1GJ411x7h7').bvid, 'BV1GJ411x7h7')
  assert.equal(parseVideoInput('https://b23.tv/abc').kind, 'short')
  assert.throws(() => parseVideoInput('随便一个视频'), /没有识别到有效/)
  assert.throws(() => parseVideoInput('https://example.com/video/BV1GJ411x7h7'), /不是哔哩哔哩/)
  assert.throws(() => parseVideoInput('https://www.bilibili.com/video/BV1GJ411x7h7?p=0'), /分 P/)
  assert.throws(() => parseVideoInput('https://www.bilibili.com/video/BV1GJ411x7h7 https://www.bilibili.com/video/BV1xx411c7mD'), /一次只能/)
})

test('timestamps, dates, filename cleaning and reserved names', () => {
  assert.equal(formatTimestamp(0), '00:00:00')
  assert.equal(formatTimestamp(3723), '01:02:03')
  assert.equal(dateStamp('Asia/Shanghai', new Date('2026-12-27T00:30:00Z')), '2026-12-27')
  assert.equal(safeSegment('  第一章: 极限/导数?  '), '第一章_ 极限_导数_')
  assert.equal(safeSegment('CON'), '_CON')
  assert.equal(safeSegment('...'), '未命名')
  assert.equal(safeSegment('a<b>c"d|e*f\\g', { fallback: 'x' }), 'a_b_c_d_e_f_g')
})

test('description chapters require at least two real time lines', () => {
  const parsed = parseDescriptionChapters('00:00 第一章 函数\n03:12 - 04:00 第二章 极限\n喜欢的话点个关注')
  assert.deepEqual(parsed, [
    { start: 0, title: '第一章 函数' },
    { start: 192, title: '第二章 极限' },
  ])
  assert.deepEqual(parseDescriptionChapters('00:01 只有一条不算章节'), [])
  const official = normalizeChapters([{ from: 5, to: 10, content: '极限' }], parsed)
  assert.equal(official[0].source, 'bilibili')
  assert.equal(normalizeChapters([], parsed)[0].source, 'description')
})

test('subtitle normalization and quality assessment fall back on empty or poor tracks', () => {
  const body = { body: [{ from: 0, to: 1.5, content: ' 第一句：极限描述数列无限接近某个常数的趋势。  ' }, { from: 2, to: 4, content: '第二句：学习极限要理解任意给定的正数 ε。' }] }
  const segs = normalizeSubtitleBody(body, 4)
  assert.equal(segs[0].text, '第一句：极限描述数列无限接近某个常数的趋势。')
  assert.equal(assessSubtitle(segs, 4).usable, true)
  assert.equal(assessSubtitle([], 4).usable, false)
  const tiny = Array.from({ length: 20 }, (_, i) => ({ start: i * 0.1, end: i * 0.1 + 0.05, text: '嗯' }))
  const assessment = assessSubtitle(tiny, 1200)
  assert.equal(assessment.usable, false)
  assert.match(assessment.reason, /字幕/)
})

test('audio selection prefers the highest-bandwidth DASH stream', () => {
  const play = {
    dash: {
      audio: [
        { id: 30216, bandwidth: 64000, baseUrl: 'https://a/64' },
        { id: 30280, bandwidth: 192000, base_url: 'https://a/192', backupUrl: ['https://b/192'] },
      ],
    },
  }
  const selected = chooseAudioStream(play)
  assert.equal(selected.bandwidth, 192000)
  assert.deepEqual(selected.urls, ['https://a/192', 'https://b/192'])
  assert.equal(chooseAudioStream({}), null)
})

test('course aliases reuse existing folders only for obvious same-course abbreviations', () => {
  const existing = ['高等数学', '线性代数', 'Python 编程']
  assert.equal(canonicalizeCourseName('高数', existing), '高等数学')
  assert.equal(canonicalizeCourseName('线性代数', existing), '线性代数')
  assert.equal(canonicalizeCourseName('线代', existing), '线性代数')
  assert.equal(canonicalizeCourseName('高数（上）', existing), '高等数学')
  assert.equal(canonicalizeCourseName('概率论', existing), '概率论')
})

test('only folders containing our dated notes PDFs count as course folders', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bili-notes-test-'))
  try {
    mkdirSync(join(dir, '高等数学'))
    writeFileSync(join(dir, '高等数学', '极限_知识点总结_2026-12-27.pdf'), 'x')
    mkdirSync(join(dir, '普通代码'))
    writeFileSync(join(dir, '普通代码', 'README.md'), 'x')
    mkdirSync(join(dir, '.hidden'))
    writeFileSync(join(dir, '.hidden', 'x_知识点总结_2026-12-27.pdf'), 'x')
    assert.deepEqual(listCourseFolders(dir), ['高等数学'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('transcript chunking keeps complete timestamped lines and tracks covers', () => {
  const lines = makeTranscriptLines([{ page: 1, part: 'P1', duration: 100, segments: [
    { start: 0, end: 10, text: '第一句内容比较多一些' },
    { start: 10, end: 20, text: '第二句内容也比较多一些' },
    { start: 20, end: 30, text: '第三句内容同样比较多' },
  ] }])
  const chunks = chunkTranscriptLines(lines, 55)
  assert.ok(chunks.length >= 2)
  assert.equal(chunks[0].total, chunks.length)
  assert.ok(chunks.every((c) => c.text.includes('[')))
  assert.equal(chunks[0].start, 0)
  assert.ok(chunks.at(-1).end >= 20)
})

test('model JSON parsing tolerates code fences', () => {
  assert.deepEqual(parseFirstJson('```json\n{"courseType":"高等数学","confidence":0.9}\n```'), { courseType: '高等数学', confidence: 0.9 })
  assert.equal(parseFirstJson('not json'), null)
})

function sampleNotes() {
  const filler = '这是一段仅用于测试结构校验的说明文字，确保最终笔记不会被误判为异常简短。'.repeat(12)
  return `## 一、核心结论
本视频讲解了极限的定义与基本性质。

## 二、知识框架
- 函数与极限
  - 数列极限
  - 函数极限

## 三、详细知识点
### 数列极限
- 时间戳：00:01:20
- 定义：${filler}
- 原理 / 作用：描述数列无限接近某个常数的趋势。
- 关键条件：任意给定的正数 ε。
- 例子：1/n 趋于 0。
- 易错点：不要混淆“趋近”和“等于”。

## 四、重点总结
1. 极限描述无限趋近的趋势。
2. 先理解 ε-N 语言。
3. 计算前先判断类型。
4. 注意定义域。
5. 多回看原视频。

## 五、疑问与待确认
- 暂无
`
}

test('final notes normalization, validation, caveat insertion and summary extraction', () => {
  const md = normalizeFinalNotes('```markdown\n# 视频学习笔记\n\n' + sampleNotes() + '\n```')
  assert.ok(md.startsWith('## 一、核心结论'))
  assert.equal(validateNotesStructure(md), true)
  const withCaveat = ensureKnownCaveats(md, ['本视频没有官方字幕，文稿来自本机转写。'])
  assert.match(withCaveat, /本视频没有官方字幕，文稿来自本机转写。/)
  const sections = splitFinalSections(withCaveat)
  assert.match(sections.core, /极限/)
  assert.ok(sections.questions.some((q) => q.includes('官方字幕')))
  assert.throws(() => validateNotesStructure('## 一、核心结论\n太短'), /缺少必需章节/)
})

test('Markdown rendering supports KaTeX, keeps styles and strips active HTML', () => {
  const html = markdownToHtml('# 视频学习笔记\n\n- 视频标题：测试\n\n### 公式\n- $E=mc^2$\n- \\(a^2+b^2=c^2\\)\n\n$$\\int_0^1 x^2 dx = 1/3$$\n\n\\[\\sum_{i=1}^n i=\\frac{n(n+1)}2\\]\n\n<script>alert(1)</script>\n\n<p onclick="evil()">hello</p>')
  assert.match(html, /class="katex"/)
  assert.match(html, /katex-display/)
  assert.doesNotMatch(html, /<script|onclick=/)
  assert.ok((html.match(/class="katex"/g) || []).length >= 4)
  assert.ok(!html.includes('\\('), 'backslash-paren math should be consumed by KaTeX')
  assert.ok(!html.includes('\\['), 'backslash-bracket math should be consumed by KaTeX')
  const full = buildHtml('# 标题\n\n$x^2$')
  assert.match(full, /katex\.min\.css/)
  assert.match(full, /<main class="notes">/)
  assert.match(full, /<style>@page/)
})

test('summary stays at sentence boundaries and caveats dedupe whitespace variants', () => {
  const md = sampleNotes().replace('## 五、疑问与待确认\n- 暂无', '## 五、疑问与待确认\n- 本视频未取得可用官方字幕（B 站接口未返回）。文稿来自本地 Whisper 转写，可能有误。')
  const withCaveat = ensureKnownCaveats(md, ['本视频未取得可用官方字幕（B站接口未返回）。文稿来自本地 Whisper 转写，可能有误。'])
  assert.equal((withCaveat.match(/本地 Whisper/g) || []).length, 1)
  const longCore = md.replace(/## 一、核心结论[\s\S]*?## 二、/, '## 一、核心结论\n' + '第一句话是完整结论。'.repeat(10) + '这是第二句。'.repeat(15) + '\n\n## 二、')
  const summary = briefSummary(longCore)
  assert.ok(summary.length <= 220)
  assert.ok(summary.endsWith('。'))
  assert.ok(!summary.endsWith('…'))
})

test('truncated model output throws with partial text preserved', async () => {
  let seen
  const ctx = {
    llm: {
      async *stream(options) {
        seen = options
        yield { type: 'text-delta', text: '不完整的草稿正文' }
        yield { type: 'finish', reason: { kind: 'max-tokens' } }
      },
    },
  }
  await assert.rejects(
    () => callModelText(ctx, { provider: 'p', model: 'm' }, { system: 's', user: 'u', maxTokens: 10, reasoningEffort: 'low' }),
    (error) => error.code === 'llm_truncated' && error.partialText === '不完整的草稿正文',
  )
  assert.equal(seen.maxTokens, 10)
  assert.equal(seen.reasoningEffort, 'low')
})
