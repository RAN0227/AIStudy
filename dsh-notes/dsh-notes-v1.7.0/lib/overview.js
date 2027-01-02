import { dateStamp, escapeHtml, formatTimestamp, safeSegment } from './util.js'

const STATUS_LABELS = {
  completed: '已完成', failed: '失败', cancelled: '已取消', skipped: '已跳过', interrupted: '已中断', queued: '等待中', running: '运行中',
}

function statusLabel(status) { return STATUS_LABELS[status] || status || '未知' }

export function courseOverviewBaseName(courseName, date) {
  return `课程总览_${safeSegment(courseName || '未分类', { max: 50, fallback: '未分类' })}_${date}`
}

export function buildCourseOverviewMarkdown({ courseName, batchId, sourceUrl, date, items = [] }) {
  const lines = [
    `# 课程总览 · ${courseName || '未分类'}`, '',
    `- 生成日期：${date}`,
    `- 批次：${batchId}`,
    `- 来源链接：${sourceUrl || '（未知）'}`,
    `- 说明：本文件只汇总该批次各视频的真实状态与摘要，不合并各视频笔记，也不重新总结视频内容。`,
    '',
    '## 分P / 条目', '',
  ]
  for (const item of items) {
    lines.push(`### P${item.page} · ${item.title || '未命名视频'}`)
    lines.push('')
    lines.push(`- 状态：${statusLabel(item.status)}`)
    if (item.duration) lines.push(`- 时长：${formatTimestamp(item.duration)}`)
    if (item.status === 'completed') {
      lines.push(`- 摘要：${item.summary || '（无）'}`)
      lines.push(`- PDF：${item.pdfPath || '（未记录）'}`)
      if (item.revisionId) lines.push(`- 修订：${item.revisionId}`)
    } else if (item.status === 'failed') {
      lines.push(`- 原因：${item.error || item.detail || '处理失败'}`)
    } else if (item.status === 'skipped') {
      lines.push(`- 原因：${item.skipReason || '已跳过'}`)
    } else if (item.status === 'cancelled') {
      lines.push('- 原因：已取消')
    } else if (item.status === 'interrupted') {
      lines.push('- 原因：任务在运行中被中断，可回到课程中心继续批次。')
    }
    lines.push('')
  }
  return lines.join('\n')
}

export function buildCourseOverviewHtml({ courseName, batchId, sourceUrl, date, items = [] }) {
  const cards = items.map((item) => {
    const status = item.status || 'unknown'
    const details = []
    if (item.duration) details.push(`时长 ${formatTimestamp(item.duration)}`)
    if (item.revisionId && status === 'completed') details.push(`修订 ${escapeHtml(item.revisionId)}`)
    let body = ''
    if (status === 'completed') {
      body = `<p class="summary">${escapeHtml(item.summary || '（无摘要）')}</p><p class="path">${escapeHtml(item.pdfPath || '（未记录 PDF 路径）')}</p>`
    } else if (status === 'failed') {
      body = `<p class="reason">${escapeHtml(item.error || item.detail || '处理失败')}</p>`
    } else if (status === 'skipped') {
      body = `<p class="reason">${escapeHtml(item.skipReason || '已跳过')}</p>`
    } else if (status === 'interrupted') {
      body = '<p class="reason">任务在运行中被中断，可回到课程中心继续批次。</p>'
    } else if (status === 'cancelled') {
      body = '<p class="reason">已取消</p>'
    } else {
      body = `<p class="reason">${escapeHtml(item.error || item.detail || '尚未完成')}</p>`
    }
    return `<section class="item">
      <div class="item-head"><span class="page">P${Number(item.page) || '?'}</span><h2>${escapeHtml(item.title || '未命名视频')}</h2><span class="status ${escapeHtml(status)}">${escapeHtml(statusLabel(status))}</span></div>
      <div class="meta">${details.map((x) => `<span>${x}</span>`).join('')}</div>
      ${body}
    </section>`
  }).join('\n')
  const completed = items.filter((i) => i.status === 'completed').length
  const failed = items.filter((i) => i.status === 'failed').length
  const skipped = items.filter((i) => i.status === 'skipped').length
  const cancelled = items.filter((i) => ['cancelled', 'interrupted'].includes(i.status)).length
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>课程总览 · ${escapeHtml(courseName || '未分类')}</title>
<style>
  @page { size: A4; margin: 15mm 14mm 15mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #142b3c; font-family: "Microsoft YaHei", "Segoe UI", sans-serif; font-size: 10.5pt; line-height: 1.6; }
  header { border-bottom: 2px solid #0f766e; padding-bottom: 8mm; margin-bottom: 6mm; }
  .kick { color: #0f766e; letter-spacing: .08em; font-size: 8pt; font-weight: 700; }
  h1 { margin: 2mm 0 1.5mm; font-size: 23pt; }
  .lead { color: #52697b; font-size: 9.5pt; margin: 0; }
  .stats { display: grid; grid-template-columns: repeat(4,1fr); gap: 3mm; margin-bottom: 7mm; }
  .stat { border: 1px solid #d9e5ee; border-radius: 7px; padding: 3mm; background: #f7fbfd; }
  .stat b { display: block; font-size: 18pt; color: #0f766e; line-height: 1.1; }
  .stat span { font-size: 8.5pt; color: #60788a; }
  .item { border: 1px solid #dce7ef; border-radius: 7px; padding: 3.5mm 4mm; margin-bottom: 3mm; break-inside: avoid; }
  .item-head { display: flex; align-items: baseline; gap: 2.5mm; }
  .page { font-size: 8pt; color: #fff; background: #0f766e; border-radius: 4px; padding: .5mm 2mm; font-weight: 700; }
  .item h2 { font-size: 11.5pt; margin: 0; flex: 1; }
  .status { font-size: 8pt; border-radius: 99px; padding: .5mm 2.5mm; border: 1px solid currentColor; color: #5d7384; }
  .status.completed { color: #0f766e; } .status.failed { color: #b5421f; } .status.skipped, .status.cancelled, .status.interrupted { color: #91611b; }
  .meta { color: #71889a; font-size: 8.5pt; margin: 1mm 0 2mm; display: flex; gap: 4mm; }
  .summary { margin: 0 0 1.6mm; font-size: 9.5pt; }
  .path { margin: 0; font-size: 8pt; color: #60788a; font-family: Consolas, monospace; overflow-wrap: anywhere; }
  .reason { margin: 0; color: #8a4c25; font-size: 9pt; }
  footer { margin-top: 8mm; padding-top: 3mm; border-top: 1px solid #dbe5ee; color: #7d92a4; font-size: 8pt; }
</style></head>
<body>
<header>
  <div class="kick">DSH-NOTES · 课程总览</div>
  <h1>${escapeHtml(courseName || '未分类')}</h1>
  <p class="lead">批次 ${escapeHtml(batchId || '')} · 生成日期 ${escapeHtml(date || '')} · 来源 ${escapeHtml(sourceUrl || '（未知）')}</p>
</header>
<div class="stats">
  <div class="stat"><b>${items.length}</b><span>子项合计</span></div>
  <div class="stat"><b>${completed}</b><span>已完成（独立 PDF）</span></div>
  <div class="stat"><b>${failed}</b><span>失败</span></div>
  <div class="stat"><b>${skipped + cancelled}</b><span>跳过 / 取消 / 中断</span></div>
</div>
${cards || '<p>这个批次没有子项。</p>'}
<footer>本总览由 dsh-notes 本地生成，只汇总批次真实状态与摘要；单视频笔记保持独立，不合并、不覆盖。生成于 ${escapeHtml(dateStamp('Asia/Shanghai'))}。</footer>
</body></html>`
}
