window.__ModuleLoader__.load({
  id: 'dsh-notes',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React

    const NS = 'dsh-notes'
    const API_PREFIX = '/api/notes'
    const dict = {
      'nav': '学习笔记',
      'title': '学习笔记',
      'subtitle': '更稳、更方便：/note <视频链接> [存储地址] [文件名字]',
      'refresh': '刷新',
      'loading': '加载中…',
      'loadFailed': '读取失败：{error}',
      'health.title': '运行体检',
      'health.check': '重新检查',
      'health.loading': '正在检查 Python、ASR、yt-dlp、模型与浏览器…',
      'health.clean': '可以正常工作',
      'health.issues': '存在阻断项',
      'health.testWrite': '测试写入',
      'health.testWriteOk': '数据目录可写，测试文件已清理。',
      'config.title': '常用配置',
      'config.hint': '保存后写入插件数据目录，重启后仍生效。运行中的任务使用提交时的配置快照。',
      'config.outputDir': '默认保存根目录',
      'config.outputDirHint': '留空使用当前会话工作区；可填相对或绝对路径。',
      'config.timeZone': '日期与文件名时区',
      'config.asrModel': 'Whisper 模型',
      'config.asrLanguage': '转写语言',
      'config.asrComputeType': '计算精度',
      'config.asrAutoInstall': '首次自动准备运行库（ASR / 通用视频）',
      'config.autoKeyframes': '按需核对关键帧（B 站）',
      'config.maxKeyframes': '每次最多关键帧',
      'config.maxKeyframeDurationSec': '单P最长秒数（画面）',
      'config.frameMaxHeight': '关键帧最大高度',
      'config.provider': '整理模型 provider（可留空）',
      'config.model': '整理模型 model（可留空）',
      'config.advanced': '高级设置',
      'config.maxChunkChars': '长文稿分段字符数',
      'config.maxNotesTokens': '笔记最大输出 token',
      'config.pythonPath': 'Python 可执行文件（可留空）',
      'config.dataDir': '插件数据目录（只读）',
      'config.save': '保存配置',
      'config.saved': '设置已保存，只影响之后提交的任务。',
      'config.readonly': 'dataDir 只能通过 profile 配置修改。',
      'config.show': '显示',
      'config.hide': '隐藏',
      'tasks.title': '任务、生成记录与版本',
      'tasks.empty': '还没有任务记录。',
      'tasks.active': '进行中',
      'tasks.completed': '完成',
      'tasks.failed': '失败',
      'tasks.cancelled': '取消',
      'tasks.interrupted': '中断',
      'tasks.cancel': '取消任务',
      'tasks.retry': '重试',
      'tasks.proofread': '校对 / 重生成',
      'tasks.openProof': '校对 / 重生成后可在下方编辑文稿。',
      'tasks.noPdf': '尚未生成 PDF',
      'tasks.version': '版本',
      'tasks.progress': '进度',
      'tasks.closeProof': '关闭校对台',
      'proof.title': '转写校对与证据',
      'proof.loading': '正在读取原始文稿…',
      'proof.source': '原稿来源',
      'proof.revision': '当前修订',
      'proof.revisionOriginal': '原始文稿',
      'proof.originalWarning': '原始文稿不可变；保存修改会创建新的修订号，旧 PDF 永不被覆盖。',
      'proof.query': '查找（同时筛选段落）',
      'proof.replace': '替换为',
      'proof.replaceAll': '全部替换',
      'proof.undo': '撤销上次编辑',
      'proof.restore': '恢复原文',
      'proof.save': '保存修订',
      'proof.regenerate': '用修订稿重新生成',
      'proof.saved': '已保存修订 {id}。旧 PDF 未改动。',
      'proof.restored': '已把未保存的修改还原为原文；点击“保存修订”才会生成新修订。',
      'proof.needSave': '有未保存的修改，请先点击“保存修订”。',
      'proof.noChanges': '没有实际改动可保存。',
      'proof.noMatch': '没有找到可替换的文本。',
      'proof.discardConfirm': '有尚未保存的校对修改，确定放弃这些修改吗？',
      'proof.retryLoad': '重新载入文稿',
      'proof.more': '仅显示前 {shown} / {total} 段；用查找缩小范围。',
      'proof.modified': '已修改',
      'proof.rowHelp': '段号、时间戳与文本（只改文本，时间戳不变）。',
      'proof.noSegments': '没有可显示的段落。',
      'proof.regenSubmitted': '已提交新版本任务 {id}；旧 PDF 保持不变。',
      'proof.noRevision': '当前没有修订稿，可直接用当前原始文稿重新生成。',
      'action.ok': '操作完成。',
      'action.failed': '操作失败：{error}',
      'task.accepted': '已提交任务 {id}。',
      'task.cancelled': '已请求取消任务。',
      'task.note': '任务在后台运行；状态会在此自动刷新。',
    }
    const en = {
      'nav': 'Study notes', 'title': 'Study notes',
      'subtitle': 'What studied stays: /note <video URL> [destination folder] [file name]',
      'refresh': 'Refresh', 'loading': 'Loading…', 'loadFailed': 'Failed to load: {error}',
      'health.title': 'Health check', 'health.check': 'Check again', 'health.loading': 'Checking Python, ASR, yt-dlp, model and browser…',
      'health.clean': 'All blocking checks pass', 'health.issues': 'Blocking issue found', 'health.testWrite': 'Test write', 'health.testWriteOk': 'Data directory is writable; test file removed.',
      'config.title': 'Common settings', 'config.hint': 'Saved in plugin data and kept across restarts. Running tasks keep their submission-time snapshot.',
      'config.outputDir': 'Default output root', 'config.outputDirHint': 'Leave empty for the current session workspace.',
      'config.timeZone': 'Time zone for dates and filenames', 'config.asrModel': 'Whisper model', 'config.asrLanguage': 'Transcription language',
      'config.asrComputeType': 'Compute type', 'config.asrAutoInstall': 'Prepare runtime automatically on first use (ASR / generic video)',
      'config.autoKeyframes': 'Verify key frames on demand (Bilibili)', 'config.maxKeyframes': 'Max key frames', 'config.maxKeyframeDurationSec': 'Max seconds per part for frames',
      'config.frameMaxHeight': 'Frame max height', 'config.provider': 'Study model provider (optional)', 'config.model': 'Study model (optional)',
      'config.advanced': 'Advanced settings', 'config.maxChunkChars': 'Chunk size (characters)', 'config.maxNotesTokens': 'Max notes tokens',
      'config.pythonPath': 'Python executable (optional)', 'config.dataDir': 'Plugin data directory (read-only)', 'config.save': 'Save settings', 'config.saved': 'Settings saved; new submissions use them.',
      'config.readonly': 'dataDir can only be changed in the profile configuration.', 'config.show': 'Show', 'config.hide': 'Hide',
      'tasks.title': 'Tasks, generations and versions', 'tasks.empty': 'No tasks yet.', 'tasks.active': 'Active', 'tasks.completed': 'Completed', 'tasks.failed': 'Failed', 'tasks.cancelled': 'Cancelled', 'tasks.interrupted': 'Interrupted',
      'tasks.cancel': 'Cancel task', 'tasks.retry': 'Retry', 'tasks.proofread': 'Proofread / regenerate', 'tasks.openProof': 'Copyedit the transcript below.', 'tasks.noPdf': 'No PDF yet', 'tasks.version': 'Version', 'tasks.progress': 'Progress', 'tasks.closeProof': 'Close proofreader',
      'proof.title': 'Transcript proofreading and evidence', 'proof.loading': 'Loading original transcript…', 'proof.source': 'Original source', 'proof.revision': 'Active revision', 'proof.revisionOriginal': 'Original transcript',
      'proof.originalWarning': 'The original transcript is immutable. Saving creates a new revision; old PDFs are never overwritten.',
      'proof.noChanges': 'There are no actual edits to save.', 'proof.noMatch': 'No text matched the search.', 'proof.discardConfirm': 'You have unsaved proofreading changes. Discard them?', 'proof.retryLoad': 'Reload transcript',
      'proof.query': 'Find (also filters segments)', 'proof.replace': 'Replace with', 'proof.replaceAll': 'Replace all', 'proof.undo': 'Undo last edit', 'proof.restore': 'Restore original', 'proof.save': 'Save revision', 'proof.regenerate': 'Regenerate from revision', 'proof.saved': 'Saved revision {id}. Old PDFs are untouched.', 'proof.restored': 'Unsaved changes were restored to the original; click Save revision to persist.', 'proof.needSave': 'Save the revision before regenerating.', 'proof.more': 'Showing first {shown} of {total} segments; narrow it with Find.', 'proof.modified': 'Modified', 'proof.rowHelp': 'Segment number, timestamp and text (timestamps never change).', 'proof.noSegments': 'No segments to show.', 'proof.regenSubmitted': 'New generation task {id} submitted; old PDFs unchanged.', 'proof.noRevision': 'No revision yet; regeneration uses the current transcript.',
      'action.ok': 'Done.', 'action.failed': 'Action failed: {error}', 'task.accepted': 'Task {id} submitted.', 'task.cancelled': 'Cancellation requested.', 'task.note': 'Task runs in the background; status refreshes here.',
    }
    Object.assign(dict, {
      'course.open': '打开课程中心',
      'course.nav': '课程中心',
      'course.title': '课程中心',
      'course.kicker': '学习资产',
      'course.searchPlaceholder': '搜索课程、标题、知识点、摘要、标签…',
      'course.tab.courses': '课程',
      'course.tab.batch': '批量整理',
      'course.tab.review': '复习',
      'course.refresh': '刷新',
      'course.back': '返回',
      'course.loading': '正在加载课程中心…',
      'course.loadFailed': '读取失败：{error}',
      'course.stats.courses': '课程',
      'course.stats.notes': '已完成笔记',
      'course.stats.due': '待复习',
      'course.stats.recent': '最近学习',
      'course.recent.title': '最近学习',
      'course.recent.empty': '还没有打开过笔记。打开任意笔记后会出现在这里。',
      'course.due.title': '待复习',
      'course.due.open': '开始复习',
      'course.due.count': '今日到期 {count} 项',
      'course.unfinished.title': '未完成 / 可恢复',
      'course.unfinished.empty': '没有未完成任务。',
      'course.courses.title': '全部课程',
      'course.courses.empty': '还没有已完成的课程笔记。先用 /note 生成一份，或从批量整理开始。',
      'course.course.videos': '{count} 个视频',
      'course.course.versions': '{count} 个版本',
      'course.course.due': '待复习 {count}',
      'course.course.noFolder': '仅索引归属（不绑定文件夹）',
      'course.course.assets': '视频与笔记',
      'course.course.assetsEmpty': '这门课还没有已完成的笔记版本。',
      'course.course.openAsset': '打开笔记',
      'course.course.openPdf': '打开 PDF',
      'course.course.review': '复习本课程',
      'course.asset.tags': '标签',
      'course.asset.tagsEmpty': '暂无标签',
      'course.asset.addTag': '添加标签',
      'course.asset.saveTags': '保存标签',
      'course.asset.version': '版本',
      'course.asset.summary': '摘要',
      'course.asset.knowledge': '知识点与正文',
      'course.asset.noDoc': '这一版没有可解析的笔记正文（仍可查看 PDF 或校对）。',
      'course.asset.generate': '生成闪卡与自测',
      'course.asset.generating': '正在生成学习包，请稍候…',
      'course.asset.generated': '已生成学习包：{cards} 张闪卡、{quizzes} 道短测。',
      'course.asset.packs': '学习包',
      'course.asset.packsEmpty': '还没有学习包。生成后可以复习和导出。',
      'course.asset.packSummary': '{cards} 张卡 · {quizzes} 道题 · 到期 {due}',
      'course.asset.exportMd': '导出 Markdown',
      'course.asset.exportTsv': '导出 Anki TSV',
      'course.asset.review': '去复习',
      'course.asset.proof': '校对 / 重生成',
      'course.asset.closeProof': '收起校对',
      'course.asset.openPdf': '打开 PDF',
      'course.asset.noPdf': '未记录 PDF 路径',
      'course.asset.pdfMissing': 'PDF 文件缺失，原路径见上方',
      'course.asset.packFailed': '生成失败：{error}',
      'course.asset.searchResult': '搜索结果',
      'course.search.results': '搜索“{q}” · {count} 条结果',
      'course.search.empty': '没有找到匹配的笔记。',
      'course.search.hint': '按课程、标题、知识点或正文搜索',
      'course.unfinished.typeTask': '任务',
      'course.unfinished.typeBatch': '批次',
      'course.openBatch': '打开批量整理',
      'course.openReview': '打开复习',
      'course.asset.backToCourse': '返回课程',
      'course.asset.tagsHint': '输入标签后回车或点击添加；最多 10 个。',
      'course.asset.loading': '正在读取笔记…',
      'batch.title': '批量整理',
      'batch.subtitle': '一次选择分P / 系列条目，绑定一个课程文件夹；每个视频仍独立一份 PDF，课程总览单独成册。',
      'batch.url': '视频或合集链接',
      'batch.inspect': '读取分P',
      'batch.inspecting': '正在读取…',
      'batch.inspectFailed': '读取失败：{error}',
      'batch.source': '来源：{title} · 共 {total} 个分P',
      'batch.truncated': '只读取了前 {total} 个条目（可能还有更多）。',
      'batch.select': '选择分P',
      'batch.all': '全选',
      'batch.clear': '清空',
      'batch.rangePlaceholder': '范围，例如 1-12 或 1,3,5',
      'batch.applyRange': '按范围选择',
      'batch.target': '保存到课程文件夹',
      'batch.targetCustom': '自定义文件夹（相对工作区/输出根）',
      'batch.targetPlaceholder': '例如 C++编程 或 学习资料/期末',
      'batch.create': '创建批次',
      'batch.creating': '创建中…',
      'batch.created': '已创建批次 {id}。',
      'batch.createFailed': '创建失败：{error}',
      'batch.list': '批次记录',
      'batch.empty': '还没有批次。',
      'batch.pause': '暂停',
      'batch.resume': '继续',
      'batch.overviewGen': '重新生成课程总览',
      'batch.overviewOpen': '打开课程总览',
      'batch.overviewNone': '暂无课程总览',
      'batch.overviewPending': '正在生成课程总览…',
      'batch.overviewFailed': '课程总览生成失败',
      'batch.overviewReady': '课程总览已生成',
      'batch.overviewError': '总览失败：{error}',
      'batch.overviewDraft': '草稿：{path}',
      'batch.skip': '跳过',
      'batch.openPdf': '打开 PDF',
      'batch.itemReused': '复用已有版本',
      'batch.recordDeleted': '记录已删除',
      'batch.progress': '已完成 {done} / {total}',
      'batch.targetRequired': '请选择或填写课程文件夹。',
      'batch.pagesRequired': '请至少选择一个分P。',
      'batch.noSource': '请先读取链接并选择分P。',
      'batch.refresh': '刷新',
      'batch.actionFailed': '操作失败：{error}',
      'batch.status.completed': '已完成',
      'batch.status.partial': '部分完成',
      'batch.status.failed': '失败',
      'batch.status.cancelled': '已取消',
      'batch.status.running': '运行中',
      'batch.status.paused': '已暂停',
      'batch.status.queued': '等待中',
      'batch.item.completed': '已完成',
      'batch.item.failed': '失败',
      'batch.item.cancelled': '已取消',
      'batch.item.skipped': '已跳过',
      'batch.item.interrupted': '已中断',
      'batch.item.running': '运行中',
      'batch.item.queued': '等待中',
      'batch.overviewVersion': '第 {version} 版',
      'records.title': '生成记录与版本',
      'records.subtitle': '筛选、回收站、彻底删除与归属课程调整；默认不移动、不删除 PDF。',
      'records.refresh': '刷新',
      'records.status': '状态',
      'records.status.all': '全部',
      'records.status.trash': '回收站',
      'records.status.active': '进行中',
      'records.course': '课程',
      'records.course.all': '全部课程',
      'records.group': '分组',
      'records.group.none': '不分组',
      'records.group.course': '按课程',
      'records.group.date': '按日期',
      'records.group.status': '按状态',
      'records.time': '时间',
      'records.time.all': '全部时间',
      'records.time.7': '最近 7 天',
      'records.time.30': '最近 30 天',
      'records.searchPlaceholder': '搜索标题 / 任务号 / 路径',
      'records.search': '搜索',
      'records.empty': '没有匹配的记录。',
      'records.loading': '加载记录…',
      'records.selected': '已选 {count} 条',
      'records.reassign': '更改归属',
      'records.softDelete': '移入回收站',
      'records.restore': '恢复',
      'records.purge': '彻底删除…',
      'records.proofread': '校对',
      'records.retry': '重试',
      'records.cancel': '取消任务',
      'records.openPdf': '打开 PDF',
      'records.version': '版本',
      'records.originalCourse': '原始课程',
      'records.currentCourse': '当前归属',
      'records.reassigned': '已调整',
      'records.deletedAt': '已移入回收站',
      'records.page': '第 {page} / {pages} 页',
      'records.prev': '上一页',
      'records.next': '下一页',
      'records.confirmSoft': '确定将选中的 {count} 条记录移入回收站吗？PDF 和缓存不会被删除。',
      'records.confirmRestore': '确定恢复选中的 {count} 条记录吗？',
      'records.softDeleted': '已移入回收站 {count} 条。',
      'records.restored': '已恢复 {count} 条。',
      'records.partial': '部分成功：{ok} 成功，{failed} 失败。',
      'records.actionFailed': '操作失败：{error}',
      'records.reassignTitle': '更改归属课程',
      'records.reassignHint': '只改课程中心里的归属，不移动 PDF，也不修改任务原始课程。',
      'records.targetCourse': '目标课程',
      'records.newCoursePlaceholder': '或新建课程名称',
      'records.apply': '应用',
      'records.cancelBtn': '取消',
      'records.purgeTitle': '彻底删除 {count} 条记录',
      'records.purgeHint': '不可恢复。默认只移除记录、索引与关联学习包，保留 PDF 和磁盘文件。',
      'records.purgePluginData': '同时清理该记录独有的插件数据（草稿/笔记正文等；共享转写缓存按引用保留）',
      'records.purgePdf': '同时删除记录中的 PDF（需通过路径与 sha256 校验；默认不勾选）',
      'records.purgeConfirm': '确认彻底删除',
      'records.purgeDone': '已彻底删除 {count} 条。',
      'records.busy': '处理中…',
      'records.trashBadge': '回收站',
      'records.activeBadge': '进行中',
      'records.noCourse': '未分类',
      'records.purgeFailed': '删除失败：{error}',
      'records.searchHint': '搜索',
      'records.tip': '提示：在“回收站”筛选中可以恢复；彻底删除才会释放记录。',
      'config.autoStudyCards': '笔记完成后自动生成闪卡与自测（默认关闭）',
    })
    Object.assign(en, {
      'course.open': 'Open course center',
      'course.nav': 'Course center',
      'course.title': 'Course center',
      'course.kicker': 'Learning assets',
      'course.searchPlaceholder': 'Search courses, titles, topics, summaries, tags…',
      'course.tab.courses': 'Courses',
      'course.tab.batch': 'Batch',
      'course.tab.review': 'Review',
      'course.refresh': 'Refresh',
      'course.back': 'Back',
      'course.loading': 'Loading course center…',
      'course.loadFailed': 'Failed to load: {error}',
      'course.stats.courses': 'Courses',
      'course.stats.notes': 'Completed notes',
      'course.stats.due': 'Due',
      'course.stats.recent': 'Recent',
      'course.recent.title': 'Recently studied',
      'course.recent.empty': 'No opened notes yet. Open a note and it will appear here.',
      'course.due.title': 'Due for review',
      'course.due.open': 'Start review',
      'course.due.count': '{count} due today',
      'course.unfinished.title': 'Unfinished / recoverable',
      'course.unfinished.empty': 'Nothing unfinished.',
      'course.courses.title': 'All courses',
      'course.courses.empty': 'No completed course notes yet. Use /note or start a batch.',
      'course.course.videos': '{count} videos',
      'course.course.versions': '{count} versions',
      'course.course.due': '{count} due',
      'course.course.noFolder': 'Index-only assignment (no folder)',
      'course.course.assets': 'Videos and notes',
      'course.course.assetsEmpty': 'This course has no completed note versions yet.',
      'course.course.openAsset': 'Open note',
      'course.course.openPdf': 'Open PDF',
      'course.course.review': 'Review this course',
      'course.asset.tags': 'Tags',
      'course.asset.tagsEmpty': 'No tags',
      'course.asset.addTag': 'Add tag',
      'course.asset.saveTags': 'Save tags',
      'course.asset.version': 'Version',
      'course.asset.summary': 'Summary',
      'course.asset.knowledge': 'Topics and note body',
      'course.asset.noDoc': 'This version has no parseable note body (the PDF or proofreader may still be available).',
      'course.asset.generate': 'Generate flashcards and quiz',
      'course.asset.generating': 'Generating study pack…',
      'course.asset.generated': 'Study pack created: {cards} cards, {quizzes} quiz questions.',
      'course.asset.packs': 'Study packs',
      'course.asset.packsEmpty': 'No study packs yet. Generate one to review and export.',
      'course.asset.packSummary': '{cards} cards · {quizzes} questions · {due} due',
      'course.asset.exportMd': 'Export Markdown',
      'course.asset.exportTsv': 'Export Anki TSV',
      'course.asset.review': 'Review',
      'course.asset.proof': 'Proofread / regenerate',
      'course.asset.closeProof': 'Close proofreader',
      'course.asset.openPdf': 'Open PDF',
      'course.asset.noPdf': 'No recorded PDF path',
      'course.asset.pdfMissing': 'PDF file is missing; the recorded path is shown above',
      'course.asset.packFailed': 'Generation failed: {error}',
      'course.asset.searchResult': 'Search results',
      'course.search.results': 'Search “{q}” · {count} results',
      'course.search.empty': 'No matching notes.',
      'course.search.hint': 'Search by course, title, topic or note body',
      'course.unfinished.typeTask': 'Task',
      'course.unfinished.typeBatch': 'Batch',
      'course.openBatch': 'Open batch tab',
      'course.openReview': 'Open review',
      'course.asset.backToCourse': 'Back to course',
      'course.asset.tagsHint': 'Press Enter or click Add; up to 10 tags.',
      'course.asset.loading': 'Loading note…',
      'batch.title': 'Batch organize',
      'batch.subtitle': 'Select P ranges or playlist items, bind one course folder; every video remains a separate PDF and the course overview is a separate booklet.',
      'batch.url': 'Video or collection URL',
      'batch.inspect': 'Read parts',
      'batch.inspecting': 'Reading…',
      'batch.inspectFailed': 'Read failed: {error}',
      'batch.source': 'Source: {title} · {total} parts',
      'batch.truncated': 'Only the first {total} items were read (there may be more).',
      'batch.select': 'Select parts',
      'batch.all': 'All',
      'batch.clear': 'Clear',
      'batch.rangePlaceholder': 'Range, e.g. 1-12 or 1,3,5',
      'batch.applyRange': 'Select range',
      'batch.target': 'Save to course folder',
      'batch.targetCustom': 'Custom folder (relative to workspace/output root)',
      'batch.targetPlaceholder': 'e.g. C++ or Study/Final',
      'batch.create': 'Create batch',
      'batch.creating': 'Creating…',
      'batch.created': 'Batch {id} created.',
      'batch.createFailed': 'Create failed: {error}',
      'batch.list': 'Batches',
      'batch.empty': 'No batches yet.',
      'batch.pause': 'Pause',
      'batch.resume': 'Resume',
      'batch.overviewGen': 'Regenerate course overview',
      'batch.overviewOpen': 'Open course overview',
      'batch.overviewNone': 'No overview yet',
      'batch.overviewPending': 'Generating course overview…',
      'batch.overviewFailed': 'Course overview failed',
      'batch.overviewReady': 'Course overview ready',
      'batch.overviewError': 'Overview failed: {error}',
      'batch.overviewDraft': 'Draft: {path}',
      'batch.skip': 'Skip',
      'batch.openPdf': 'Open PDF',
      'batch.itemReused': 'Reused existing version',
      'batch.recordDeleted': 'Record deleted',
      'batch.progress': 'Completed {done} / {total}',
      'batch.targetRequired': 'Choose or enter a course folder.',
      'batch.pagesRequired': 'Select at least one part.',
      'batch.noSource': 'Read a link and select parts first.',
      'batch.refresh': 'Refresh',
      'batch.actionFailed': 'Action failed: {error}',
      'batch.status.completed': 'Completed',
      'batch.status.partial': 'Partial',
      'batch.status.failed': 'Failed',
      'batch.status.cancelled': 'Cancelled',
      'batch.status.running': 'Running',
      'batch.status.paused': 'Paused',
      'batch.status.queued': 'Queued',
      'batch.item.completed': 'Completed',
      'batch.item.failed': 'Failed',
      'batch.item.cancelled': 'Cancelled',
      'batch.item.skipped': 'Skipped',
      'batch.item.interrupted': 'Interrupted',
      'batch.item.running': 'Running',
      'batch.item.queued': 'Queued',
      'batch.overviewVersion': 'Version {version}',
      'records.title': 'Generation records and versions',
      'records.subtitle': 'Filter, recycle bin, permanent deletion and course reassignment; PDFs are kept by default.',
      'records.refresh': 'Refresh',
      'records.status': 'Status',
      'records.status.all': 'All',
      'records.status.trash': 'Recycle bin',
      'records.status.active': 'Active',
      'records.course': 'Course',
      'records.course.all': 'All courses',
      'records.group': 'Group',
      'records.group.none': 'None',
      'records.group.course': 'By course',
      'records.group.date': 'By date',
      'records.group.status': 'By status',
      'records.time': 'Time',
      'records.time.all': 'All time',
      'records.time.7': 'Last 7 days',
      'records.time.30': 'Last 30 days',
      'records.searchPlaceholder': 'Search title / task id / path',
      'records.search': 'Search',
      'records.empty': 'No matching records.',
      'records.loading': 'Loading records…',
      'records.selected': '{count} selected',
      'records.reassign': 'Reassign',
      'records.softDelete': 'Move to recycle bin',
      'records.restore': 'Restore',
      'records.purge': 'Delete permanently…',
      'records.proofread': 'Proofread',
      'records.retry': 'Retry',
      'records.cancel': 'Cancel task',
      'records.openPdf': 'Open PDF',
      'records.version': 'Version',
      'records.originalCourse': 'Original course',
      'records.currentCourse': 'Current assignment',
      'records.reassigned': 'Adjusted',
      'records.deletedAt': 'In recycle bin',
      'records.page': 'Page {page} / {pages}',
      'records.prev': 'Previous',
      'records.next': 'Next',
      'records.confirmSoft': 'Move {count} selected records to the recycle bin? PDFs and caches are kept.',
      'records.confirmRestore': 'Restore {count} selected records?',
      'records.softDeleted': '{count} records moved to the recycle bin.',
      'records.restored': '{count} records restored.',
      'records.partial': 'Partial result: {ok} succeeded, {failed} failed.',
      'records.actionFailed': 'Action failed: {error}',
      'records.reassignTitle': 'Change assigned course',
      'records.reassignHint': 'Only changes the course center assignment; PDFs and the original task result stay untouched.',
      'records.targetCourse': 'Target course',
      'records.newCoursePlaceholder': 'or enter a new course name',
      'records.apply': 'Apply',
      'records.cancelBtn': 'Cancel',
      'records.purgeTitle': 'Permanently delete {count} records',
      'records.purgeHint': 'This cannot be undone. By default only records, indexes and linked study packs are removed; PDFs and disk files are kept.',
      'records.purgePluginData': 'Also remove plugin data unique to these records (drafts/note docs; shared transcript caches follow references)',
      'records.purgePdf': 'Also delete the recorded PDFs (verified by path and sha256; unchecked by default)',
      'records.purgeConfirm': 'Delete permanently',
      'records.purgeDone': '{count} records permanently deleted.',
      'records.busy': 'Working…',
      'records.trashBadge': 'Recycle bin',
      'records.activeBadge': 'Active',
      'records.noCourse': 'Uncategorized',
      'records.purgeFailed': 'Deletion failed: {error}',
      'records.searchHint': 'Search',
      'records.tip': 'Tip: switch the status filter to Recycle bin to restore; only permanent deletion releases the record.',
      'config.autoStudyCards': 'Generate flashcards and quiz automatically after a note completes (off by default)',
    })
    Object.assign(dict, {
      'review.again': '忘记', 'review.hard': '困难', 'review.good': '记得', 'review.easy': '简单',
      'review.show': '显示答案', 'review.next': '下一题', 'review.empty': '今天没有到期的复习项。',
      'review.quiz': '短测', 'review.card': '闪卡', 'review.correct': '回答正确', 'review.wrong': '回答错误',
      'review.answer': '正确答案', 'review.explanation': '解析',
    })
    Object.assign(en, {
      'review.again': 'Again', 'review.hard': 'Hard', 'review.good': 'Good', 'review.easy': 'Easy',
      'review.show': 'Show answer', 'review.next': 'Next', 'review.empty': 'Nothing is due right now.',
      'review.quiz': 'Quiz', 'review.card': 'Flashcard', 'review.correct': 'Correct', 'review.wrong': 'Incorrect',
      'review.answer': 'Correct answer', 'review.explanation': 'Explanation',
    })
    const CSS = [
      '.bn-page{display:flex;flex-direction:column;gap:16px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55;padding-bottom:32px}',
      '.bn-page,.bn-page *{box-sizing:border-box}',
      '.bn-head h2{margin:0;font-size:20px;font-weight:600}.bn-head p{margin:4px 0 0;color:var(--dsw-alias-label-secondary)}',
      '.bn-card{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:14px 16px;background:var(--dsw-alias-bg-layer-1)}',
      '.bn-card h3{margin:0 0 8px;font-size:15px;font-weight:600}.bn-sub{color:var(--dsw-alias-label-secondary);font-size:12px}',
      '.bn-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.bn-row.between{justify-content:space-between}.bn-muted{color:var(--dsw-alias-label-secondary)}',
      '.bn-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:6px;padding:5px 10px;font:inherit;cursor:pointer}',
      '.bn-btn:hover{background:var(--dsw-alias-bg-overlay)}.bn-btn:disabled{opacity:.5;cursor:not-allowed}.bn-btn.primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base)}',
      '.bn-btn.danger{color:var(--dsw-alias-state-error-primary)}.bn-btn.small{padding:3px 8px;font-size:12px}',
      '.bn-input,.bn-select,.bn-textarea{width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;padding:5px 8px;outline:none}',
      '.bn-input:focus,.bn-select:focus,.bn-textarea:focus{border-color:var(--dsw-alias-brand-primary)}',
      '.bn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px}@media(max-width:640px){.bn-grid{grid-template-columns:1fr}}',
      '.bn-field{display:flex;flex-direction:column;gap:4px;min-width:0}.bn-field>span{font-size:12px;color:var(--dsw-alias-label-secondary)}.bn-field small{font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.bn-check{display:flex;align-items:center;gap:6px;font-size:12px;min-height:30px}',
      '.bn-checks{display:flex;flex-direction:column;gap:6px}.bn-check-row{display:flex;gap:8px;align-items:flex-start;padding:6px 8px;border-radius:6px;background:var(--dsw-alias-bg-layer-2)}',
      '.bn-dot{font-weight:700;width:16px;flex:none}.bn-dot.ok{color:var(--dsw-alias-state-success-primary)}.bn-dot.fail{color:var(--dsw-alias-state-error-primary)}.bn-dot.warn{color:var(--dsw-alias-state-warn-primary)}.bn-dot.info{color:var(--dsw-alias-label-secondary)}',
      '.bn-check-body{min-width:0;flex:1}.bn-check-body strong{font-weight:600}.bn-check-body p{margin:2px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.bn-task{border-top:1px solid var(--dsw-alias-border-l1);padding:10px 0 8px;display:flex;flex-direction:column;gap:4px}.bn-task:first-of-type{border-top:0}',
      '.bn-task-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.bn-task-id{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.bn-badge{font-size:11px;border-radius:999px;padding:1px 7px;border:1px solid currentColor}.bn-badge.running,.bn-badge.queued,.bn-badge.cancelling{color:var(--dsw-alias-brand-primary)}.bn-badge.completed{color:var(--dsw-alias-state-success-primary)}.bn-badge.failed{color:var(--dsw-alias-state-error-primary)}.bn-badge.cancelled,.bn-badge.interrupted{color:var(--dsw-alias-state-warn-primary)}',
      '.bn-result{font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}.bn-result code{font-family:ui-monospace,Consolas,monospace;font-size:11px}',
      '.bn-progress{height:4px;border-radius:2px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}.bn-progress>span{display:block;height:100%;background:var(--dsw-alias-brand-primary)}',
      '.bn-msg{font-size:12px;border-radius:6px;padding:6px 8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}.bn-msg.error{color:var(--dsw-alias-state-error-primary)}',
      '.bn-proof{border-color:var(--dsw-alias-brand-primary);display:flex;flex-direction:column;gap:10px}.bn-proof .bn-row.end{justify-content:flex-end}',
      '.bn-seg{display:grid;grid-template-columns:64px 88px minmax(0,1fr);gap:8px;align-items:start;padding:7px 0;border-top:1px solid var(--dsw-alias-border-l1)}.bn-seg:first-of-type{border-top:0}',
      '.bn-seg .bn-num{font-size:12px;color:var(--dsw-alias-label-secondary);padding-top:5px}.bn-seg .bn-time{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:var(--dsw-alias-label-secondary);padding-top:5px}',
      '.bn-seg.modified .bn-textarea{border-color:var(--dsw-alias-state-warn-primary)}.bn-seg .bn-seg-note{font-size:11px;color:var(--dsw-alias-state-warn-primary);margin-top:2px}',
      '.bn-filter{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:8px;align-items:end}@media(max-width:640px){.bn-filter{grid-template-columns:1fr}.bn-seg{grid-template-columns:52px minmax(0,1fr)}.bn-seg .bn-time{grid-column:2}.bn-seg .bn-textarea{grid-column:2}}',
      '.bn-list-scroll{max-height:520px;overflow:auto;padding-right:4px}',
      '.bn-empty{font-size:12px;color:var(--dsw-alias-label-secondary);padding:6px 0}',
      'details.bn-more>summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px;margin:8px 0}',
      '.bn-course-page{display:flex;flex-direction:column;gap:14px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55;padding:18px 20px 40px;max-width:1180px;margin:0 auto;width:100%}',
      '.bn-course-page *{box-sizing:border-box}',
      '.bn-course-top{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.bn-course-kicker{font-size:10px;letter-spacing:.12em;color:var(--dsw-alias-brand-primary);font-weight:700;text-transform:uppercase}',
      '.bn-course-title{margin:2px 0 0;font-size:22px;font-weight:650}.bn-course-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.bn-course-search{width:290px;max-width:52vw}',
      '.bn-tab{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:6px;padding:6px 13px;font:inherit;cursor:pointer}.bn-tab.active{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-weight:600}',
      '.bn-course-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}@media(max-width:760px){.bn-course-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '.bn-stat{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:11px 13px;background:var(--dsw-alias-bg-layer-1)}.bn-stat b{display:block;font-size:22px;line-height:1.15;color:var(--dsw-alias-brand-primary)}.bn-stat span{font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.bn-section{display:flex;flex-direction:column;gap:9px}.bn-section-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.bn-section-head h3{margin:0;font-size:15px;font-weight:600}',
      '.bn-home-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:14px}@media(max-width:900px){.bn-home-grid{grid-template-columns:1fr}}',
      '.bn-course-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}@media(max-width:900px){.bn-course-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.bn-course-grid{grid-template-columns:1fr}}',
      '.bn-course-card{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:12px 14px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:5px}.bn-course-card:hover{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}.bn-course-card h3{margin:0;font-size:14px;font-weight:600}.bn-course-card .folder{font-size:11px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.bn-recent-list{display:flex;flex-direction:column;gap:6px}.bn-recent-item{appearance:none;font:inherit;text-align:left;color:inherit;cursor:pointer;border:0;background:var(--dsw-alias-bg-layer-2);border-radius:7px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}.bn-recent-item:hover{background:var(--dsw-alias-bg-overlay)}.bn-recent-item b{font-size:13px;font-weight:600}.bn-recent-item span{font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.bn-unfinished-item{display:flex;align-items:center;gap:8px;border-radius:7px;background:var(--dsw-alias-bg-layer-2);padding:7px 9px;font-size:12px}.bn-unfinished-item .grow{flex:1;min-width:0;overflow-wrap:anywhere}',
      '.bn-search-results{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:12px 14px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:8px}.bn-search-hit{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;border:0;border-bottom:1px solid var(--dsw-alias-border-l1);background:transparent;padding:8px 0;display:flex;flex-direction:column;gap:3px}.bn-search-hit:last-child{border-bottom:0}.bn-search-hit b{font-size:13px}.bn-search-hit .snippet{font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}.bn-search-hit .path{font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.bn-asset-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}.bn-asset-head h2{margin:0;font-size:20px}.bn-asset-meta{font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.bn-asset-actions{display:flex;gap:7px;flex-wrap:wrap}.bn-chip-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.bn-chip{display:inline-flex;align-items:center;gap:4px;font-size:12px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:99px;padding:2px 8px}.bn-chip button{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;padding:0;line-height:1}',
      '.bn-note-blocks{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:12px 16px;background:var(--dsw-alias-bg-layer-1);max-height:620px;overflow:auto}.bn-block{padding:5px 0}.bn-block.heading{padding-top:10px}.bn-block.heading h4{margin:0;font-size:14px;font-weight:600}.bn-block p{margin:0;font-size:13px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}.bn-block.list p{padding-left:8px;border-left:2px solid var(--dsw-alias-border-l2)}.bn-block.meta p{font-size:11px;color:var(--dsw-alias-label-secondary)}.bn-block mark{background:rgba(250,204,21,.35);color:inherit;border-radius:2px}',
      '.bn-pack{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:12px}.bn-pack:last-child{border-bottom:0}.bn-pack .grow{flex:1;min-width:0}',
      '.bn-study-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:18px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:10px;max-width:760px}.bn-study-front{font-size:17px;font-weight:600;line-height:1.55}.bn-study-answer{background:var(--dsw-alias-bg-layer-2);border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.6}.bn-study-evidence{background:rgba(245,158,11,.12);border-radius:8px;padding:8px 10px;font-size:12px;line-height:1.55}.bn-study-evidence a{color:var(--dsw-alias-brand-primary);cursor:pointer}.bn-ratings{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.bn-rating{appearance:none;font:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-layer-2);padding:7px 4px;font-size:12px}.bn-rating.again{color:var(--dsw-alias-state-error-primary)}.bn-rating.good{color:var(--dsw-alias-state-success-primary)}.bn-rating:disabled{opacity:.5;cursor:not-allowed}',
      '.bn-option{appearance:none;text-align:left;font:inherit;color:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-layer-2);padding:9px 11px;font-size:13px}.bn-option:hover{border-color:var(--dsw-alias-brand-primary)}.bn-option.correct{border-color:var(--dsw-alias-state-success-primary);background:rgba(16,185,129,.1)}.bn-option.wrong{border-color:var(--dsw-alias-state-error-primary);background:rgba(239,68,68,.08)}',
      '.bn-batch-grid{display:grid;grid-template-columns:minmax(0,1.02fr) minmax(0,.98fr);gap:14px}@media(max-width:960px){.bn-batch-grid{grid-template-columns:1fr}}',
      '.bn-batch-panel{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:13px 15px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:9px}',
      '.bn-batch-pages{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;max-height:230px;overflow:auto;padding:2px}',
      '.bn-page-check{display:flex;align-items:center;gap:5px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:5px 7px;font-size:11px;cursor:pointer;background:var(--dsw-alias-bg-layer-2)}.bn-page-check.on{border-color:var(--dsw-alias-brand-primary);background:rgba(20,184,166,.1)}.bn-page-check input{margin:0}',
      '.bn-batch-card{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:12px 14px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:8px}.bn-batch-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}.bn-batch-item-row{display:grid;grid-template-columns:42px minmax(0,1fr) 86px auto;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px}@media(max-width:640px){.bn-batch-item-row{grid-template-columns:38px minmax(0,1fr) auto}.bn-batch-item-row .batch-summary{grid-column:2 / -1}}',
      '.bn-rec-toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.bn-rec-toolbar select,.bn-rec-toolbar input{width:auto;min-width:112px}.bn-rec-search{min-width:200px}',
      '.bn-rec-row{display:grid;grid-template-columns:22px minmax(0,1fr);gap:2px 8px;align-items:start;padding:10px 4px;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px}.bn-rec-row>input{grid-column:1;grid-row:1 / span 4;margin-top:3px}.bn-rec-row>div{grid-column:2;min-width:0}.bn-rec-row .title{font-weight:600;overflow-wrap:anywhere}.bn-rec-row .meta{font-size:11px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}.bn-rec-row .record-actions{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-start}',
      '.bn-rec-group-head{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);padding:11px 0 4px;border-top:1px solid var(--dsw-alias-border-l1)}.bn-rec-group-head:first-child{border-top:0;padding-top:0}',
      '.bn-modal-backdrop{position:fixed;inset:0;background:rgba(5,18,30,.38);z-index:70;display:flex;align-items:center;justify-content:center;padding:20px}.bn-modal{width:min(520px,100%);max-height:85vh;overflow:auto;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:18px 20px;box-shadow:0 20px 60px rgba(0,0,0,.28);display:flex;flex-direction:column;gap:10px}.bn-modal h3{margin:0;font-size:16px}.bn-modal .actions{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}',
      '.bn-mono{font-family:ui-monospace,Consolas,monospace;font-size:11px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.bn-progress-bar{height:5px;border-radius:3px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}.bn-progress-bar span{display:block;height:100%;background:var(--dsw-alias-brand-primary)}',
      '.bn-evidence-link{color:var(--dsw-alias-brand-primary);text-decoration:none;cursor:pointer}',
    ].join('\n')

    const API_BASE = (() => {
      try {
        const url = new URL(document.baseURI)
        const prefix = (url.protocol === 'http:' || url.protocol === 'https:') ? url.pathname.replace(/\/+$/, '') : ''
        return prefix + API_PREFIX
      } catch { return API_PREFIX }
    })()

    async function api(path, options = {}) {
      const headers = { ...(options.headers || {}) }
      let body
      if (options.body !== undefined) {
        headers['content-type'] = 'application/json'
        headers['x-dsh-notes'] = '1'
        body = JSON.stringify(options.body)
      }
      let response
      try { response = await fetch(API_BASE + path, { method: options.method || 'GET', headers, body }) }
      catch (error) { throw new Error('无法连接插件设置接口：' + (error?.message || error)) }
      let payload
      const type = response.headers.get('content-type') || ''
      if (type.includes('json')) payload = await response.json().catch(() => null)
      else payload = await response.text().catch(() => '')
      if (!response.ok || payload?.ok === false) throw new Error(payload?.error || `HTTP ${response.status}`)
      return payload
    }

    function fmtTime(seconds) {
      const total = Math.max(0, Math.floor(Number(seconds) || 0))
      return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60].map((n) => String(n).padStart(2, '0')).join(':')
    }

    function fmtDateTime(value) {
      if (!value) return '—'
      try { return new Date(value).toLocaleString('zh-CN', { hour12: false }) } catch { return value }
    }

    function statusLabel(t, status) {
      if (['queued', 'running', 'cancelling'].includes(status)) return t('tasks.active')
      return t('tasks.' + status) || status
    }

    function configToDraft(config) {
      const text = (value) => value === null || value === undefined ? '' : String(value)
      return {
        outputDir: text(config.outputDir), timeZone: text(config.timeZone), asrModel: text(config.asrModel),
        asrLanguage: text(config.asrLanguage), asrComputeType: text(config.asrComputeType),
        asrAutoInstall: !!config.asrAutoInstall, autoKeyframes: !!config.autoKeyframes, autoStudyCards: !!config.autoStudyCards,
        maxKeyframes: text(config.maxKeyframes), maxKeyframeDurationSec: text(config.maxKeyframeDurationSec),
        frameMaxHeight: text(config.frameMaxHeight), provider: text(config.provider), model: text(config.model),
        maxChunkChars: text(config.maxChunkChars), maxNotesTokens: text(config.maxNotesTokens), pythonPath: text(config.pythonPath),
      }
    }

    function draftToPatch(draft) {
      const keepString = (value) => String(value ?? '').trim()
      const nullable = (value) => keepString(value) === '' ? null : keepString(value)
      const number = (value, key) => {
        const n = Number(keepString(value))
        if (!Number.isFinite(n) || n <= 0) throw new Error(`“${key}” 必须是正数`)
        return n
      }
      return {
        outputDir: nullable(draft.outputDir), timeZone: keepString(draft.timeZone), asrModel: keepString(draft.asrModel),
        asrLanguage: keepString(draft.asrLanguage), asrComputeType: keepString(draft.asrComputeType),
        asrAutoInstall: !!draft.asrAutoInstall, autoKeyframes: !!draft.autoKeyframes, autoStudyCards: !!draft.autoStudyCards,
        maxKeyframes: number(draft.maxKeyframes, 'maxKeyframes'), maxKeyframeDurationSec: number(draft.maxKeyframeDurationSec, 'maxKeyframeDurationSec'),
        frameMaxHeight: number(draft.frameMaxHeight, 'frameMaxHeight'), provider: nullable(draft.provider), model: nullable(draft.model),
        maxChunkChars: number(draft.maxChunkChars, 'maxChunkChars'), maxNotesTokens: number(draft.maxNotesTokens, 'maxNotesTokens'),
        pythonPath: nullable(draft.pythonPath),
      }
    }

    function hasProofEdits(transcript, edits) {
      if (!transcript?.activeSegments) return false
      return Object.entries(edits).some(([key, text]) => text !== transcript.activeSegments[Number(key)]?.text)
    }

    function Field(props) {
      return h('label', { className: 'bn-field' },
        h('span', null, props.label),
        props.children,
        props.help ? h('small', null, props.help) : null)
    }

    function BiliSettingsPage(props) {
      const { t, close, openCourseCenter } = props
      const [overview, setOverview] = useState(null)
      const [overviewError, setOverviewError] = useState('')
      const [overviewLoading, setOverviewLoading] = useState(true)
      const [health, setHealth] = useState(null)
      const [healthError, setHealthError] = useState('')
      const [healthLoading, setHealthLoading] = useState(false)
      const [draft, setDraft] = useState(null)
      const [configDirty, setConfigDirty] = useState(false)
      const dirtyRef = useRef(false)
      const [message, setMessage] = useState(null)
      const [busy, setBusy] = useState('')
      const [selectedId, setSelectedId] = useState(null)
      const [proof, setProof] = useState(null)
      const [proofError, setProofError] = useState('')
      const [proofLoading, setProofLoading] = useState(false)
      const [edits, setEdits] = useState({})
      const [history, setHistory] = useState([])
      const [query, setQuery] = useState('')
      const [replacement, setReplacement] = useState('')
      const [revisionChoice, setRevisionChoice] = useState('')
      const proofRequestRef = useRef(0)
      const transcriptReadyRef = useRef(false)

      useEffect(() => { dirtyRef.current = configDirty }, [configDirty])

      const refresh = useCallback(async () => {
        try {
          const data = await api('/overview')
          setOverview(data)
          setOverviewError('')
          if (!dirtyRef.current) { setDraft(configToDraft(data.config)); setConfigDirty(false) }
        } catch (error) { setOverviewError(error?.message || String(error)) }
        finally { setOverviewLoading(false) }
      }, [])

      const loadHealth = useCallback(async () => {
        setHealthLoading(true); setHealthError('')
        try { const data = await api('/health'); setHealth(data.health) }
        catch (error) { setHealthError(error?.message || String(error)) }
        finally { setHealthLoading(false) }
      }, [])

      useEffect(() => {
        let alive = true
        const tick = () => { if (alive) void refresh() }
        tick()
        const timer = setInterval(tick, 4000)
        void loadHealth()
        return () => { alive = false; clearInterval(timer) }
      }, [refresh, loadHealth])

      const loadProof = useCallback(async (id, revision = null) => {
        const requestId = ++proofRequestRef.current
        setProofLoading(true); setProofError(''); setProof(null); setEdits({}); setHistory([])
        try {
          const data = await api(`/tasks/${encodeURIComponent(id)}/transcript${revision ? `?revision=${encodeURIComponent(revision)}` : ''}`)
          if (requestId !== proofRequestRef.current) return
          setProof(data); setRevisionChoice(data.transcript.activeRevisionId || '')
          setQuery(''); setReplacement('')
        } catch (error) {
          if (requestId === proofRequestRef.current) setProofError(error?.message || String(error))
        } finally {
          if (requestId === proofRequestRef.current) setProofLoading(false)
        }
      }, [])

      useEffect(() => {
        if (selectedId) void loadProof(selectedId)
        else { proofRequestRef.current++; setProofLoading(false) }
      }, [selectedId, loadProof])

      const notify = (text, error = false) => setMessage({ text, error })
      const proofDirty = Boolean(proof?.transcript && hasProofEdits(proof.transcript, edits))

      const saveConfig = async () => {
        try {
          setBusy('config')
          const patch = draftToPatch(draft)
          await api('/config', { method: 'POST', body: { patch } })
          setConfigDirty(false); dirtyRef.current = false
          notify(t('config.saved')); await refresh(); await loadHealth()
        } catch (error) { notify(t('action.failed').replace('{error}', error?.message || error), true) }
        finally { setBusy('') }
      }

      const runTaskAction = async (id, action) => {
        try {
          setBusy(id + ':' + action)
          const data = await api(`/tasks/${encodeURIComponent(id)}/${action}`, { method: 'POST', body: {} })
          if (data.task) notify(t('task.accepted').replace('{id}', data.task.id))
          else notify(action === 'cancel' ? data.text || t('task.cancelled') : t('action.ok'))
          await refresh()
        } catch (error) { notify(t('action.failed').replace('{error}', error?.message || error), true) }
        finally { setBusy('') }
      }

      const openProof = (id) => {
        if (proofDirty && !window.confirm(t('proof.discardConfirm'))) return
        if (selectedId === id) {
          proofRequestRef.current++; transcriptReadyRef.current = false
          setSelectedId(null); setProof(null); setProofError(''); setProofLoading(false); setEdits({}); setHistory([])
          return
        }
        transcriptReadyRef.current = true
        setSelectedId(id); setProof(null); setProofError(''); setEdits({}); setHistory([])
      }

      const chooseRevision = (value) => {
        if (proofDirty && !window.confirm(t('proof.discardConfirm'))) return
        transcriptReadyRef.current = true
        setRevisionChoice(value)
        void loadProof(selectedId, value || 'original')
      }

      const setEdit = (index, value) => {
        setHistory((prev) => [...prev.slice(-49), edits])
        setEdits((prev) => ({ ...prev, [index]: value }))
      }

      const undoEdit = () => {
        if (!history.length) return
        const previous = history[history.length - 1]
        setHistory(history.slice(0, -1)); setEdits(previous)
      }

      const replaceAll = () => {
        const needle = query.trim()
        if (!proof?.transcript || !needle) return
        const base = proof.transcript.activeSegments
        const next = { ...edits }
        const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const pattern = new RegExp(escaped, 'gi')
        let changed = false
        for (let i = 0; i < base.length; i++) {
          const current = next[i] !== undefined ? next[i] : base[i].text
          const replaced = current.replace(pattern, () => replacement)
          if (replaced !== current) { next[i] = replaced; changed = true }
        }
        if (changed) { setHistory((prev) => [...prev.slice(-49), edits]); setEdits(next); notify(t('action.ok')) }
        else notify(t('proof.noMatch'), true)
      }

      const restoreOriginal = () => {
        if (!proof?.transcript) return
        const original = proof.transcript.originalSegments
        const base = proof.transcript.activeSegments
        const next = { ...edits }
        let changed = false
        for (let i = 0; i < original.length; i++) {
          const current = next[i] !== undefined ? next[i] : base[i].text
          if (current !== original[i].text) { next[i] = original[i].text; changed = true }
        }
        if (changed) { setHistory((prev) => [...prev.slice(-49), edits]); setEdits(next); notify(t('proof.restored')) }
        else notify(t('proof.noChanges'))
      }

      const saveRevision = async () => {
        if (!proof?.transcript) return
        const base = proof.transcript.activeSegments
        const changes = []
        for (const [key, text] of Object.entries(edits)) {
          const index = Number(key)
          if (Number.isInteger(index) && text !== base[index].text) changes.push({ index, text })
        }
        if (!changes.length) { notify(t('proof.noChanges'), true); return }
        try {
          setBusy('save-revision')
          const data = await api(`/tasks/${encodeURIComponent(selectedId)}/revisions`, { method: 'POST', body: { edits: changes, baseRevisionId: proof.transcript.activeRevisionId || 'original' } })
          notify(t('proof.saved').replace('{id}', data.revision.id))
          await loadProof(selectedId, data.revision.id)
          await refresh()
        } catch (error) { notify(t('action.failed').replace('{error}', error?.message || error), true) }
        finally { setBusy('') }
      }

      const regenerate = async () => {
        if (proofDirty) { notify(t('proof.needSave'), true); return }
        try {
          setBusy('regenerate')
          const data = await api(`/tasks/${encodeURIComponent(selectedId)}/regenerate`, { method: 'POST', body: { revisionId: proof?.transcript?.activeRevisionId || 'original' } })
          notify(t('proof.regenSubmitted').replace('{id}', data.task.id))
          await refresh()
        } catch (error) { notify(t('action.failed').replace('{error}', error?.message || error), true) }
        finally { setBusy('') }
      }

      const testWrite = async () => {
        try { setBusy('write-test'); await api('/health/test-write', { method: 'POST', body: {} }); notify(t('health.testWriteOk')) }
        catch (error) { notify(t('action.failed').replace('{error}', error?.message || error), true) }
        finally { setBusy('') }
      }

      const tasks = overview?.tasks || []
      const active = tasks.filter((task) => ['queued', 'running', 'cancelling'].includes(task.status))
      const completed = tasks.filter((task) => task.status === 'completed')
      const historyTasks = tasks.filter((task) => !active.includes(task))

      const checkDraft = (key, value) => { setDraft((prev) => ({ ...prev, [key]: value })); setConfigDirty(true) }
      const input = (key, props = {}) => h('input', {
        className: 'bn-input', value: draft?.[key] ?? '', onChange: (event) => checkDraft(key, event.target.value), 'aria-label': props.label || key, ...props,
      })
      const numberInput = (key) => input(key, { type: 'number', min: 1, step: 1 })
      const check = (key, label) => h('label', { className: 'bn-check' }, h('input', { type: 'checkbox', checked: !!draft?.[key], onChange: (event) => checkDraft(key, event.target.checked) }), h('span', null, label))

      let proofSection = null
      if (selectedId) {
        const transcript = proof?.transcript
        let visible = []
        if (transcript) {
          const q = query.trim().toLowerCase()
          const all = transcript.activeSegments.map((seg, index) => ({ ...seg, index, text: edits[index] !== undefined ? edits[index] : seg.text }))
          const filtered = q ? all.filter((seg) => seg.text.toLowerCase().includes(q)) : all
          const limit = q ? 400 : 120
          visible = filtered.slice(0, limit)
          if (visible.length < filtered.length) visible.moreNotice = t('proof.more').replace('{shown}', String(visible.length)).replace('{total}', String(filtered.length))
        }
        const dirty = proofDirty
        proofSection = h('section', { className: 'bn-card bn-proof' },
          h('div', { className: 'bn-row between' }, h('h3', null, t('proof.title')), h('button', { className: 'bn-btn small', onClick: () => openProof(selectedId) }, t('tasks.closeProof'))),
          h('div', { className: 'bn-muted', style: { fontSize: '12px' } }, t('proof.originalWarning')),
          proofLoading ? h('div', { className: 'bn-empty' }, t('proof.loading')) : null,
          proofError ? h('div', { className: 'bn-msg error bn-row' }, h('span', null, t('loadFailed').replace('{error}', proofError)), h('button', { className: 'bn-btn small', onClick: () => loadProof(selectedId, revisionChoice || 'original') }, t('proof.retryLoad'))) : null,
          transcript ? h('div', { className: 'bn-row' },
            h('span', { className: 'bn-sub' }, `${t('proof.source')}: ${transcript.originalSource === 'asr' ? 'Whisper / ASR' : transcript.originalSource || 'unknown'}${transcript.language ? ' · ' + transcript.language : ''} · ${transcript.originalSegments.length} 段`),
            transcript.revisions.length ? h('label', { className: 'bn-row', style: { gap: '4px' } },
              h('span', { className: 'bn-sub' }, t('proof.revision')),
              h('select', { className: 'bn-select', style: { width: 'auto' }, value: revisionChoice, onChange: (event) => chooseRevision(event.target.value) },
                h('option', { value: '' }, t('proof.revisionOriginal')),
                transcript.revisions.map((rev) => h('option', { key: rev.id, value: rev.id }, `${rev.id} · ${rev.editCount} 段`))
              )
            ) : h('span', { className: 'bn-sub' }, t('proof.noRevision')),
          ) : null,
          transcript ? h('div', { className: 'bn-filter' },
            h(Field, { label: t('proof.query') }, h('input', { className: 'bn-input', value: query, onChange: (e) => setQuery(e.target.value) })),
            h(Field, { label: t('proof.replace') }, h('input', { className: 'bn-input', value: replacement, onChange: (e) => setReplacement(e.target.value) })),
            h('div', { className: 'bn-row' }, h('button', { className: 'bn-btn', onClick: replaceAll, disabled: !query }, t('proof.replaceAll'))),
          ) : null,
          transcript ? h('div', { className: 'bn-row' },
            h('button', { className: 'bn-btn', onClick: undoEdit, disabled: !history.length }, t('proof.undo')),
            h('button', { className: 'bn-btn', onClick: restoreOriginal, disabled: !dirty }, t('proof.restore')),
            h('button', { className: 'bn-btn primary', onClick: saveRevision, disabled: busy === 'save-revision' || !dirty }, t('proof.save')),
            h('button', { className: 'bn-btn', onClick: regenerate, disabled: busy === 'regenerate' || dirty }, t('proof.regenerate')),
          ) : null,
          transcript ? h('div', { className: 'bn-list-scroll' },
            visible.length ? visible.map((seg) => {
              const modified = edits[seg.index] !== undefined && edits[seg.index] !== transcript.activeSegments[seg.index].text
              return h('div', { key: seg.index, className: 'bn-seg' + (modified ? ' modified' : '') },
                h('div', { className: 'bn-num' }, `#${seg.index + 1}`),
                h('div', { className: 'bn-time' }, fmtTime(seg.start)),
                h('div', null,
                  h('textarea', { className: 'bn-textarea', rows: 2, value: seg.text, onChange: (e) => setEdit(seg.index, e.target.value), 'aria-label': `segment ${seg.index + 1}` }),
                  modified ? h('div', { className: 'bn-seg-note' }, t('proof.modified')) : null,
                ),
              )
            }) : h('div', { className: 'bn-empty' }, t('proof.noSegments')),
            visible.moreNotice ? h('div', { className: 'bn-empty' }, visible.moreNotice) : null,
          ) : null,
        )
      }

      return h('div', { className: 'bn-page' },
        h('div', { className: 'bn-head bn-row between' },
          h('div', null, h('h2', null, t('title')), h('p', null, t('subtitle'))),
          h('div', { className: 'bn-row' },
            openCourseCenter ? h('button', { className: 'bn-btn', onClick: openCourseCenter }, t('course.open')) : null,
            h('button', { className: 'bn-btn', onClick: () => { void refresh(); void loadHealth() } }, t('refresh')),
            h('button', { className: 'bn-btn', onClick: close }, '×')),
        ),
        message ? h('div', { className: 'bn-msg' + (message.error ? ' error' : '') }, message.text) : null,
        overviewError ? h('div', { className: 'bn-msg error' }, t('loadFailed').replace('{error}', overviewError)) : null,

        h('section', { className: 'bn-card' },
          h('div', { className: 'bn-row between' }, h('h3', null, t('health.title')), h('div', { className: 'bn-row' },
            h('button', { className: 'bn-btn small', onClick: loadHealth, disabled: healthLoading }, t('health.check')),
            h('button', { className: 'bn-btn small', onClick: testWrite, disabled: busy === 'write-test' }, t('health.testWrite')),
          )),
          healthLoading ? h('div', { className: 'bn-empty' }, t('health.loading')) : null,
          healthError ? h('div', { className: 'bn-msg error' }, t('loadFailed').replace('{error}', healthError)) : null,
          health ? h('div', null,
            h('div', { className: 'bn-sub', style: { marginBottom: '6px' } }, `${health.ok ? t('health.clean') : t('health.issues')} · ${fmtDateTime(health.checkedAt)}${health.outputRoot ? ' · ' + health.outputRoot : ''}`),
            h('div', { className: 'bn-checks' }, health.items.map((entry) => h('div', { key: entry.id, className: 'bn-check-row' },
              h('span', { className: 'bn-dot ' + entry.status, 'aria-hidden': true }, { ok: '✓', warn: '!', fail: '×', info: '·' }[entry.status] || '·'),
              h('div', { className: 'bn-check-body' },
                h('strong', null, entry.label),
                h('p', null, entry.detail),
                entry.action ? h('p', null, '→ ' + entry.action) : null,
              ),
            ))),
          ) : null,
        ),

        h('section', { className: 'bn-card' },
          h('h3', null, t('config.title')),
          h('div', { className: 'bn-sub', style: { marginBottom: '10px' } }, t('config.hint')),
          draft ? h('div', null,
            h('div', { className: 'bn-grid' },
              h(Field, { label: t('config.outputDir'), help: t('config.outputDirHint') }, input('outputDir')),
              h(Field, { label: t('config.timeZone') }, input('timeZone')),
              h(Field, { label: t('config.asrModel') }, input('asrModel')),
              h(Field, { label: t('config.asrLanguage') }, input('asrLanguage')),
              h(Field, { label: t('config.asrComputeType') }, h('select', { className: 'bn-select', value: draft.asrComputeType, onChange: (e) => checkDraft('asrComputeType', e.target.value), 'aria-label': t('config.asrComputeType') }, ['int8', 'float16', 'float32'].map((v) => h('option', { key: v, value: v }, v)))),
              h('div', null, check('asrAutoInstall', t('config.asrAutoInstall')), check('autoKeyframes', t('config.autoKeyframes')), check('autoStudyCards', t('config.autoStudyCards'))),
              h(Field, { label: t('config.maxKeyframes') }, numberInput('maxKeyframes')),
              h(Field, { label: t('config.maxKeyframeDurationSec') }, numberInput('maxKeyframeDurationSec')),
              h(Field, { label: t('config.frameMaxHeight') }, numberInput('frameMaxHeight')),
              h(Field, { label: t('config.provider') }, input('provider')),
              h(Field, { label: t('config.model') }, input('model')),
            ),
            h('details', { className: 'bn-more' },
              h('summary', null, t('config.advanced')),
              h('div', { className: 'bn-grid' },
                h(Field, { label: t('config.maxChunkChars') }, numberInput('maxChunkChars')),
                h(Field, { label: t('config.maxNotesTokens') }, numberInput('maxNotesTokens')),
                h(Field, { label: t('config.pythonPath') }, input('pythonPath')),
                h(Field, { label: t('config.dataDir'), help: t('config.readonly') }, h('input', { className: 'bn-input', readOnly: true, value: overview?.dataDir || '' })),
              ),
            ),
            h('div', { className: 'bn-row', style: { marginTop: '10px' } },
              h('button', { className: 'bn-btn primary', onClick: saveConfig, disabled: busy === 'config' }, t('config.save')),
              configDirty ? h('span', { className: 'bn-sub' }, '•') : null,
            ),
          ) : h('div', { className: 'bn-empty' }, overviewLoading ? t('loading') : ''),
        ),

        h(RecordsManager, { t, onProof: openProof }),

        proofSection,
      )
    }

    function escapeRegExp(text) {
      return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }

    function Highlighted({ text, query }) {
      const q = String(query || '').trim()
      const value = String(text ?? '')
      if (!q) return value
      const terms = q.split(/\s+/).filter(Boolean).map(escapeRegExp)
      if (!terms.length) return value
      const re = new RegExp('(' + terms.join('|') + ')', 'gi')
      const parts = value.split(re)
      return parts.map((part, index) => index % 2 === 1 ? h('mark', { key: index }, part) : part)
    }

    function parsePageTokensClient(text) {
      const pages = []
      for (const token of String(text || '').trim().split(/[,，\s]+/).filter(Boolean)) {
        const range = token.match(/^(\d+)\s*[-~–—]\s*(\d+)$/)
        if (range) {
          const a = Number(range[1]); const b = Number(range[2])
          if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a) throw new Error('分P范围无效：' + token)
          if (b - a > 500) throw new Error('范围过大。')
          for (let n = a; n <= b; n++) pages.push(n)
        } else {
          if (!/^\d+$/.test(token) || Number(token) < 1) throw new Error('分P选择无效：' + token)
          pages.push(Number(token))
        }
      }
      return [...new Set(pages)]
    }

    function evidenceUrl(item, evidence) {
      const start = Math.max(0, Math.floor(Number(evidence?.start) || 0))
      let source
      try { source = new URL(item?.sourceUrl || '') } catch { return null }
      const host = source.hostname.toLowerCase()
      if (host === 'bilibili.com' || host.endsWith('.bilibili.com')) {
        source.searchParams.set('t', String(start))
        return source.href
      }
      if (host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com')) {
        source.searchParams.set('t', `${start}s`)
        return source.href
      }
      return null
    }

    function EvidenceList({ item }) {
      const evidence = item?.evidence || []
      if (!evidence.length) return null
      return h('div', { className: 'bn-study-evidence' },
        evidence.map((entry, index) => {
          const href = evidenceUrl(item, entry)
          const label = `${fmtTime(entry.start)}${entry.sourceType === 'visual' ? '' : '–' + fmtTime(entry.end)} · ${entry.sourceType === 'visual' ? '画面' : '文稿'}${entry.revisionId ? ' · ' + entry.revisionId : ''}`
          return h('div', { key: index },
            href ? h('a', { className: 'bn-evidence-link', onClick: (event) => { event.preventDefault(); window.open(href, '_blank', 'noopener') }, href }, label) : h('b', null, label),
            '　' + String(entry.quote || ''),
          )
        }),
      )
    }

    async function downloadApiFile(path, filename) {
      const response = await fetch(API_BASE + path)
      if (!response.ok) {
        let detail = `HTTP ${response.status}`
        try { const payload = await response.json(); detail = payload?.error || detail } catch {}
        throw new Error(detail)
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url; anchor.download = filename
      document.body.appendChild(anchor); anchor.click(); anchor.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1500)
    }

    function recordGroup(row, groupBy, t) {
      if (groupBy === 'course') return { key: row.courseId || 'uncategorized', label: row.courseName || row.originalCourseName || t('records.noCourse') }
      if (groupBy === 'date') return { key: row.createdAt ? String(row.createdAt).slice(0, 10) : 'unknown', label: row.createdAt ? String(row.createdAt).slice(0, 10) : '—' }
      if (groupBy === 'status') return { key: row.taskStatus, label: statusLabel(t, row.taskStatus) }
      return { key: '', label: '' }
    }

    function RecordsManager({ t, onProof }) {
      const [filters, setFilters] = useState({ status: 'all', courseId: '', groupBy: '', timeRange: 'all', q: '' })
      const [qInput, setQInput] = useState('')
      const [page, setPage] = useState(1)
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [message, setMessage] = useState(null)
      const [selected, setSelected] = useState([])
      const [busy, setBusy] = useState('')
      const [reload, setReload] = useState(0)
      const [dialog, setDialog] = useState(null)
      const [reassignCourseId, setReassignCourseId] = useState('')
      const [reassignNewName, setReassignNewName] = useState('')
      const [purgePlugin, setPurgePlugin] = useState(false)
      const [purgePdf, setPurgePdf] = useState(false)

      useEffect(() => {
        let alive = true
        setLoading(true); setError('')
        const params = new URLSearchParams()
        params.set('status', filters.status)
        params.set('page', String(page))
        params.set('pageSize', '15')
        if (filters.courseId) params.set('courseId', filters.courseId)
        if (filters.groupBy) params.set('groupBy', filters.groupBy)
        if (filters.q) params.set('q', filters.q)
        if (filters.timeRange !== 'all') params.set('from', new Date(Date.now() - (Number(filters.timeRange) || 7) * 86400000).toISOString())
        api('/records?' + params.toString()).then((result) => {
          if (!alive) return
          setData(result); setSelected([]); setLoading(false)
        }).catch((err) => { if (alive) { setError(err?.message || String(err)); setLoading(false) } })
        return () => { alive = false }
      }, [filters, page, reload])

      const notify = (text, isError = false) => setMessage({ text, error: isError })
      const updateFilter = (key, value) => { setFilters((prev) => ({ ...prev, [key]: value })); setPage(1) }
      const finish = (res, key) => {
        const results = Array.isArray(res?.results) ? res.results : []
        const ok = results.filter((r) => r.ok).length
        const failed = results.length - ok
        if (failed > 0) notify(t('records.partial').replace('{ok}', String(ok)).replace('{failed}', String(failed)), true)
        else notify(t(key).replace('{count}', String(ok)))
        setReload((n) => n + 1)
        setSelected([])
      }
      const selectedCount = selected.length
      const toggle = (id) => setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
      const runSoftDelete = async (ids) => {
        if (!ids.length || !window.confirm(t('records.confirmSoft').replace('{count}', String(ids.length)))) return
        setBusy('delete'); notify('')
        try { const res = await api('/records/delete', { method: 'POST', body: { ids, mode: 'soft' } }); finish(res, 'records.softDeleted') }
        catch (err) { notify(t('records.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const runRestore = async (ids) => {
        if (!ids.length || !window.confirm(t('records.confirmRestore').replace('{count}', String(ids.length)))) return
        setBusy('restore'); notify('')
        try { const res = await api('/records/restore', { method: 'POST', body: { ids } }); finish(res, 'records.restored') }
        catch (err) { notify(t('records.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const runTaskAction = async (id, action) => {
        setBusy(id + ':' + action); notify('')
        try {
          await api(`/tasks/${encodeURIComponent(id)}/${action}`, { method: 'POST', body: {} })
          notify(t('action.ok')); setReload((n) => n + 1)
        } catch (err) { notify(t('records.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const openReassign = (ids) => {
        setReassignCourseId(''); setReassignNewName(''); setDialog({ type: 'reassign', ids })
      }
      const openPurge = (ids) => {
        setPurgePlugin(false); setPurgePdf(false); setDialog({ type: 'purge', ids })
      }
      const applyReassign = async () => {
        if (!dialog?.ids?.length) return
        setBusy('reassign')
        try {
          const body = { ids: dialog.ids }
          if (reassignNewName.trim()) body.newCourseName = reassignNewName.trim()
          else if (reassignCourseId) body.courseId = reassignCourseId
          else throw new Error(t('records.reassignHint'))
          const res = await api('/records/reassign', { method: 'POST', body })
          const results = res.results || []
          const ok = results.filter((r) => r.ok).length
          const failed = results.length - ok
          if (failed) notify(t('records.partial').replace('{ok}', String(ok)).replace('{failed}', String(failed)), true)
          else notify(t('action.ok'))
          setDialog(null); setReload((n) => n + 1); setSelected([])
        } catch (err) { notify(t('records.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const applyPurge = async () => {
        if (!dialog?.ids?.length) return
        setBusy('purge')
        try {
          const res = await api('/records/delete', { method: 'POST', body: { ids: dialog.ids, mode: 'purge', cleanup: { pluginData: purgePlugin, pdf: purgePdf } } })
          finish(res, 'records.purgeDone')
          setDialog(null)
        } catch (err) { notify(t('records.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }

      const items = data?.items || []
      let lastGroup = null
      return h('section', { className: 'bn-section' },
        h('div', { className: 'bn-section-head' },
          h('div', null, h('h3', null, t('records.title')), h('div', { className: 'bn-sub' }, t('records.subtitle'))),
          h('button', { className: 'bn-btn small', onClick: () => setReload((n) => n + 1), disabled: loading }, t('records.refresh'))),
        message?.text ? h('div', { className: 'bn-msg' + (message.error ? ' error' : '') }, message.text) : null,
        error ? h('div', { className: 'bn-msg error' }, t('loadFailed').replace('{error}', error)) : null,
        h('div', { className: 'bn-rec-toolbar' },
          h('select', { className: 'bn-select', value: filters.status, onChange: (e) => updateFilter('status', e.target.value), 'aria-label': t('records.status') },
            [['all', 'records.status.all'], ['active', 'records.status.active'], ['completed', 'tasks.completed'], ['failed', 'tasks.failed'], ['cancelled', 'tasks.cancelled'], ['interrupted', 'tasks.interrupted'], ['trash', 'records.status.trash']].map(([value, key]) => h('option', { key: value, value }, t(key)))),
          h('select', { className: 'bn-select', value: filters.courseId, onChange: (e) => updateFilter('courseId', e.target.value), 'aria-label': t('records.course') },
            h('option', { value: '' }, t('records.course.all')),
            (data?.courses || []).map((course) => h('option', { key: course.id, value: course.id }, course.name))),
          h('select', { className: 'bn-select', value: filters.groupBy, onChange: (e) => updateFilter('groupBy', e.target.value), 'aria-label': t('records.group') },
            [['', 'records.group.none'], ['course', 'records.group.course'], ['date', 'records.group.date'], ['status', 'records.group.status']].map(([value, key]) => h('option', { key: value || 'none', value }, t(key)))),
          h('select', { className: 'bn-select', value: filters.timeRange, onChange: (e) => updateFilter('timeRange', e.target.value), 'aria-label': t('records.time') },
            [['all', 'records.time.all'], ['7', 'records.time.7'], ['30', 'records.time.30']].map(([value, key]) => h('option', { key: value, value }, t(key)))),
          h('input', { className: 'bn-input bn-rec-search', value: qInput, placeholder: t('records.searchPlaceholder'), onChange: (e) => setQInput(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') updateFilter('q', qInput.trim()) } }),
          h('button', { className: 'bn-btn small', onClick: () => updateFilter('q', qInput.trim()) }, t('records.search')),
        ),
        selectedCount ? h('div', { className: 'bn-row', style: { padding: '4px 0' } },
          h('span', { className: 'bn-sub' }, t('records.selected').replace('{count}', String(selectedCount))),
          h('button', { className: 'bn-btn small', disabled: Boolean(busy), onClick: () => openReassign(selected) }, t('records.reassign')),
          h('button', { className: 'bn-btn small', disabled: Boolean(busy), onClick: () => runSoftDelete(selected) }, t('records.softDelete')),
          h('button', { className: 'bn-btn small', disabled: Boolean(busy), onClick: () => runRestore(selected) }, t('records.restore')),
          h('button', { className: 'bn-btn small danger', disabled: Boolean(busy), onClick: () => openPurge(selected) }, t('records.purge')),
        ) : h('div', { className: 'bn-sub' }, t('records.tip')),
        loading ? h('div', { className: 'bn-empty' }, t('records.loading')) : null,
        !loading && data && !items.length ? h('div', { className: 'bn-empty' }, t('records.empty')) : null,
        items.map((row) => {
          const group = recordGroup(row, filters.groupBy, t)
          const showGroup = filters.groupBy && group.key !== lastGroup
          lastGroup = group.key
          const activeStatus = ['queued', 'running', 'cancelling'].includes(row.taskStatus)
          return h('div', { key: row.id },
            showGroup ? h('div', { className: 'bn-rec-group-head' }, group.label, data?.groups?.find((g) => g.key === group.key) ? ` · ${data.groups.find((g) => g.key === group.key).count}` : '') : null,
            h('div', { className: 'bn-rec-row' },
              h('input', { type: 'checkbox', checked: selected.includes(row.id), onChange: () => toggle(row.id), 'aria-label': row.id }),
              h('div', null,
                h('div', { className: 'title' }, row.title || row.url || row.id),
                h('div', { className: 'meta' }, `${row.id} · ${fmtDateTime(row.createdAt)}${row.version ? ` · v${row.version}` : ''}`),
                row.pdfPath ? h('div', { className: 'bn-mono' }, row.pdfPath) : null,
                row.pdfMissing ? h('div', { className: 'meta' }, t('course.asset.pdfMissing')) : null,
                row.error ? h('div', { className: 'meta' }, row.error) : null,
                row.deletedAt ? h('div', { className: 'meta' }, t('records.deletedAt')) : null,
              ),
              h('div', { className: 'course-cell' },
                h('div', null, row.courseName || row.originalCourseName || t('records.noCourse'), row.reassigned ? h('span', { className: 'tag', style: { marginLeft: '5px' } }, t('records.reassigned')) : null),
                h('div', { className: 'meta' }, `${t('records.originalCourse')}: ${row.originalCourseName || '—'}`),
              ),
              h('div', null,
                h('span', { className: 'bn-badge ' + row.taskStatus }, statusLabel(t, row.taskStatus)),
                activeStatus ? h('span', { className: 'bn-sub', style: { marginLeft: '5px' } }, row.progress ? `${row.progress.percent}%` : '') : null,
              ),
              h('div', { className: 'record-actions' },
                row.deletedAt ? h('button', { className: 'bn-btn small', disabled: Boolean(busy), onClick: () => runRestore([row.id]) }, t('records.restore')) : null,
                !row.deletedAt && row.hasTranscript ? h('button', { className: 'bn-btn small', onClick: () => onProof(row.id) }, t('records.proofread')) : null,
                !row.deletedAt && row.taskStatus === 'completed' && row.pdfPath && !row.pdfMissing ? h('button', { className: 'bn-btn small', onClick: () => window.open(API_BASE + '/library/generations/' + encodeURIComponent(row.id) + '/pdf', '_blank', 'noopener') }, t('records.openPdf')) : null,
                activeStatus ? h('button', { className: 'bn-btn small danger', disabled: busy === row.id + ':cancel', onClick: () => runTaskAction(row.id, 'cancel') }, t('records.cancel')) : null,
                !row.deletedAt && ['failed', 'cancelled', 'interrupted'].includes(row.taskStatus) ? h('button', { className: 'bn-btn small', disabled: busy === row.id + ':retry', onClick: () => runTaskAction(row.id, 'retry') }, t('records.retry')) : null,
              ),
            ),
          )
        }),
        data && data.totalPages > 1 ? h('div', { className: 'bn-row', style: { justifyContent: 'space-between' } },
          h('button', { className: 'bn-btn small', disabled: data.page <= 1, onClick: () => setPage((n) => Math.max(1, n - 1)) }, t('records.prev')),
          h('span', { className: 'bn-sub' }, t('records.page').replace('{page}', String(data.page)).replace('{pages}', String(data.totalPages))),
          h('button', { className: 'bn-btn small', disabled: data.page >= data.totalPages, onClick: () => setPage((n) => n + 1) }, t('records.next')),
        ) : null,
        dialog?.type === 'reassign' ? h('div', { className: 'bn-modal-backdrop', onClick: (e) => { if (e.target === e.currentTarget) setDialog(null) } },
          h('div', { className: 'bn-modal' },
            h('h3', null, t('records.reassignTitle')),
            h('p', { className: 'bn-sub' }, t('records.reassignHint')),
            h('label', { className: 'bn-field' }, h('span', null, t('records.targetCourse')),
              h('select', { className: 'bn-select', value: reassignCourseId, onChange: (e) => { setReassignCourseId(e.target.value); setReassignNewName('') } },
                h('option', { value: '' }, '—'),
                (data?.courses || []).map((course) => h('option', { key: course.id, value: course.id }, course.name)))),
            h('input', { className: 'bn-input', placeholder: t('records.newCoursePlaceholder'), value: reassignNewName, onChange: (e) => { setReassignNewName(e.target.value); if (e.target.value) setReassignCourseId('') } }),
            h('div', { className: 'actions' },
              h('button', { className: 'bn-btn', onClick: () => setDialog(null) }, t('records.cancelBtn')),
              h('button', { className: 'bn-btn primary', disabled: Boolean(busy) || (!reassignCourseId && !reassignNewName.trim()), onClick: () => void applyReassign() }, t('records.apply'))),
          )) : null,
        dialog?.type === 'purge' ? h('div', { className: 'bn-modal-backdrop', onClick: (e) => { if (e.target === e.currentTarget) setDialog(null) } },
          h('div', { className: 'bn-modal' },
            h('h3', null, t('records.purgeTitle').replace('{count}', String(dialog.ids.length))),
            h('p', { className: 'bn-sub' }, t('records.purgeHint')),
            h('label', { className: 'bn-check' }, h('input', { type: 'checkbox', checked: purgePlugin, onChange: (e) => setPurgePlugin(e.target.checked) }), h('span', null, t('records.purgePluginData'))),
            h('label', { className: 'bn-check' }, h('input', { type: 'checkbox', checked: purgePdf, onChange: (e) => setPurgePdf(e.target.checked) }), h('span', null, t('records.purgePdf'))),
            h('div', { className: 'actions' },
              h('button', { className: 'bn-btn', onClick: () => setDialog(null) }, t('records.cancelBtn')),
              h('button', { className: 'bn-btn danger', disabled: Boolean(busy), onClick: () => void applyPurge() }, t('records.purgeConfirm'))),
          )) : null,
      )
    }

    function batchStatusLabel(t, status) {
      const key = 'batch.status.' + status
      const itemKey = 'batch.item.' + status
      const value = t(key)
      if (value && value !== key) return value
      const itemValue = t(itemKey)
      if (itemValue && itemValue !== itemKey) return itemValue
      if (status === 'cancelling') return t('batch.status.running')
      return status || ''
    }

    function CourseSidebarIcon({ size }) {
      const px = Number(size) || 16
      return h('svg', {
        width: px, height: px, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
      },
      h('path', { d: 'M2.2 3.2c1.8-.5 3.7-.2 5.8 1v8.2c-2-1.1-3.9-1.4-5.8-1V3.2Z' }),
      h('path', { d: 'M13.8 3.2c-1.8-.5-3.7-.2-5.8 1v8.2c2-1.1 3.9-1.4 5.8-1V3.2Z' }))
    }

    function HomeView({ t, onOpenCourse, onOpenAsset, onOpenBatch, onOpenReview, refreshKey }) {
      const [overview, setOverview] = useState(null)
      const [error, setError] = useState('')
      const [loading, setLoading] = useState(true)
      const [actionBusy, setActionBusy] = useState('')
      const load = useCallback(async () => {
        try { const data = await api('/library/overview'); setOverview(data); setError('') }
        catch (err) { setError(err?.message || String(err)) }
        finally { setLoading(false) }
      }, [])
      const retryTask = async (id) => {
        setActionBusy('task:' + id)
        try { await api(`/tasks/${encodeURIComponent(id)}/retry`, { method: 'POST', body: {} }); await load() }
        catch (err) { setError(err?.message || String(err)) }
        finally { setActionBusy('') }
      }
      const resumeBatch = async (id) => {
        setActionBusy('batch:' + id)
        try { await api(`/batches/${encodeURIComponent(id)}/resume`, { method: 'POST', body: {} }); await load() }
        catch (err) { setError(err?.message || String(err)) }
        finally { setActionBusy('') }
      }
      useEffect(() => {
        let alive = true
        const tick = () => { if (alive) void load() }
        tick()
        const timer = setInterval(tick, 5000)
        return () => { alive = false; clearInterval(timer) }
      }, [load, refreshKey])
      if (loading && !overview) return h('div', { className: 'bn-empty' }, t('course.loading'))
      if (error && !overview) return h('div', { className: 'bn-msg error' }, t('course.loadFailed').replace('{error}', error))
      const stats = overview?.stats || { courses: 0, generations: 0, dueCount: 0 }
      return h('div', { className: 'bn-stack', style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
        error ? h('div', { className: 'bn-msg error' }, t('action.failed').replace('{error}', error)) : null,
        h('div', { className: 'bn-course-stats' },
          h('div', { className: 'bn-stat' }, h('b', null, String(stats.courses || 0)), h('span', null, t('course.stats.courses'))),
          h('div', { className: 'bn-stat' }, h('b', null, String(stats.generations || 0)), h('span', null, t('course.stats.notes'))),
          h('div', { className: 'bn-stat' }, h('b', null, String(stats.dueCount || 0)), h('span', null, t('course.stats.due'))),
          h('div', { className: 'bn-stat' }, h('b', null, String(overview?.recent?.length || 0)), h('span', null, t('course.stats.recent'))),
        ),
        h('div', { className: 'bn-home-grid' },
          h('div', { className: 'bn-card' },
            h('h3', null, t('course.recent.title')),
            overview?.recent?.length ? h('div', { className: 'bn-recent-list' }, overview.recent.map((asset) => h('button', { key: asset.id, className: 'bn-recent-item', onClick: () => onOpenAsset(asset.id) },
              h('b', null, asset.title || t('course.asset.noDoc')),
              h('span', null, `${fmtDateTime(asset.lastOpenedAt)}${asset.tags?.length ? ' · ' + asset.tags.join(' / ') : ''}`),
            ))) : h('div', { className: 'bn-empty' }, t('course.recent.empty')),
          ),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
            h('div', { className: 'bn-card' },
              h('div', { className: 'bn-row between' }, h('h3', { style: { margin: 0 } }, t('course.due.title')), h('span', { className: 'bn-badge running' }, t('course.due.count').replace('{count}', String(stats.dueCount || 0)))),
              h('button', { className: 'bn-btn primary', onClick: () => onOpenReview(null) }, t('course.due.open')),
            ),
            h('div', { className: 'bn-card' },
              h('div', { className: 'bn-row between' }, h('h3', { style: { margin: 0 } }, t('course.unfinished.title')), (overview?.pausedBatches?.length || 0) > 0 ? h('button', { className: 'bn-btn small', onClick: onOpenBatch }, t('course.openBatch')) : null),
              [...(overview?.unfinishedTasks || []).map((task) => h('div', { key: task.id, className: 'bn-unfinished-item' },
                h('span', { className: 'bn-badge ' + task.status }, statusLabel(t, task.status)), h('div', { className: 'grow' }, task.title || task.id), h('span', { className: 'bn-sub' }, fmtDateTime(task.updatedAt || task.createdAt)),
                ['failed', 'cancelled', 'interrupted'].includes(task.status) ? h('button', { className: 'bn-btn small', disabled: actionBusy === 'task:' + task.id, onClick: () => void retryTask(task.id) }, t('tasks.retry')) : null)),
                ...(overview?.pausedBatches || []).map((batch) => h('div', { key: batch.id, className: 'bn-unfinished-item' },
                  h('span', { className: 'bn-badge interrupted' }, t('batch.status.paused')), h('div', { className: 'grow' }, `${batch.courseName || ''} · ${batch.id}`), h('span', { className: 'bn-sub' }, t('course.unfinished.typeBatch')),
                  h('button', { className: 'bn-btn small', disabled: actionBusy === 'batch:' + batch.id, onClick: () => void resumeBatch(batch.id) }, t('batch.resume')))),
              ],
              (!overview?.unfinishedTasks?.length && !overview?.pausedBatches?.length) ? h('div', { className: 'bn-empty' }, t('course.unfinished.empty')) : null,
            ),
          ),
        ),
        h('div', { className: 'bn-section' },
          h('div', { className: 'bn-section-head' }, h('h3', null, t('course.courses.title'))),
          overview?.courses?.length ? h('div', { className: 'bn-course-grid' },
            overview.courses.map((course) => h('button', { key: course.id, className: 'bn-course-card', onClick: () => onOpenCourse(course.id) },
              h('h3', null, course.name || t('records.noCourse')),
              h('span', { className: 'folder' }, course.folderPath || t('course.course.noFolder')),
              h('div', { className: 'bn-row' },
                h('span', { className: 'tag' }, t('course.course.videos').replace('{count}', String(course.videoCount || 0))),
                h('span', { className: 'tag blue' }, t('course.course.versions').replace('{count}', String(course.versionCount || 0))),
                course.dueCount ? h('span', { className: 'tag amber' }, t('course.course.due').replace('{count}', String(course.dueCount))) : null,
              ),
              h('span', { className: 'folder' }, `${t('course.asset.tags')}: ${(course.assets || []).slice(0, 3).flatMap((a) => a.tags || []).filter(Boolean).slice(0, 3).join(' / ') || '—'}`),
            ))) : h('div', { className: 'bn-card bn-empty' }, t('course.courses.empty')),
        ),
      )
    }

    function CourseView({ t, courseId, onBack, onOpenAsset, onOpenReview }) {
      const [course, setCourse] = useState(null)
      const [error, setError] = useState('')
      const [loading, setLoading] = useState(true)
      useEffect(() => {
        let alive = true
        setLoading(true); setError(''); setCourse(null)
        api('/library/courses/' + encodeURIComponent(courseId)).then((data) => { if (alive) { setCourse(data.course); setLoading(false) } })
          .catch((err) => { if (alive) { setError(err?.message || String(err)); setLoading(false) } })
        return () => { alive = false }
      }, [courseId])
      if (loading) return h('div', { className: 'bn-empty' }, t('course.loading'))
      if (error) return h('div', { className: 'bn-msg error' }, t('course.loadFailed').replace('{error}', error))
      if (!course) return null
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
        h('div', { className: 'bn-asset-head' },
          h('div', null,
            h('button', { className: 'bn-btn small', onClick: onBack }, '← ' + t('course.back')),
            h('h2', { style: { marginTop: '8px' } }, course.name || t('records.noCourse')),
            h('div', { className: 'bn-asset-meta' }, course.folderPath || t('course.course.noFolder')),
          ),
          h('div', { className: 'bn-asset-actions' },
            h('span', { className: 'tag' }, t('course.course.videos').replace('{count}', String(course.videoCount || 0))),
            h('span', { className: 'tag blue' }, t('course.course.versions').replace('{count}', String(course.versionCount || 0))),
            course.dueCount ? h('button', { className: 'bn-btn primary', onClick: () => onOpenReview(course.id) }, t('course.course.review') + ' · ' + course.dueCount) : null,
          ),
        ),
        h('div', { className: 'bn-section' },
          h('h3', null, t('course.course.assets')),
          course.assets?.length ? course.assets.map((asset) => {
            const latest = asset.generations?.[0]
            return h('div', { key: asset.id, className: 'bn-card' },
              h('div', { className: 'bn-row between' },
                h('div', null, h('h3', { style: { margin: 0 } }, asset.title || latest?.title || '—'),
                  h('div', { className: 'bn-sub' }, `${t('course.asset.version')} ${latest?.version ? 'v' + latest.version : '—'} · ${fmtDateTime(latest?.completedAt || latest?.createdAt)} · ${t('course.course.versions').replace('{count}', String(asset.generations?.length || 0))}`)),
                h('div', { className: 'bn-asset-actions' },
                  h('button', { className: 'bn-btn small primary', onClick: () => onOpenAsset(asset.id, asset.latestGenerationId) }, t('course.course.openAsset')),
                  latest?.pdfPath && !latest?.pdfMissing ? h('button', { className: 'bn-btn small', onClick: () => window.open(API_BASE + '/library/generations/' + encodeURIComponent(latest.id) + '/pdf', '_blank', 'noopener') }, t('course.course.openPdf')) : null,
                  latest?.pdfMissing ? h('span', { className: 'bn-sub' }, t('course.asset.pdfMissing')) : null,
                ),
              ),
              asset.tags?.length ? h('div', { className: 'bn-chip-row', style: { marginTop: '7px' } }, asset.tags.map((tag) => h('span', { key: tag, className: 'tag' }, tag))) : null,
              h('p', { className: 'bn-sub', style: { marginTop: '8px', marginBottom: 0 } }, asset.latestSummary || asset.summary || ''),
            )
          }) : h('div', { className: 'bn-card bn-empty' }, t('course.course.assetsEmpty')),
        ),
      )
    }

    function ProofPanel({ t, taskId, onChanged }) {
      const [proof, setProof] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [edits, setEdits] = useState({})
      const [history, setHistory] = useState([])
      const [query, setQuery] = useState('')
      const [replacement, setReplacement] = useState('')
      const [revisionChoice, setRevisionChoice] = useState('')
      const [busy, setBusy] = useState('')
      const [message, setMessage] = useState(null)
      const requestRef = useRef(0)
      const load = useCallback(async (revision = null) => {
        const requestId = ++requestRef.current
        setLoading(true); setError(''); setEdits({}); setHistory([])
        try {
          const data = await api(`/tasks/${encodeURIComponent(taskId)}/transcript${revision ? `?revision=${encodeURIComponent(revision)}` : ''}`)
          if (requestId !== requestRef.current) return
          setProof(data); setRevisionChoice(data.transcript.activeRevisionId || '')
        } catch (err) {
          if (requestId === requestRef.current) setError(err?.message || String(err))
        } finally { if (requestId === requestRef.current) setLoading(false) }
      }, [taskId])
      useEffect(() => { setProof(null); setLoading(true); setMessage(null); void load() }, [load])
      const active = proof?.transcript?.activeSegments || []
      const dirty = Object.entries(edits).some(([key, text]) => text !== active[Number(key)]?.text)
      const note = (text, isError = false) => setMessage({ text, error: isError })
      const setEdit = (index, value) => { setHistory((prev) => [...prev.slice(-49), edits]); setEdits((prev) => ({ ...prev, [index]: value })) }
      const undo = () => { if (!history.length) return; setEdits(history[history.length - 1]); setHistory(history.slice(0, -1)) }
      const replaceAll = () => {
        const needle = query.trim()
        if (!needle) return
        const escaped = escapeRegExp(needle)
        const pattern = new RegExp(escaped, 'gi')
        const next = { ...edits }
        let changed = false
        for (let i = 0; i < active.length; i++) {
          const current = next[i] !== undefined ? next[i] : active[i].text
          const replaced = current.replace(pattern, () => replacement)
          if (replaced !== current) { next[i] = replaced; changed = true }
        }
        if (changed) { setHistory((prev) => [...prev.slice(-49), edits]); setEdits(next); note(t('action.ok')) } else note(t('proof.noMatch'), true)
      }
      const restore = () => {
        const original = proof?.transcript?.originalSegments || []
        const next = { ...edits }
        let changed = false
        for (let i = 0; i < original.length; i++) {
          const current = next[i] !== undefined ? next[i] : active[i].text
          if (current !== original[i].text) { next[i] = original[i].text; changed = true }
        }
        if (changed) { setHistory((prev) => [...prev.slice(-49), edits]); setEdits(next); note(t('proof.restored')) } else note(t('proof.noChanges'), true)
      }
      const save = async () => {
        if (!proof?.transcript) return
        const changes = []
        for (const [key, text] of Object.entries(edits)) {
          const index = Number(key)
          if (Number.isInteger(index) && text !== active[index].text) changes.push({ index, text })
        }
        if (!changes.length) { note(t('proof.noChanges'), true); return }
        setBusy('save')
        try {
          const data = await api(`/tasks/${encodeURIComponent(taskId)}/revisions`, { method: 'POST', body: { edits: changes, baseRevisionId: proof.transcript.activeRevisionId || 'original' } })
          note(t('proof.saved').replace('{id}', data.revision.id)); await load(data.revision.id); onChanged?.()
        } catch (err) { note(t('action.failed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const regenerate = async () => {
        if (dirty) { note(t('proof.needSave'), true); return }
        setBusy('regen')
        try {
          const data = await api(`/tasks/${encodeURIComponent(taskId)}/regenerate`, { method: 'POST', body: { revisionId: proof?.transcript?.activeRevisionId || 'original' } })
          note(t('proof.regenSubmitted').replace('{id}', data.task.id)); onChanged?.()
        } catch (err) { note(t('action.failed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const filtered = query.trim()
        ? active.map((seg, index) => ({ ...seg, index })).filter((seg) => seg.text.toLowerCase().includes(query.trim().toLowerCase()))
        : active.map((seg, index) => ({ ...seg, index })).slice(0, 120)
      return h('div', { className: 'bn-card bn-proof', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
        h('div', { className: 'bn-row between' }, h('h3', { style: { margin: 0 } }, t('proof.title')), h('span', { className: 'bn-sub' }, t('proof.originalWarning'))),
        message?.text ? h('div', { className: 'bn-msg' + (message.error ? ' error' : '') }, message.text) : null,
        loading ? h('div', { className: 'bn-empty' }, t('proof.loading')) : null,
        error ? h('div', { className: 'bn-msg error bn-row' }, h('span', null, t('loadFailed').replace('{error}', error)), h('button', { className: 'bn-btn small', onClick: () => void load(revisionChoice || null) }, t('proof.retryLoad'))) : null,
        proof?.transcript ? h('div', { className: 'bn-row' },
          h('span', { className: 'bn-sub' }, `${t('proof.source')}: ${proof.transcript.originalSource === 'asr' ? 'Whisper / ASR' : proof.transcript.originalSource || 'unknown'}${proof.transcript.language ? ' · ' + proof.transcript.language : ''} · ${proof.transcript.originalSegments.length} 段`),
          proof.transcript.revisions.length ? h('label', { className: 'bn-row', style: { gap: '4px' } },
            h('span', { className: 'bn-sub' }, t('proof.revision')),
            h('select', { className: 'bn-select', style: { width: 'auto' }, value: revisionChoice, onChange: (e) => { if (dirty && !window.confirm(t('proof.discardConfirm'))) return; setRevisionChoice(e.target.value); void load(e.target.value || 'original') } },
              h('option', { value: '' }, t('proof.revisionOriginal')),
              proof.transcript.revisions.map((rev) => h('option', { key: rev.id, value: rev.id }, `${rev.id} · ${rev.editCount} 段`)))) : h('span', { className: 'bn-sub' }, t('proof.noRevision')),
        ) : null,
        proof?.transcript ? h('div', { className: 'bn-filter' },
          h(Field, { label: t('proof.query') }, h('input', { className: 'bn-input', value: query, onChange: (e) => setQuery(e.target.value) })),
          h(Field, { label: t('proof.replace') }, h('input', { className: 'bn-input', value: replacement, onChange: (e) => setReplacement(e.target.value) })),
          h('div', { className: 'bn-row' }, h('button', { className: 'bn-btn', onClick: replaceAll, disabled: !query.trim() }, t('proof.replaceAll'))),
        ) : null,
        proof?.transcript ? h('div', { className: 'bn-row' },
          h('button', { className: 'bn-btn', onClick: undo, disabled: !history.length }, t('proof.undo')),
          h('button', { className: 'bn-btn', onClick: restore, disabled: !dirty }, t('proof.restore')),
          h('button', { className: 'bn-btn primary', onClick: () => void save(), disabled: Boolean(busy) || !dirty }, t('proof.save')),
          h('button', { className: 'bn-btn', onClick: () => void regenerate(), disabled: Boolean(busy) || dirty }, t('proof.regenerate')),
        ) : null,
        proof?.transcript ? h('div', { className: 'bn-list-scroll' },
          filtered.length ? filtered.map((seg) => h('div', { key: seg.index, className: 'bn-seg' },
            h('div', { className: 'bn-num' }, '#' + (seg.index + 1)),
            h('div', { className: 'bn-time' }, fmtTime(seg.start)),
            h('div', null, h('textarea', { className: 'bn-textarea', rows: 2, value: edits[seg.index] !== undefined ? edits[seg.index] : seg.text, onChange: (e) => setEdit(seg.index, e.target.value), 'aria-label': `segment ${seg.index + 1}` })),
          )) : h('div', { className: 'bn-empty' }, t('proof.noSegments')),
          (!query.trim() && active.length > 120) ? h('div', { className: 'bn-empty' }, t('proof.more').replace('{shown}', '120').replace('{total}', String(active.length))) : null,
        ) : null,
      )
    }

    function AssetView({ t, assetId, initialGenerationId, highlight, onBack, onOpenReview }) {
      const [asset, setAsset] = useState(null)
      const [selectedId, setSelectedId] = useState(initialGenerationId || '')
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [busy, setBusy] = useState('')
      const [message, setMessage] = useState(null)
      const [tagInput, setTagInput] = useState('')
      const [showProof, setShowProof] = useState(false)
      const [reload, setReload] = useState(0)
      useEffect(() => { setSelectedId(initialGenerationId || ''); setShowProof(false); setTagInput('') }, [assetId, initialGenerationId])
      useEffect(() => {
        let alive = true
        setLoading(true); setError('')
        const query = selectedId ? `?generation=${encodeURIComponent(selectedId)}` : ''
        api('/library/assets/' + encodeURIComponent(assetId) + query).then((data) => {
          if (!alive) return
          setAsset(data.asset); setLoading(false)
        }).catch((err) => { if (alive) { setError(err?.message || String(err)); setLoading(false) } })
        return () => { alive = false }
      }, [assetId, selectedId, reload])
      if (loading && !asset) return h('div', { className: 'bn-empty' }, t('course.asset.loading'))
      if (error) return h('div', { className: 'bn-msg error' }, t('course.loadFailed').replace('{error}', error))
      if (!asset) return null
      const currentId = selectedId || asset.selectedGenerationId
      const gen = asset.generations?.find((item) => item.id === currentId) || asset.generations?.[0] || null
      const noteDoc = asset.noteDoc || null
      const notify = (text, isError = false) => setMessage({ text, error: isError })
      const updateTags = async (nextTags, success = null) => {
        setBusy('tags')
        try { await api('/library/assets/' + encodeURIComponent(assetId) + '/tags', { method: 'POST', body: { tags: nextTags } }); if (success) notify(success); setReload((n) => n + 1) }
        catch (err) { notify(t('action.failed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const addTag = () => {
        const clean = tagInput.trim()
        if (!clean) return
        const tags = [...(asset.tags || [])]
        for (const part of clean.split(/[,，]/).map((x) => x.trim()).filter(Boolean)) if (!tags.includes(part)) tags.push(part)
        setTagInput('')
        void updateTags(tags.slice(0, 10))
      }
      const generate = async () => {
        if (!gen) return
        setBusy('generate'); notify(t('course.asset.generating'))
        try {
          const data = await api('/study/packs/generate', { method: 'POST', body: { generationId: gen.id } })
          notify(t('course.asset.generated').replace('{cards}', String(data.pack.cards.length)).replace('{quizzes}', String(data.pack.quizzes.length)))
          setReload((n) => n + 1)
        } catch (err) { notify(t('course.asset.packFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const exportPack = async (pack, format) => {
        try { await downloadApiFile(`/study/export?packId=${encodeURIComponent(pack.id)}&format=${format}`, `${pack.id}.${format}`) }
        catch (err) { notify(t('action.failed').replace('{error}', err?.message || err), true) }
      }
      const openPdf = () => { if (gen) window.open(API_BASE + '/library/generations/' + encodeURIComponent(gen.id) + '/pdf', '_blank', 'noopener') }
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
        h('div', null, h('button', { className: 'bn-btn small', onClick: onBack }, '← ' + t('course.back'))),
        h('div', { className: 'bn-asset-head' },
          h('div', null,
            h('h2', null, asset.title || gen?.title || '—'),
            h('div', { className: 'bn-asset-meta' }, `${gen?.courseName || asset.courseName || ''} · v${gen?.version ?? '—'} · ${fmtDateTime(gen?.completedAt || gen?.createdAt)}${gen?.revisionId ? ' · ' + gen.revisionId : ''}`),
            h('div', { className: 'bn-mono' }, gen?.pdfPath || t('course.asset.noPdf')),
            gen?.pdfMissing ? h('div', { className: 'bn-sub' }, t('course.asset.pdfMissing')) : null,
          ),
          h('div', { className: 'bn-asset-actions' },
            gen && !gen.pdfMissing ? h('button', { className: 'bn-btn small', onClick: openPdf }, t('course.asset.openPdf')) : null,
            gen ? h('button', { className: 'bn-btn small primary', disabled: Boolean(busy), onClick: () => void generate() }, busy === 'generate' ? t('course.asset.generating') : t('course.asset.generate')) : null,
            gen ? h('button', { className: 'bn-btn small', onClick: () => setShowProof((x) => !x) }, showProof ? t('course.asset.closeProof') : t('course.asset.proof')) : null,
            asset.packs?.length ? h('button', { className: 'bn-btn small', onClick: () => onOpenReview(gen?.courseId || null) }, t('course.asset.review')) : null,
          ),
        ),
        message?.text ? h('div', { className: 'bn-msg' + (message.error ? ' error' : '') }, message.text) : null,
        h('div', { className: 'bn-row' },
          h('span', { className: 'bn-sub' }, t('course.asset.version')),
          h('select', { className: 'bn-select', style: { width: 'auto', maxWidth: '480px' }, value: currentId || '', onChange: (e) => { setSelectedId(e.target.value); setShowProof(false) } },
            (asset.generations || []).map((item) => h('option', { key: item.id, value: item.id }, `v${item.version ?? '?'} · ${fmtDateTime(item.completedAt || item.createdAt)} · ${item.courseName || ''} · ${item.revisionId || 'original'}`))),
        ),
        h('div', { className: 'bn-card' },
          h('h3', null, t('course.asset.tags')),
          h('div', { className: 'bn-chip-row' },
            (asset.tags || []).length ? asset.tags.map((tag) => h('span', { key: tag, className: 'bn-chip' }, tag, h('button', { onClick: () => void updateTags(asset.tags.filter((x) => x !== tag)), disabled: Boolean(busy), 'aria-label': 'remove ' + tag }, '×'))) : h('span', { className: 'bn-sub' }, t('course.asset.tagsEmpty')),
          ),
          h('div', { className: 'bn-row', style: { marginTop: '8px' } },
            h('input', { className: 'bn-input', style: { maxWidth: '320px' }, value: tagInput, placeholder: t('course.asset.tagsHint'), onChange: (e) => setTagInput(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); addTag() } } }),
            h('button', { className: 'bn-btn small', onClick: addTag, disabled: Boolean(busy) || !tagInput.trim() }, t('course.asset.addTag')),
          ),
        ),
        h('div', { className: 'bn-card' },
          h('h3', null, t('course.asset.summary')),
          h('p', { className: 'bn-sub', style: { margin: 0 } }, gen?.summary || asset.latestSummary || ''),
        ),
        h('div', { className: 'bn-section' },
          h('h3', null, t('course.asset.knowledge')),
          noteDoc?.blocks?.length ? h('div', { className: 'bn-note-blocks' },
            noteDoc.blocks.filter((block) => block.section || block.kind === 'heading').map((block) => h('div', { key: block.id, id: block.id, className: 'bn-block ' + block.kind + (block.section ? '' : ' meta') },
              block.kind === 'heading' ? h('h4', null, h(Highlighted, { text: block.text, query: highlight })) : h('p', null, h(Highlighted, { text: block.text, query: highlight })),
            )),
          ) : h('div', { className: 'bn-card bn-empty' }, t('course.asset.noDoc')),
        ),
        h('div', { className: 'bn-section' },
          h('h3', null, t('course.asset.packs')),
          asset.packs?.length ? h('div', { className: 'bn-card' }, asset.packs.map((pack) => h('div', { key: pack.id, className: 'bn-pack' },
            h('div', { className: 'grow' },
              h('b', null, t('course.asset.packSummary').replace('{cards}', String(pack.cardCount)).replace('{quizzes}', String(pack.quizCount)).replace('{due}', String(pack.dueCount))),
              h('div', { className: 'bn-sub' }, `${fmtDateTime(pack.createdAt)} · ${pack.model || ''} · ${pack.sourceRevisionId || 'original'}`),
            ),
            h('div', { className: 'bn-asset-actions' },
              h('button', { className: 'bn-btn small', onClick: () => void exportPack(pack, 'md') }, t('course.asset.exportMd')),
              h('button', { className: 'bn-btn small', onClick: () => void exportPack(pack, 'tsv') }, t('course.asset.exportTsv')),
            ),
          ))) : h('div', { className: 'bn-card bn-empty' }, t('course.asset.packsEmpty')),
        ),
        showProof && gen ? h(ProofPanel, { t, taskId: gen.id, onChanged: () => setReload((n) => n + 1) }) : null,
      )
    }

    function BatchView({ t, onOpenAsset }) {
      const [url, setUrl] = useState('')
      const [source, setSource] = useState(null)
      const [selectedPages, setSelectedPages] = useState([])
      const [rangeText, setRangeText] = useState('')
      const [courses, setCourses] = useState([])
      const [selectedCourseId, setSelectedCourseId] = useState('')
      const [targetFolder, setTargetFolder] = useState('')
      const [batches, setBatches] = useState([])
      const [inspectBusy, setInspectBusy] = useState(false)
      const [createBusy, setCreateBusy] = useState(false)
      const [actionBusy, setActionBusy] = useState('')
      const [message, setMessage] = useState(null)
      const loadBatches = useCallback(async () => {
        try { const data = await api('/batches'); setBatches(data.batches || []) } catch (err) { }
      }, [])
      useEffect(() => {
        let alive = true
        api('/library/overview').then((data) => { if (alive) setCourses(data.courses || []) }).catch(() => {})
        void loadBatches()
        const timer = setInterval(() => { if (alive) void loadBatches() }, 4000)
        return () => { alive = false; clearInterval(timer) }
      }, [loadBatches])
      const notify = (text, error = false) => setMessage({ text, error })
      const inspect = async () => {
        if (!url.trim()) return
        setInspectBusy(true); notify('')
        try {
          const data = await api('/batches/inspect', { method: 'POST', body: { url: url.trim() } })
          setSource(data.source)
          setSelectedPages(data.source?.items?.slice(0, 1).map((item) => Number(item.page)) || [])
          setRangeText('')
        } catch (err) { notify(t('batch.inspectFailed').replace('{error}', err?.message || err), true) }
        finally { setInspectBusy(false) }
      }
      const togglePage = (page) => setSelectedPages((prev) => prev.includes(page) ? prev.filter((p) => p !== page) : [...prev, page].sort((a, b) => a - b))
      const applyRange = () => {
        try {
          const pages = parsePageTokensClient(rangeText)
          const available = new Set((source?.items || []).map((item) => Number(item.page)))
          const unknown = pages.filter((page) => !available.has(page))
          if (unknown.length) throw new Error('不存在的分P：' + unknown.slice(0, 8).join('、'))
          setSelectedPages(pages)
        } catch (err) { notify(err?.message || String(err), true) }
      }
      const createBatch = async () => {
        if (!source) { notify(t('batch.noSource'), true); return }
        if (!selectedPages.length) { notify(t('batch.pagesRequired'), true); return }
        const chosen = courses.find((course) => course.id === selectedCourseId)
        let folder = targetFolder.trim()
        if (chosen?.folderPath) folder = chosen.folderPath
        if (!folder) { notify(t('batch.targetRequired'), true); return }
        setCreateBusy(true); notify('')
        try {
          const body = { url: url.trim(), selection: { pages: selectedPages }, targetFolder: folder }
          if (chosen?.name && chosen.folderPath) body.courseName = chosen.name
          const data = await api('/batches', { method: 'POST', body })
          notify(t('batch.created').replace('{id}', data.batch.id))
          setSource(null); setSelectedPages([]); setRangeText(''); setUrl('')
          await loadBatches()
        } catch (err) { notify(t('batch.createFailed').replace('{error}', err?.message || err), true) }
        finally { setCreateBusy(false) }
      }
      const batchAction = async (id, action, itemId = null) => {
        setActionBusy(id + ':' + action + ':' + (itemId || ''))
        try {
          const path = itemId ? `/batches/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}/skip` : `/batches/${encodeURIComponent(id)}/${action}`
          const data = action === 'overview' ? await api(`/batches/${encodeURIComponent(id)}/overview`, { method: 'POST', body: {} }) : await api(path, { method: 'POST', body: {} })
          if (data.batch) setBatches((prev) => prev.map((batch) => batch.id === id ? data.batch : batch))
          else await loadBatches()
        } catch (err) { notify(t('batch.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setActionBusy('') }
      }
      const folderCourses = courses.filter((course) => course.folderPath)
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
        h('div', { className: 'bn-sub' }, t('batch.subtitle')),
        message?.text ? h('div', { className: 'bn-msg' + (message.error ? ' error' : '') }, message.text) : null,
        h('div', { className: 'bn-batch-panel' },
          h('h3', null, t('batch.title')),
          h('label', { className: 'bn-field' }, h('span', null, t('batch.url')),
            h('div', { className: 'bn-row' },
              h('input', { className: 'bn-input', style: { flex: '1', minWidth: '260px' }, value: url, placeholder: 'https://www.bilibili.com/video/BV…', onChange: (e) => setUrl(e.target.value) }),
              h('button', { className: 'bn-btn primary', disabled: inspectBusy || !url.trim(), onClick: () => void inspect() }, inspectBusy ? t('batch.inspecting') : t('batch.inspect')),
            )),
          source ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
            h('div', { className: 'bn-sub' }, t('batch.source').replace('{title}', source.title || '').replace('{total}', String(source.total || source.items?.length || 0))),
            source.truncated ? h('div', { className: 'bn-msg' }, t('batch.truncated').replace('{total}', String(source.items?.length || 0))) : null,
            h('div', { className: 'bn-row' },
              h('span', { className: 'bn-sub' }, t('batch.select')),
              h('button', { className: 'bn-btn small', onClick: () => setSelectedPages((source.items || []).map((item) => Number(item.page))) }, t('batch.all')),
              h('button', { className: 'bn-btn small', onClick: () => setSelectedPages([]) }, t('batch.clear')),
              h('input', { className: 'bn-input', style: { maxWidth: '210px' }, value: rangeText, placeholder: t('batch.rangePlaceholder'), onChange: (e) => setRangeText(e.target.value) }),
              h('button', { className: 'bn-btn small', onClick: applyRange }, t('batch.applyRange')),
            ),
            h('div', { className: 'bn-batch-pages' },
              (source.items || []).map((item) => h('label', { key: item.page, className: 'bn-page-check' + (selectedPages.includes(Number(item.page)) ? ' on' : '') },
                h('input', { type: 'checkbox', checked: selectedPages.includes(Number(item.page)), onChange: () => togglePage(Number(item.page)) }),
                h('span', null, `P${item.page} · ${item.title || '—'}`),
              )),
            ),
            h('label', { className: 'bn-field' }, h('span', null, t('batch.target')),
              h('select', { className: 'bn-select', value: selectedCourseId, onChange: (e) => { setSelectedCourseId(e.target.value); setTargetFolder('') } },
                h('option', { value: '' }, t('batch.targetCustom')),
                folderCourses.map((course) => h('option', { key: course.id, value: course.id }, `${course.name} · ${course.folderPath}`)),
              )),
            !selectedCourseId ? h('input', { className: 'bn-input', value: targetFolder, placeholder: t('batch.targetPlaceholder'), onChange: (e) => setTargetFolder(e.target.value) }) : null,
            h('div', { className: 'bn-row' },
              h('button', { className: 'bn-btn primary', disabled: createBusy || !selectedPages.length, onClick: () => void createBatch() }, createBusy ? t('batch.creating') : t('batch.create')),
              h('span', { className: 'bn-sub' }, `${selectedPages.length} / ${source.items?.length || 0} P`),
            ),
          ) : null,
        ),
        h('div', { className: 'bn-section' },
          h('div', { className: 'bn-section-head' }, h('h3', null, t('batch.list')), h('button', { className: 'bn-btn small', onClick: () => void loadBatches() }, t('batch.refresh'))),
          !batches.length ? h('div', { className: 'bn-card bn-empty' }, t('batch.empty')) : batches.map((batch) => {
            const overview = batch.overview || { status: 'none' }
            const terminal = ['completed', 'partial', 'failed', 'cancelled'].includes(batch.status)
            return h('div', { key: batch.id, className: 'bn-batch-card' },
              h('div', { className: 'bn-batch-head' },
                h('div', null,
                  h('div', { className: 'bn-row' }, h('h3', { style: { margin: 0 } }, batch.title || batch.url || batch.id), h('span', { className: 'bn-badge ' + (batch.status === 'paused' ? 'interrupted' : batch.status) }, batchStatusLabel(t, batch.status))),
                  h('div', { className: 'bn-sub' }, `${batch.id} · ${batch.courseName || ''} · ${fmtDateTime(batch.createdAt)} · ${t('batch.progress').replace('{done}', String(batch.counts?.completed || 0)).replace('{total}', String(batch.totalCount || 0))}`),
                ),
                h('div', { className: 'bn-asset-actions' },
                  !terminal && batch.status !== 'paused' ? h('button', { className: 'bn-btn small', disabled: Boolean(actionBusy), onClick: () => void batchAction(batch.id, 'pause') }, t('batch.pause')) : null,
                  batch.status === 'paused' ? h('button', { className: 'bn-btn small primary', disabled: Boolean(actionBusy), onClick: () => void batchAction(batch.id, 'resume') }, t('batch.resume')) : null,
                  terminal && (batch.counts?.completed || 0) > 0 ? h('button', { className: 'bn-btn small', disabled: Boolean(actionBusy) || overview.status === 'pending', onClick: () => void batchAction(batch.id, 'overview') }, t('batch.overviewGen')) : null,
                ),
              ),
              h('div', { className: 'bn-progress-bar' }, h('span', { style: { width: `${batch.totalCount ? Math.round(((batch.counts?.completed || 0) / batch.totalCount) * 100) : 0}%` } })),
              overview.status === 'ready' ? h('div', { className: 'bn-row' },
                h('span', { className: 'tag' }, t('batch.overviewReady')),
                h('span', { className: 'bn-sub' }, t('batch.overviewVersion').replace('{version}', String(overview.version || 1))),
                h('button', { className: 'bn-btn small', onClick: () => window.open(API_BASE + '/batches/' + encodeURIComponent(batch.id) + '/overview.pdf', '_blank', 'noopener') }, t('batch.overviewOpen')),
              ) : overview.status === 'pending' ? h('div', { className: 'bn-sub' }, t('batch.overviewPending')) : overview.status === 'failed' ? h('div', { className: 'bn-msg error' }, t('batch.overviewError').replace('{error}', overview.error || ''), overview.markdownPath ? ` · ${t('batch.overviewDraft').replace('{path}', overview.markdownPath)}` : '') : h('div', { className: 'bn-sub' }, t('batch.overviewNone')),
              batch.items.map((item) => {
                const openId = item.taskId || (item.reused ? item.reusedTaskId : null)
                return h('div', { key: item.id, className: 'bn-batch-item-row' },
                  h('span', { className: 'tag gray' }, 'P' + item.page),
                  h('div', { className: 'batch-summary' },
                    h('div', null, item.title || '—'),
                    item.error ? h('div', { className: 'bn-sub' }, item.error) : item.skipReason ? h('div', { className: 'bn-sub' }, item.skipReason) : null,
                    item.reused ? h('div', { className: 'bn-sub' }, t('batch.itemReused')) : null,
                    item.recordDeleted ? h('div', { className: 'bn-sub' }, t('batch.recordDeleted')) : null,
                  ),
                  h('span', { className: 'bn-badge ' + (item.status === 'paused' ? 'interrupted' : item.status === 'skipped' ? 'cancelled' : item.status) }, batchStatusLabel(t, item.status)),
                  h('div', { className: 'bn-asset-actions' },
                    !terminal && !['completed', 'failed', 'cancelled', 'skipped', 'interrupted'].includes(item.status) ? h('button', { className: 'bn-btn small', disabled: Boolean(actionBusy), onClick: () => void batchAction(batch.id, 'skip', item.id) }, t('batch.skip')) : null,
                    item.status === 'interrupted' && batch.status === 'paused' ? h('button', { className: 'bn-btn small', disabled: Boolean(actionBusy), onClick: () => void batchAction(batch.id, 'resume') }, t('batch.resume')) : null,
                    openId && item.status === 'completed' ? h('button', { className: 'bn-btn small', onClick: () => window.open(API_BASE + '/library/generations/' + encodeURIComponent(openId) + '/pdf', '_blank', 'noopener') }, t('batch.openPdf')) : null,
                  ),
                )
              }),
            )
          }),
        ),
      )
    }

    function ReviewView({ t, courseId, onBack }) {
      const [items, setItems] = useState([])
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const [message, setMessage] = useState(null)
      const [revealed, setRevealed] = useState(false)
      const [quizResult, setQuizResult] = useState(null)
      const [chosenIndex, setChosenIndex] = useState(null)
      const load = useCallback(async () => {
        setLoading(true); setError('')
        try {
          const params = new URLSearchParams(); params.set('limit', '100')
          if (courseId) params.set('courseId', courseId)
          const data = await api('/study/due?' + params.toString())
          setItems(data.items || []); setRevealed(false); setQuizResult(null); setChosenIndex(null); setMessage(null)
        } catch (err) { setError(err?.message || String(err)) }
        finally { setLoading(false) }
      }, [courseId])
      useEffect(() => { void load() }, [load])
      const current = items[0] || null
      const notify = (text, isError = false) => setMessage({ text, error: isError })
      const next = () => { setItems((prev) => prev.slice(1)); setRevealed(false); setQuizResult(null); setChosenIndex(null); setMessage(null) }
      const review = async (rating) => {
        if (!current || busy) return
        setBusy(true); notify('')
        try {
          await api('/study/review', { method: 'POST', body: { itemId: current.id, rating } })
          next()
        } catch (err) { notify(t('action.failed').replace('{error}', err?.message || err), true) }
        finally { setBusy(false) }
      }
      const answerQuiz = async (index) => {
        if (!current || busy || quizResult) return
        setBusy(true); setChosenIndex(index); notify('')
        try {
          const data = await api('/study/quiz/attempt', { method: 'POST', body: { quizId: current.contentId, answerIndex: index } })
          setQuizResult(data)
        } catch (err) { notify(t('action.failed').replace('{error}', err?.message || err), true); setChosenIndex(null) }
        finally { setBusy(false) }
      }
      if (loading && !items.length) return h('div', { className: 'bn-empty' }, t('loading'))
      if (error) return h('div', { className: 'bn-msg error' }, t('loadFailed').replace('{error}', error))
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '860px' } },
        h('div', { className: 'bn-row between' },
          h('div', { className: 'bn-row' }, h('button', { className: 'bn-btn small', onClick: onBack }, '← ' + t('course.back')), h('h3', { style: { margin: 0 } }, current?.courseName ? `${t('course.tab.review')} · ${current.courseName}` : t('course.tab.review'))),
          h('span', { className: 'bn-badge running' }, `${items.length}`),
        ),
        message?.text ? h('div', { className: 'bn-msg' + (message.error ? ' error' : '') }, message.text) : null,
        !current ? h('div', { className: 'bn-card bn-empty' }, t('review.empty')) : h('div', { className: 'bn-study-card' },
          h('div', { className: 'bn-row between' }, h('span', { className: 'tag' }, current.kind === 'quiz' ? t('review.quiz') : t('review.card')), h('span', { className: 'bn-sub' }, `${current.courseName || ''} · ${fmtDateTime(current.dueAt)}`)),
          current.kind === 'card' ? h('div', { className: 'bn-study-front' }, current.front) : h('div', { className: 'bn-study-front' }, current.question),
          current.kind === 'card'
            ? (revealed ? h('div', { className: 'bn-study-answer' }, current.back) : h('button', { className: 'bn-btn primary', onClick: () => setRevealed(true) }, t('review.show')))
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
              current.options.map((option, index) => {
                let cls = 'bn-option'
                if (quizResult) {
                  if (index === quizResult.answerIndex) cls += ' correct'
                  if (chosenIndex === index && !quizResult.correct) cls += ' wrong'
                }
                return h('button', { key: index, className: cls, disabled: busy || Boolean(quizResult), onClick: () => void answerQuiz(index) }, `${String.fromCharCode(65 + index)}. ${option}`)
              }),
              quizResult ? h('div', { className: 'bn-study-answer' },
                h('b', null, quizResult.correct ? t('review.correct') : t('review.wrong')),
                `　${t('review.answer')}: ${String.fromCharCode(65 + quizResult.answerIndex)}. ${current.options[quizResult.answerIndex]}`,
                quizResult.explanation ? h('div', { style: { marginTop: '5px' } }, `${t('review.explanation')}: ${quizResult.explanation}`) : null,
              ) : null,
            ),
          current.kind === 'quiz'
            ? (quizResult ? h(EvidenceList, { item: current }) : null)
            : (revealed ? h(EvidenceList, { item: current }) : null),
          current.kind === 'card'
            ? (revealed ? h('div', { className: 'bn-ratings' },
              h('button', { className: 'bn-rating again', disabled: busy, onClick: () => void review('again') }, t('review.again')),
              h('button', { className: 'bn-rating', disabled: busy, onClick: () => void review('hard') }, t('review.hard')),
              h('button', { className: 'bn-rating good', disabled: busy, onClick: () => void review('good') }, t('review.good')),
              h('button', { className: 'bn-rating', disabled: busy, onClick: () => void review('easy') }, t('review.easy')),
            ) : null)
            : (quizResult ? h('button', { className: 'bn-btn primary', onClick: next }, t('review.next')) : null),
        ),
      )
    }

    function CourseCenterPage({ t }) {
      const [view, setView] = useState({ type: 'home' })
      const [lastCourseId, setLastCourseId] = useState(null)
      const [searchQ, setSearchQ] = useState('')
      const [searchOpen, setSearchOpen] = useState(false)
      const [search, setSearch] = useState(null)
      const [refreshKey, setRefreshKey] = useState(0)
      useEffect(() => {
        const q = searchQ.trim()
        if (!q) { setSearch(null); return }
        let alive = true
        const timer = setTimeout(async () => {
          setSearch({ q, loading: true, results: [], total: 0, error: '' })
          try {
            const data = await api('/library/search?q=' + encodeURIComponent(q) + '&limit=30')
            if (alive) setSearch({ q, loading: false, results: data.results || [], total: data.total || 0, error: '' })
          } catch (err) { if (alive) setSearch({ q, loading: false, results: [], total: 0, error: err?.message || String(err) }) }
        }, 280)
        return () => { alive = false; clearTimeout(timer) }
      }, [searchQ])
      const openAsset = (assetId, generationId = null, highlight = '', courseId = undefined) => {
        setSearchOpen(false)
        setLastCourseId(courseId === undefined ? null : courseId)
        setView({ type: 'asset', assetId, generationId, highlight })
        void api('/library/assets/' + encodeURIComponent(assetId) + '/open', { method: 'POST', body: { generationId: generationId || null } }).catch(() => {})
      }
      const openCourse = (courseId) => { setLastCourseId(courseId); setSearchOpen(false); setView({ type: 'course', courseId }) }
      const goHome = () => { setSearchOpen(false); setView({ type: 'home' }) }
      const goBatch = () => { setSearchOpen(false); setView({ type: 'batch' }) }
      const goReview = (courseId = null) => { setSearchOpen(false); setView({ type: 'review', courseId }) }
      const activeTab = view.type === 'batch' ? 'batch' : view.type === 'review' ? 'review' : 'courses'
      return h('div', { className: 'bn-course-page' },
        h('div', { className: 'bn-course-top' },
          h('div', null, h('div', { className: 'bn-course-kicker' }, t('course.kicker')), h('h2', { className: 'bn-course-title' }, t('course.title'))),
          h('div', { className: 'bn-course-actions' },
            h('input', { className: 'bn-input bn-course-search', value: searchQ, placeholder: t('course.searchPlaceholder'), onFocus: () => setSearchOpen(true), onChange: (e) => { setSearchQ(e.target.value); setSearchOpen(true) } }),
            h('button', { className: 'bn-tab' + (activeTab === 'courses' ? ' active' : ''), onClick: goHome }, t('course.tab.courses')),
            h('button', { className: 'bn-tab' + (activeTab === 'batch' ? ' active' : ''), onClick: goBatch }, t('course.tab.batch')),
            h('button', { className: 'bn-tab' + (activeTab === 'review' ? ' active' : ''), onClick: () => goReview(null) }, t('course.tab.review')),
            h('button', { className: 'bn-btn small', onClick: () => setRefreshKey((n) => n + 1) }, t('course.refresh')),
          ),
        ),
        searchOpen && searchQ.trim() ? h('div', { className: 'bn-search-results' },
          h('div', { className: 'bn-section-head' }, h('h3', null, t('course.search.results').replace('{q}', searchQ.trim()).replace('{count}', String(search?.total || 0))), h('span', { className: 'bn-sub' }, t('course.search.hint'))),
          search?.loading ? h('div', { className: 'bn-empty' }, t('loading')) : null,
          search?.error ? h('div', { className: 'bn-msg error' }, t('action.failed').replace('{error}', search.error)) : null,
          search && !search.loading && !search.error ? (search.results.length ? search.results.map((hit) => h('button', { key: hit.generationId, className: 'bn-search-hit', onClick: () => openAsset(hit.assetId, hit.generationId, searchQ.trim(), hit.courseId) },
            h('b', null, hit.title || '—'),
            h('div', { className: 'path' }, `${hit.courseName || ''} · v${hit.version ?? '—'}${hit.section ? ' · ' + hit.section : ''}`),
            h('div', { className: 'snippet' }, hit.snippet || hit.summary || ''),
          )) : h('div', { className: 'bn-empty' }, t('course.search.empty'))) : null,
        ) : null,
        view.type === 'home' ? h(HomeView, { t, refreshKey, onOpenCourse: openCourse, onOpenAsset: openAsset, onOpenBatch: goBatch, onOpenReview: goReview }) : null,
        view.type === 'course' ? h(CourseView, { t, courseId: view.courseId, onBack: goHome, onOpenAsset: (assetId, generationId) => openAsset(assetId, generationId, '', view.courseId), onOpenReview: goReview }) : null,
        view.type === 'asset' ? h(AssetView, { t, assetId: view.assetId, initialGenerationId: view.generationId, highlight: view.highlight, onBack: () => lastCourseId ? openCourse(lastCourseId) : goHome(), onOpenReview: goReview }) : null,
        view.type === 'batch' ? h(BatchView, { t, onOpenAsset: openAsset }) : null,
        view.type === 'review' ? h(ReviewView, { t, courseId: view.courseId, onBack: () => lastCourseId ? openCourse(lastCourseId) : goHome() }) : null,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: dict, 'zh-CN': dict, en }), 'dsh-notes: dictionaries')
        ctx.effect(() => {
          if (typeof document === 'undefined') return
          const selector = 'style[data-dsh-notes-css]'
          if (document.querySelector(selector)) return
          const style = document.createElement('style')
          style.setAttribute('data-dsh-notes-css', '1')
          style.textContent = CSS
          document.head.appendChild(style)
          return () => style.remove()
        }, 'dsh-notes: settings styles')
        const t = ctx.locale.bind(NS)
        let layout = null
        try {
          ctx.inject(['layout'], (scoped) => { layout = scoped.layout })
        } catch (error) { console.warn('[dsh-notes] layout service unavailable:', error?.message || error) }
        const openCourseCenter = () => { try { layout?.selectPanel?.('dsh-notes-course') } catch (error) { console.warn('[dsh-notes] cannot open course center:', error?.message || error) } }
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section', id: 'notes', order: 35, label: () => t('nav'), inject: () => ({ t, openCourseCenter }),
        }, BiliSettingsPage))
        try {
          ctx.inject(['layout'], (pageCtx) => {
            pageCtx.slots.inject('main', () => pageCtx.slots.register({
              name: 'main', key: 'dsh-notes-course', locale: NS, inject: () => ({ t }),
            }, CourseCenterPage))
            pageCtx.slots.inject('sidebar.panellist', () => pageCtx.slots.register({
              name: 'sidebar.panellist', id: 'dsh-notes-course', order: 12, label: () => t('course.nav'), locale: NS,
            }, CourseSidebarIcon))
          })
        } catch (error) {
          console.warn('[dsh-notes] course center slots unavailable; settings page remains usable:', error?.message || error)
        }
      },
    }
  },
})
