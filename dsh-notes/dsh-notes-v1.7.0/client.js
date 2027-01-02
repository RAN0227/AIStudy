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
    Object.assign(dict, {
      'v17.appSubtitle': '课程中心',
      'v17.close': '关闭',
      'v17.retry': '重试',
      'v17.searchPlaceholder': '搜索课程、知识点…',
      'v17.searchLoading': '正在搜索…',
      'v17.searchError': '搜索失败：{error}',
      'v17.nav.home': '继续学习',
      'v17.nav.courses': '全部课程',
      'v17.nav.review': '待复习',
      'v17.nav.batch': '批量整理',
      'v17.nav.recent': '最近打开',
      'v17.nav.foot': '索引与学习包都在本机。旧 PDF 不会被移动。',
      'v17.home.eyebrow': '继续 / 接着上次',
      'v17.home.title': '继续学习',
      'v17.home.subtitle': '把上次的进度接上，或先清掉今天到期的复习。',
      'v17.home.localIndex': '本地索引 · {count} 门课',
      'v17.home.continueLast': '上次打开',
      'v17.home.continueReading': '继续阅读',
      'v17.home.lastOpenedAt': '上次打开 {time}',
      'v17.home.noteFallback': '学习笔记',
      'v17.home.viewCourse': '查看课程',
      'v17.home.recentTitle': '最近学习',
      'v17.home.viewAll': '全部',
      'v17.home.view': '查看',
      'v17.home.coursesTitle': '全部课程',
      'v17.home.noRecent': '还没有打开过笔记。',
      'v17.home.noCourses': '还没有已完成的课程。',
      'v17.home.dueTitle': '今天要复习',
      'v17.home.dueCount': '{count} 项到期',
      'v17.home.dueMeta': '闪卡与短测 · 来自本机复习队列',
      'v17.home.startReview': '开始复习',
      'v17.home.pausedBatch': '批次已暂停 · {done} / {total} 完成',
      'v17.home.resumeFailed': '继续批次失败：{error}',
      'v17.home.retryFailed': '重试任务失败：{error}',
      'v17.home.reviewFirst': '先清掉到期项',
      'v17.home.reviewTitle': '今天有到期的闪卡与短测',
      'v17.home.reviewSub': '从复习队列开始，用主动回忆巩固已整理的课程。',
      'v17.home.courseFirst': '从课程开始',
      'v17.home.courseSub': '{videos} 个视频 · {versions} 个版本，打开课程继续阅读。',
      'v17.home.emptyTitle': '还没有学习笔记',
      'v17.home.emptyBody': '用 /note，或在批量整理里创建第一份课程笔记。',
      'v17.courses.eyebrow': '资料库 / 按课程归档',
      'v17.courses.title': '全部课程',
      'v17.courses.subtitle': '按保存文件夹聚合 · 共 {count} 门课程',
      'v17.courses.newBatch': '批量整理',
      'v17.courses.videos': '{count} 个视频',
      'v17.courses.versions': '{count} 个版本',
      'v17.courses.due': '待复习 {count}',
      'v17.courses.updated': '更新于 {date}',
      'v17.courses.open': '打开课程 →',
      'v17.courses.info': '课程身份是规范化后的保存文件夹；同名但不同文件夹不会合并。没有已完成笔记的文件夹不会出现在这里。',
      'v17.courses.emptyTitle': '还没有完成的笔记',
      'v17.courses.emptyBody': '开始批量整理，或用 /note 创建第一份课程笔记。',
      'v17.course.eyebrow': '课程 / 一门课的全部资产',
      'v17.course.back': '返回全部课程',
      'v17.course.crumb': '课程详情',
      'v17.course.startReview': '开始复习 · {count}',
      'v17.course.videos': '{count} 个视频',
      'v17.course.versions': '{count} 个版本',
      'v17.course.filter.all': '全部',
      'v17.course.filter.due': '待复习',
      'v17.course.filter.missing': 'PDF 缺失',
      'v17.course.sort': '按分P与最新更新排列',
      'v17.course.open': '打开',
      'v17.course.pdf': 'PDF',
      'v17.course.missing': 'PDF 缺失',
      'v17.course.pdfAvailable': 'PDF 可用',
      'v17.course.dueFilter': '待复习 {count}',
      'v17.course.noFiltered': '当前筛选下没有视频。',
      'v17.course.emptyBatch': '批量整理',
      'v17.asset.crumb': '笔记详情',
      'v17.asset.eyebrow': '笔记 / 当前版本',
      'v17.asset.backCourse': '返回课程',
      'v17.asset.toc': '本节目录',
      'v17.asset.versionLabel': '版本',
      'v17.asset.revision': '校对修订',
      'v17.asset.original': '原始',
      'v17.asset.searchHit': '搜索命中',
      'v17.asset.summary': '摘要',
      'v17.asset.packs': '学习包',
      'v17.asset.packsCount': '{count} 个学习包',
      'v17.asset.add': '添加',
      'v17.asset.missingPdf': 'PDF 文件缺失，记录路径：',
      'v17.asset.pdfPath': 'PDF',
      'v17.asset.pdfAvailable': '可用',
      'v17.batch.eyebrow': 'BATCH / 系列整理',
      'v17.batch.subtitle': '一次提交多个分P · 每个视频仍是独立 PDF · 同名不覆盖',
      'v17.batch.newBatch': '新建批次',
      'v17.batch.tab.records': '批次',
      'v17.batch.tab.trash': '回收站',
      'v17.batch.emptyTitle': '还没有批次记录',
      'v17.batch.emptyBody': '从公开视频的多P或合集开始，一次整理一系列笔记。',
      'v17.batch.trashEmpty': '回收站里没有批次记录。',
      'v17.batch.trashNote': '回收站中不提供永久删除；PDF、总览、子任务、缓存与学习包都还在原处。',
      'v17.batch.items': '子项详情 · {count}',
      'v17.batch.more': '更多操作',
      'v17.batch.moveTrash': '移入回收站',
      'v17.batch.deleteRecord': 'BATCH RECORD / 批次记录',
      'v17.batch.deleteTitle': '移入回收站？',
      'v17.batch.deleteBody': '将移除 1 条批次历史记录，不会删除这门课的任何产物。',
      'v17.batch.keepChildren': '保留 {count} 个子任务与版本',
      'v17.batch.keepPdfs': '保留 {count} 份视频 PDF',
      'v17.batch.keepOverview': '保留课程总览',
      'v17.batch.keepStudy': '保留缓存与学习包',
      'v17.batch.deleteRecover': '可在“批量整理 → 回收站”恢复；恢复后不会自动重跑任务或重生成总览。',
      'v17.batch.confirmDelete': '移入回收站',
      'v17.batch.confirmCancel': '取消',
      'v17.batch.movedTrash': '批次记录已移入回收站。',
      'v17.batch.restored': '批次记录已恢复。',
      'v17.batch.resumed': '批次已继续。',
      'v17.batch.overviewSubmitted': '课程总览生成已提交。',
      'v17.batch.actionFailed': '操作失败：{error}',
      'v17.batch.loadFailed': '读取批次失败：{error}',
      'v17.batch.pausedRestart': '应用重启后自动暂停；继续时沿用缓存并重新检查保存位置。',
      'v17.batch.new.eyebrow': '批量整理 / 新建批次',
      'v17.batch.new.title': '新建批次',
      'v17.batch.new.subtitle': '先读取分P，再确认分P、保存位置与写入预览。',
      'v17.batch.new.back': '返回批量整理',
      'v17.batch.new.source': '来源链接',
      'v17.batch.new.sourceHint': '支持 B 站多P 与 yt-dlp 可读取的合集',
      'v17.batch.new.sourceTitle': '《{title}》',
      'v17.batch.new.readDone': '已识别 {count} P',
      'v17.batch.new.selectPages': '选择分P',
      'v17.batch.new.selected': '已选 {selected} / {total} P',
      'v17.batch.new.all': '全选',
      'v17.batch.new.clear': '清空',
      'v17.batch.new.noSource': '读取链接后，在这里选择要整理的分P。',
      'v17.batch.new.destination': '保存到',
      'v17.batch.new.chooseExisting': '从已有课程选择…',
      'v17.batch.new.chooseFolder': '选择文件夹…',
      'v17.batch.new.checkPath': '检查路径',
      'v17.batch.new.checking': '正在检查路径…',
      'v17.batch.new.destinationHelp': '最终课程文件夹；不会额外创建“课程名”子文件夹。',
      'v17.batch.new.pathOk': '目录存在 · 可写',
      'v17.batch.new.pathInvalid': '路径不可用',
      'v17.batch.new.cancelNote': '在系统选择器中取消，不会改动当前保存位置。',
      'v17.batch.new.existingCourse': '已有课程',
      'v17.batch.new.newCourse': '新课程',
      'v17.batch.new.frozen': '保存位置在创建时冻结，不能中途更换。若选择已有课程，将复用课程索引和路径。',
      'v17.batch.new.picker': '原生目录选择',
      'v17.batch.new.manual': '手动输入路径',
      'v17.batch.new.manualHint': '如果宿主没有提供选择器，可以直接输入绝对路径后点击检查。',
      'v17.batch.new.pathPlaceholder': 'D:\\Study\\课程文件夹',
      'v17.batch.new.preview': 'WRITE PREVIEW / 写入预览',
      'v17.batch.new.pdfCount': '{count} 份独立 PDF',
      'v17.batch.new.overviewNote': '＋ 1 份课程总览（批次结束后生成；不合并单视频 PDF）',
      'v17.batch.new.direct': '直接写入',
      'v17.batch.new.noOverwrite': '同名自动加 _2 / _3，不覆盖已有文件。',
      'v17.batch.new.checkBefore': '目录存在与写权限检查通过后才创建批次。',
      'v17.batch.new.cancel': '取消',
      'v17.batch.new.pickerHelp': '由 DSH 客户端 uiWorkspace.pickDirectory() 打开系统选择器；插件不重造文件浏览器。',
      'v17.batch.new.sourceRequired': '请先读取来源并选择分P。',
      'v17.batch.new.pathRequired': '请先选择保存文件夹。',
      'v17.batch.new.destinationRequired': '请先选择保存文件夹并等待检查通过。',
      'v17.records.subtitle': '筛选、回收站、恢复、归属调整与安全清理；默认不移动、不删除 PDF。',
      'v17.records.selectedPage': '已选择当前页 {count} 条',
      'v17.records.selectedCount': '已选择 {count} 条',
      'v17.records.selectedAll': '已选择全部筛选结果 {count} 条',
      'v17.records.selectAll': '选择全部 {count} 条',
      'v17.records.selectHint': '勾选当前页，或选择全部筛选结果；改筛选会清空。',
      'v17.records.selectScope': '当前筛选',
      'v17.records.clearSelection': '清除选择',
      'v17.records.modalCounts': '可处理 {eligible} 条，跳过 {skipped} 条进行中的记录。',
      'v17.records.noneEligible': '所选记录中没有可处理的项。',
      'v17.records.filtersCleared': '筛选条件已变化，已清空选择。',
      'v17.records.selectionFailed': '读取完整筛选结果失败：{error}',
      'v17.records.confirmSoftDetailed': '将处理 {eligible} 条记录，跳过 {skipped} 条进行中的记录。PDF 与草稿保留，可在记录回收站恢复。',
      'v17.records.confirmRestoreDetailed': '将恢复 {count} 条记录。',
      'v17.records.col.record': '标题 / 任务号',
      'v17.records.col.course': '当前归属',
      'v17.records.col.status': '状态',
      'v17.records.col.version': '版本',
      'v17.records.page': '第 {page} / {pages} 页 · 每页 15 条',
      'v17.review.exit': '退出复习',
      'v17.review.badge': '待复习项',
      'v17.review.title': '今日复习',
      'v17.review.done': '本轮复习完成',
      'v17.review.doneBody': '已完成 {count} 个复习项；评分与结果已保存。',
      'v17.review.back': '返回课程',
      'v17.review.note': '翻卡后只出现一个决策区；退出不会丢队列。',
      'v17.review.hint.again': '没想起来',
      'v17.review.hint.hard': '想了很久',
      'v17.review.hint.good': '正常回忆',
      'v17.review.hint.easy': '脱口而出',
      'v17.review.time.again': '10 分钟',
      'v17.review.time.hard': '1 天',
      'v17.review.time.good': '3 天',
      'v17.review.time.easy': '7 天',
    })
    Object.assign(en, {
      'v17.appSubtitle': 'Course center',
      'v17.close': 'Close',
      'v17.retry': 'Retry',
      'v17.searchPlaceholder': 'Search courses, concepts…',
      'v17.searchLoading': 'Searching…',
      'v17.searchError': 'Search failed: {error}',
      'v17.nav.home': 'Continue',
      'v17.nav.courses': 'All courses',
      'v17.nav.review': 'Review',
      'v17.nav.batch': 'Batch',
      'v17.nav.recent': 'Recently opened',
      'v17.nav.foot': 'Indexes and study packs stay local. Old PDFs are never moved.',
      'v17.home.eyebrow': 'CONTINUE / Pick up where you left off',
      'v17.home.title': 'Continue learning',
      'v17.home.subtitle': 'Pick up your last note, or clear what is due today.',
      'v17.home.localIndex': 'Local index · {count} courses',
      'v17.home.continueLast': 'Last opened',
      'v17.home.continueReading': 'Continue reading',
      'v17.home.lastOpenedAt': 'Opened {time}',
      'v17.home.noteFallback': 'Study note',
      'v17.home.viewCourse': 'View course',
      'v17.home.recentTitle': 'Recent',
      'v17.home.viewAll': 'All',
      'v17.home.view': 'View',
      'v17.home.coursesTitle': 'All courses',
      'v17.home.noRecent': 'No notes opened yet.',
      'v17.home.noCourses': 'No completed courses yet.',
      'v17.home.dueTitle': 'Due today',
      'v17.home.dueCount': '{count} due',
      'v17.home.dueMeta': 'Flashcards and quizzes · local queue',
      'v17.home.startReview': 'Start review',
      'v17.home.pausedBatch': 'Batch paused · {done} / {total} done',
      'v17.home.resumeFailed': 'Could not resume batch: {error}',
      'v17.home.retryFailed': 'Could not retry task: {error}',
      'v17.home.reviewFirst': 'Clear what is due',
      'v17.home.reviewTitle': 'Flashcards and quizzes are due today',
      'v17.home.reviewSub': 'Start with active recall to strengthen your organized courses.',
      'v17.home.courseFirst': 'Start with a course',
      'v17.home.courseSub': '{videos} videos · {versions} versions. Open the course to continue.',
      'v17.home.emptyTitle': 'No study notes yet',
      'v17.home.emptyBody': 'Use /note, or create your first course note through Batch.',
      'v17.courses.eyebrow': 'LIBRARY / Organized by course',
      'v17.courses.title': 'All courses',
      'v17.courses.subtitle': 'Grouped by saved folder · {count} courses',
      'v17.courses.newBatch': 'Batch',
      'v17.courses.videos': '{count} videos',
      'v17.courses.versions': '{count} versions',
      'v17.courses.due': 'Due {count}',
      'v17.courses.updated': 'Updated {date}',
      'v17.courses.open': 'Open course →',
      'v17.courses.info': 'A course is a normalized saved folder. Same names in different folders stay separate. Folders without completed notes are not listed.',
      'v17.courses.emptyTitle': 'No completed notes yet',
      'v17.courses.emptyBody': 'Start a batch or use /note to create your first course note.',
      'v17.course.eyebrow': 'COURSE / All assets in one course',
      'v17.course.back': 'Back to all courses',
      'v17.course.crumb': 'Course details',
      'v17.course.startReview': 'Start review · {count}',
      'v17.course.videos': '{count} videos',
      'v17.course.versions': '{count} versions',
      'v17.course.filter.all': 'All',
      'v17.course.filter.due': 'Due',
      'v17.course.filter.missing': 'PDF missing',
      'v17.course.sort': 'By part and latest update',
      'v17.course.open': 'Open',
      'v17.course.pdf': 'PDF',
      'v17.course.missing': 'PDF missing',
      'v17.course.pdfAvailable': 'PDF available',
      'v17.course.dueFilter': 'Due {count}',
      'v17.course.noFiltered': 'No videos match this filter.',
      'v17.course.emptyBatch': 'Batch',
      'v17.asset.crumb': 'Note details',
      'v17.asset.eyebrow': 'NOTE / Current version',
      'v17.asset.backCourse': 'Back to course',
      'v17.asset.toc': 'In this note',
      'v17.asset.versionLabel': 'Version',
      'v17.asset.revision': 'Revision',
      'v17.asset.original': 'Original',
      'v17.asset.searchHit': 'Search match',
      'v17.asset.summary': 'Summary',
      'v17.asset.packs': 'Study packs',
      'v17.asset.packsCount': '{count} study packs',
      'v17.asset.add': 'Add',
      'v17.asset.missingPdf': 'PDF file is missing. Recorded path:',
      'v17.asset.pdfPath': 'PDF',
      'v17.asset.pdfAvailable': 'Available',
      'v17.batch.eyebrow': 'BATCH / Series organizer',
      'v17.batch.subtitle': 'Submit several parts at once · each video stays a separate PDF · never overwrite',
      'v17.batch.newBatch': 'New batch',
      'v17.batch.tab.records': 'Batches',
      'v17.batch.tab.trash': 'Recycle bin',
      'v17.batch.emptyTitle': 'No batches yet',
      'v17.batch.emptyBody': 'Start from a public multi-part video or playlist and organize notes in one go.',
      'v17.batch.trashEmpty': 'The recycle bin is empty.',
      'v17.batch.trashNote': 'There is no permanent delete here; PDFs, overviews, child tasks, caches and study packs stay where they are.',
      'v17.batch.items': 'Details · {count}',
      'v17.batch.more': 'More actions',
      'v17.batch.moveTrash': 'Move to recycle bin',
      'v17.batch.deleteRecord': 'BATCH RECORD',
      'v17.batch.deleteTitle': 'Move to recycle bin?',
      'v17.batch.deleteBody': 'This removes one batch history record. No course artifacts are deleted.',
      'v17.batch.keepChildren': 'Keep {count} child tasks and versions',
      'v17.batch.keepPdfs': 'Keep {count} video PDFs',
      'v17.batch.keepOverview': 'Keep course overview',
      'v17.batch.keepStudy': 'Keep caches and study packs',
      'v17.batch.deleteRecover': 'Restore it from Batch → Recycle bin. Restoring never reruns tasks or rebuilds the overview.',
      'v17.batch.confirmDelete': 'Move to recycle bin',
      'v17.batch.confirmCancel': 'Cancel',
      'v17.batch.movedTrash': 'Batch record moved to the recycle bin.',
      'v17.batch.restored': 'Batch record restored.',
      'v17.batch.resumed': 'Batch resumed.',
      'v17.batch.overviewSubmitted': 'Course overview generation submitted.',
      'v17.batch.actionFailed': 'Action failed: {error}',
      'v17.batch.loadFailed': 'Could not load batches: {error}',
      'v17.batch.pausedRestart': 'Paused after app restart; resuming reuses caches and rechecks the destination.',
      'v17.batch.new.eyebrow': 'Batch / New batch',
      'v17.batch.new.title': 'New batch',
      'v17.batch.new.subtitle': 'Read parts first, then confirm parts, destination and write preview.',
      'v17.batch.new.back': 'Back to batches',
      'v17.batch.new.source': 'Source URL',
      'v17.batch.new.sourceHint': 'Bilibili multi-part videos and yt-dlp playlists',
      'v17.batch.new.sourceTitle': '“{title}”',
      'v17.batch.new.readDone': '{count} parts found',
      'v17.batch.new.selectPages': 'Select parts',
      'v17.batch.new.selected': '{selected} / {total} selected',
      'v17.batch.new.all': 'All',
      'v17.batch.new.clear': 'Clear',
      'v17.batch.new.noSource': 'Read the link first, then select the parts to organize.',
      'v17.batch.new.destination': 'Save to',
      'v17.batch.new.chooseExisting': 'Choose an existing course…',
      'v17.batch.new.chooseFolder': 'Choose folder…',
      'v17.batch.new.checkPath': 'Check path',
      'v17.batch.new.checking': 'Checking path…',
      'v17.batch.new.destinationHelp': 'This is the final course folder; no extra course-name folder is added.',
      'v17.batch.new.pathOk': 'Folder exists · writable',
      'v17.batch.new.pathInvalid': 'Path is unavailable',
      'v17.batch.new.cancelNote': 'Cancelling the system picker leaves the current destination unchanged.',
      'v17.batch.new.existingCourse': 'Existing course',
      'v17.batch.new.newCourse': 'New course',
      'v17.batch.new.frozen': 'The destination is frozen on creation and cannot be changed. Choosing an existing course reuses its index and path.',
      'v17.batch.new.picker': 'Native folder picker',
      'v17.batch.new.manual': 'Enter path manually',
      'v17.batch.new.manualHint': 'If the host has no picker, enter an absolute path and click Check path.',
      'v17.batch.new.pathPlaceholder': 'D:\\Study\\Course folder',
      'v17.batch.new.preview': 'WRITE PREVIEW',
      'v17.batch.new.pdfCount': '{count} separate PDFs',
      'v17.batch.new.overviewNote': '+ 1 course overview (after the batch ends; no merged video PDF)',
      'v17.batch.new.direct': 'Write directly to',
      'v17.batch.new.noOverwrite': 'Names in use get _2 / _3; existing files are never overwritten.',
      'v17.batch.new.checkBefore': 'A batch is created only after folder and write checks pass.',
      'v17.batch.new.cancel': 'Cancel',
      'v17.batch.new.pickerHelp': 'The system folder picker opens through the DSH client uiWorkspace.pickDirectory(); the plugin does not imitate a file browser.',
      'v17.batch.new.sourceRequired': 'Read a source and select at least one part first.',
      'v17.batch.new.pathRequired': 'Choose a destination folder first.',
      'v17.batch.new.destinationRequired': 'Choose a destination folder and wait for the check to pass.',
      'v17.records.subtitle': 'Filter, recycle, restore, reassign and safely clean records; PDFs are kept by default.',
      'v17.records.selectedPage': 'This page selected · {count}',
      'v17.records.selectedCount': '{count} selected',
      'v17.records.selectedAll': 'All filtered results selected · {count}',
      'v17.records.selectAll': 'Select all {count}',
      'v17.records.selectHint': 'Select this page, or all filtered results. Changing filters clears the selection.',
      'v17.records.selectScope': 'Current filters',
      'v17.records.clearSelection': 'Clear selection',
      'v17.records.modalCounts': '{eligible} can be processed; {skipped} in-progress records will be skipped.',
      'v17.records.noneEligible': 'None of the selected records can be processed.',
      'v17.records.filtersCleared': 'Filters changed; selection cleared.',
      'v17.records.selectionFailed': 'Could not read all filtered results: {error}',
      'v17.records.confirmSoftDetailed': 'Process {eligible} records and skip {skipped} in-progress ones. PDFs and drafts are kept and can be restored from the recycle bin.',
      'v17.records.confirmRestoreDetailed': 'Restore {count} records.',
      'v17.records.col.record': 'Title / task',
      'v17.records.col.course': 'Current course',
      'v17.records.col.status': 'Status',
      'v17.records.col.version': 'Version',
      'v17.records.page': 'Page {page} / {pages} · 15 per page',
      'v17.review.exit': 'Exit review',
      'v17.review.badge': 'Due items',
      'v17.review.title': 'Today’s review',
      'v17.review.done': 'Review round complete',
      'v17.review.doneBody': '{count} items reviewed; ratings are saved.',
      'v17.review.back': 'Back to course',
      'v17.review.note': 'After flipping a card, one decision area appears; leaving never loses the queue.',
      'v17.review.hint.again': 'Forgot',
      'v17.review.hint.hard': 'Took a while',
      'v17.review.hint.good': 'Recalled',
      'v17.review.hint.easy': 'Instant',
      'v17.review.time.again': '10 minutes',
      'v17.review.time.hard': '1 day',
      'v17.review.time.good': '3 days',
      'v17.review.time.easy': '7 days',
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
,
      ".bnx-app{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55;min-height:100%}",
      ".bnx-app *{box-sizing:border-box}",
      ".bnx-shell{display:flex;align-items:stretch;min-height:calc(100vh - 48px);background:var(--dsw-alias-bg-base)}",
      ".bnx-nav{width:188px;flex:0 0 188px;background:var(--dsw-alias-bg-layer-2);border-right:1px solid var(--dsw-alias-border-l1);padding:16px 12px 14px;display:flex;flex-direction:column;gap:2px;min-height:calc(100vh - 48px)}",
      ".bnx-brand{display:flex;align-items:center;gap:9px;padding:0 4px 14px}",
      ".bnx-logo{width:30px;height:30px;border-radius:8px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);display:flex;align-items:center;justify-content:center;font-family:\"STZhongsong\",\"STSong\",serif;font-size:18px;font-weight:700;flex:0 0 30px}",
      ".bnx-brand-name{font-size:14px;font-weight:700;line-height:1.3;color:var(--dsw-alias-label-primary)}",
      ".bnx-brand-sub{font-size:11px;line-height:1.35;color:var(--dsw-alias-label-secondary);margin-top:1px}",
      ".bnx-nav-item{appearance:none;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;width:100%;display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:7px;cursor:pointer;text-align:left;min-height:34px}",
      ".bnx-nav-item:hover{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}",
      ".bnx-nav-item.active{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-brand-primary);font-weight:700}",
      ".bnx-nav-count{margin-left:auto;font-size:11px;line-height:1.4;padding:0 6px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-warn-primary);border:1px solid var(--dsw-alias-border-l1);font-weight:700}",
      ".bnx-nav-line{height:1px;background:var(--dsw-alias-border-l1);margin:12px 4px 10px}",
      ".bnx-nav-caption{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);padding:0 9px;margin-bottom:4px;font-weight:700}",
      ".bnx-nav-recent{display:flex;align-items:center;gap:7px;padding:5px 9px;font-size:12px;color:var(--dsw-alias-label-secondary);border-radius:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:transparent;border:0;width:100%;text-align:left;font-family:inherit;cursor:pointer}",
      ".bnx-nav-recent:hover{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}",
      ".bnx-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-border-l2);flex:0 0 6px}",
      ".bnx-nav-foot{margin-top:auto;border-top:1px solid var(--dsw-alias-border-l1);padding:10px 5px 0;font-size:11px;line-height:1.65;color:var(--dsw-alias-label-secondary)}",
      ".bnx-main{flex:1;min-width:0;display:flex;flex-direction:column;position:relative;background:var(--dsw-alias-bg-base)}",
      ".bnx-mobile-tabs{display:none;align-items:center;gap:4px;padding:7px 12px 0;background:var(--dsw-alias-bg-layer-2);border-bottom:1px solid var(--dsw-alias-border-l1);overflow-x:auto}",
      ".bnx-mobile-tab{appearance:none;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;padding:7px 9px;border-radius:7px;white-space:nowrap;cursor:pointer;display:flex;align-items:center;gap:5px}",
      ".bnx-mobile-tab.active{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-brand-primary);font-weight:700}",
      ".bnx-topbar{height:50px;flex:0 0 50px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 28px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);position:sticky;top:0;z-index:9}",
      ".bnx-crumb{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".bnx-crumb-sep{color:var(--dsw-alias-border-l2)}",
      ".bnx-crumb-btn{appearance:none;border:0;background:transparent;padding:0;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer}",
      ".bnx-crumb-btn:hover{color:var(--dsw-alias-brand-primary)}",
      ".bnx-crumb b{color:var(--dsw-alias-label-primary);font-weight:600}",
      ".bnx-topbar-right{display:flex;align-items:center;gap:7px;flex:1;justify-content:flex-end;min-width:0}",
      ".bnx-search-wrap{position:relative;flex:0 1 260px;min-width:150px}",
      ".bnx-search{height:32px;border:1px solid var(--dsw-alias-border-l1);border-radius:17px;background:var(--dsw-alias-bg-layer-2);display:flex;align-items:center;gap:6px;padding:0 9px;color:var(--dsw-alias-label-secondary)}",
      ".bnx-search:focus-within{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1)}",
      ".bnx-search-input{appearance:none;border:0;outline:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;min-width:0;flex:1;width:100%}",
      ".bnx-search-kbd{font-size:10px;border:1px solid var(--dsw-alias-border-l1);border-radius:4px;padding:1px 4px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1);white-space:nowrap}",
      ".bnx-search-panel{position:absolute;top:39px;right:0;width:min(420px,calc(100vw - 260px));max-height:min(540px,70vh);overflow:auto;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;box-shadow:0 18px 48px rgba(0,0,0,.2);padding:10px;z-index:30}",
      ".bnx-search-result{appearance:none;display:block;width:100%;text-align:left;background:transparent;border:0;border-top:1px solid var(--dsw-alias-border-l1);color:inherit;font:inherit;padding:8px 4px;cursor:pointer}",
      ".bnx-search-result:first-child{border-top:0}",
      ".bnx-search-result:hover{background:var(--dsw-alias-bg-layer-2);border-radius:6px}",
      ".bnx-search-result-title{font-weight:600;font-size:12px;color:var(--dsw-alias-label-primary)}",
      ".bnx-search-result-meta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:1px}",
      ".bnx-search-result-snip{font-size:11px;color:var(--dsw-alias-label-secondary);line-height:1.5;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
      ".bnx-icon-btn{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:6px;width:31px;height:31px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 31px}",
      ".bnx-icon-btn:hover{color:var(--dsw-alias-brand-primary)}",
      ".bnx-icon{width:16px;height:16px;display:inline-block;vertical-align:-3px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}",
      ".bnx-content{padding:22px 28px 48px;width:100%;max-width:1160px;min-width:0}",
      ".bnx-pagehead{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;margin-bottom:14px}",
      ".bnx-pagehead-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}",
      ".bnx-eyebrow{font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--dsw-alias-brand-primary);margin-bottom:2px}",
      ".bnx-h1{margin:0 0 3px;font-size:27px;line-height:1.25;font-weight:700;letter-spacing:-.02em;color:var(--dsw-alias-label-primary)}",
      ".bnx-h2{margin:0;font-size:18px;line-height:1.35;font-weight:700;color:var(--dsw-alias-label-primary)}",
      ".bnx-h3{margin:0;font-size:14px;line-height:1.4;font-weight:700;color:var(--dsw-alias-label-primary)}",
      ".bnx-sub{font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary)}",
      ".bnx-meta{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}",
      ".bnx-text{font-size:13px;line-height:1.65;color:var(--dsw-alias-label-primary)}",
      ".bnx-mono{font-family:ui-monospace,Consolas,monospace;font-size:11px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;line-height:1.5}",
      ".bnx-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:6px;min-height:32px;padding:5px 11px;font:inherit;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;line-height:1.2;white-space:nowrap}",
      ".bnx-btn:hover{background:var(--dsw-alias-bg-overlay)}",
      ".bnx-btn.primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-weight:600}",
      ".bnx-btn.primary:hover{filter:brightness(.95)}",
      ".bnx-btn.ghost{background:transparent;border-color:transparent;color:var(--dsw-alias-label-secondary)}",
      ".bnx-btn.ghost:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}",
      ".bnx-btn.danger{color:var(--dsw-alias-state-error-primary)}",
      ".bnx-btn.small{min-height:26px;padding:3px 8px;font-size:11px}",
      ".bnx-btn.icon{width:30px;min-height:30px;padding:0}",
      ".bnx-btn:disabled{opacity:.45;cursor:not-allowed}",
      ".bnx-btn:focus-visible,.bnx-icon-btn:focus-visible,.bnx-nav-item:focus-visible,.bnx-nav-recent:focus-visible,.bnx-filter:focus-visible,.bnx-chip-btn:focus-visible,.bnx-rec-pill:focus-visible,.bnx-tab:focus-visible,.bnx-search-result:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}",
      ".bnx-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:14px 16px;min-width:0}",
      ".bnx-card.soft{background:var(--dsw-alias-bg-layer-2)}",
      ".bnx-card.tint{background:var(--dsw-alias-bg-layer-2);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));border-color:var(--dsw-alias-border-l1)}",
      ".bnx-card.accent{background:var(--dsw-alias-bg-layer-1);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,var(--dsw-alias-bg-layer-1));border-color:var(--dsw-alias-border-l1)}",
      ".bnx-card-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px}",
      ".bnx-card-title{font-size:14px;font-weight:700;color:var(--dsw-alias-label-primary);margin:0}",
      ".bnx-link{appearance:none;border:0;background:transparent;padding:0;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;text-decoration:none;white-space:nowrap}",
      ".bnx-link:hover{text-decoration:underline}",
      ".bnx-badge{display:inline-flex;align-items:center;gap:3px;border-radius:20px;padding:1px 8px;font-size:10.5px;line-height:1.55;font-weight:600;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:nowrap}",
      ".bnx-badge-green{color:var(--dsw-alias-state-success-primary)}",
      ".bnx-badge-red{color:var(--dsw-alias-state-error-primary)}",
      ".bnx-badge-orange{color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1)}",
      ".bnx-badge-amber{color:var(--dsw-alias-state-warn-primary)}",
      ".bnx-badge-blue{color:var(--dsw-alias-brand-primary)}",
      ".bnx-badge-gray{color:var(--dsw-alias-label-secondary)}",
      ".bnx-tag{display:inline-flex;align-items:center;border-radius:20px;padding:1px 8px;font-size:10.5px;line-height:1.5;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:nowrap}",
      ".bnx-empty{padding:26px 14px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.65}",
      ".bnx-empty strong{display:block;color:var(--dsw-alias-label-primary);font-size:14px;margin-bottom:4px}",
      ".bnx-error{border:1px solid var(--dsw-alias-state-error-primary);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-error-primary);padding:9px 11px;font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}",
      ".bnx-warn{border:1px solid var(--dsw-alias-border-l1);border-left:3px solid var(--dsw-alias-state-warn-primary);border-radius:7px;background:var(--dsw-alias-bg-layer-1);padding:8px 10px;font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.6}",
      ".bnx-msg{font-size:12px;line-height:1.6;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}",
      ".bnx-msg.error{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}",
      ".bnx-home-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(250px,.72fr);gap:14px;align-items:start}",
      ".bnx-home-main,.bnx-home-side{display:flex;flex-direction:column;gap:10px;min-width:0}",
      ".bnx-hero-card{padding:19px 20px}",
      ".bnx-hero-eyebrow{font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--dsw-alias-brand-primary);margin-bottom:3px}",
      ".bnx-hero-title{font-size:25px;font-weight:700;line-height:1.3;margin:0 0 3px;color:var(--dsw-alias-label-primary);letter-spacing:-.01em}",
      ".bnx-hero-sub{font-size:12px;color:var(--dsw-alias-label-secondary);margin-bottom:10px;line-height:1.6}",
      ".bnx-hero-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}",
      ".bnx-hero-meta{margin-left:2px}",
      ".bnx-home-lists{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}",
      ".bnx-list{display:flex;flex-direction:column}",
      ".bnx-recent-item{appearance:none;border:0;border-top:1px solid var(--dsw-alias-border-l1);background:transparent;color:inherit;font:inherit;display:flex;gap:9px;align-items:flex-start;text-align:left;padding:8px 0;cursor:pointer;width:100%}",
      ".bnx-recent-item:first-child{border-top:0;padding-top:0}",
      ".bnx-recent-item:hover{color:var(--dsw-alias-brand-primary)}",
      ".bnx-dot-box{width:27px;height:27px;border-radius:7px;background:var(--dsw-alias-bg-layer-2);display:flex;align-items:center;justify-content:center;color:var(--dsw-alias-brand-primary);font-size:10px;font-weight:700;flex:0 0 27px}",
      ".bnx-recent-title{font-size:12.5px;font-weight:600;line-height:1.45;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}",
      ".bnx-recent-meta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:1px}",
      ".bnx-big-count{font:700 36px/1 Georgia,\"Times New Roman\",serif;color:var(--dsw-alias-label-primary);letter-spacing:-.02em}",
      ".bnx-big-sub{font-size:11px;color:var(--dsw-alias-label-secondary);margin-left:5px}",
      ".bnx-inline-card{display:flex;justify-content:space-between;align-items:center;gap:9px}",
      ".bnx-inline-title{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary)}",
      ".bnx-course-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}",
      ".bnx-course-card{display:flex;flex-direction:column;min-height:176px;padding:14px 15px;text-align:left;cursor:pointer;appearance:none;color:inherit;font:inherit;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;transition:border-color .15s ease,transform .15s ease}",
      ".bnx-course-card:hover{border-color:var(--dsw-alias-brand-primary);transform:translateY(-1px)}",
      ".bnx-course-card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}",
      ".bnx-course-card-title{font-size:15px;font-weight:700;color:var(--dsw-alias-label-primary);line-height:1.4}",
      ".bnx-course-card-path{font-family:ui-monospace,Consolas,monospace;font-size:10.5px;color:var(--dsw-alias-label-secondary);margin-top:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".bnx-course-card-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px;min-height:19px}",
      ".bnx-course-card-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-secondary)}",
      ".bnx-filterbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:9px}",
      ".bnx-filter{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;padding:4px 9px;border-radius:20px;cursor:pointer;line-height:1.4;white-space:nowrap}",
      ".bnx-filter:hover{color:var(--dsw-alias-label-primary)}",
      ".bnx-filter.active{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);font-weight:600}",
      ".bnx-asset-list{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:0 15px}",
      ".bnx-asset-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px 0;border-top:1px solid var(--dsw-alias-border-l1)}",
      ".bnx-asset-row:first-child{border-top:0}",
      ".bnx-asset-main{min-width:0;flex:1}",
      ".bnx-asset-titleline{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
      ".bnx-asset-title{appearance:none;border:0;background:transparent;padding:0;text-align:left;font:inherit;font-size:13px;font-weight:700;color:var(--dsw-alias-label-primary);cursor:pointer;line-height:1.45}",
      ".bnx-asset-title:hover{color:var(--dsw-alias-brand-primary)}",
      ".bnx-page-tag{display:inline-flex;align-items:center;justify-content:center;min-width:26px;padding:1px 5px;border-radius:4px;background:var(--dsw-alias-bg-layer-2);font-size:10.5px;color:var(--dsw-alias-label-secondary);font-weight:600;flex:0 0 auto}",
      ".bnx-asset-meta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px}",
      ".bnx-asset-summary{font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary);margin-top:3px;overflow-wrap:anywhere}",
      ".bnx-asset-tags{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px}",
      ".bnx-asset-actions{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;flex:0 0 auto}",
      ".bnx-note-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;margin-bottom:9px}",
      ".bnx-note-head-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap}",
      ".bnx-note-grid{display:grid;grid-template-columns:118px minmax(0,1fr) 190px;gap:11px;align-items:start}",
      ".bnx-toc{padding:12px 10px}",
      ".bnx-toc-title{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);font-weight:700;margin-bottom:6px}",
      ".bnx-toc-item{display:block;appearance:none;border:0;background:transparent;text-align:left;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:1.5;padding:4px 5px;border-left:2px solid transparent;cursor:pointer;width:100%}",
      ".bnx-toc-item:hover{color:var(--dsw-alias-label-primary)}",
      ".bnx-toc-item.active{color:var(--dsw-alias-brand-primary);border-left-color:var(--dsw-alias-brand-primary);font-weight:600}",
      ".bnx-note-body{padding:16px 20px 18px;min-width:0}",
      ".bnx-note-block{padding:2px 0;color:var(--dsw-alias-label-primary)}",
      ".bnx-note-block.heading{margin:12px 0 4px;font-size:15px;font-weight:700;line-height:1.45}",
      ".bnx-note-block.heading:first-child{margin-top:0}",
      ".bnx-note-block p{margin:0 0 7px;font-size:13px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}",
      ".bnx-note-block.meta p{font-size:11px;color:var(--dsw-alias-label-secondary)}",
      ".bnx-note-block.list p{padding-left:9px;border-left:2px solid var(--dsw-alias-border-l2)}",
      ".bnx-note-body mark{background:var(--dsw-alias-bg-layer-2);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 28%,transparent);color:inherit;border-radius:2px;padding:0 2px}",
      ".bnx-timechip{display:inline-flex;border-radius:20px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);padding:1px 7px;font-size:10.5px;line-height:1.5;margin-left:4px;white-space:nowrap}",
      ".bnx-note-aside{display:flex;flex-direction:column;gap:9px;min-width:0}",
      ".bnx-note-aside-card{padding:11px 12px}",
      ".bnx-kv{display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--dsw-alias-border-l1);padding:6px 0;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}",
      ".bnx-kv:first-child{border-top:0;padding-top:0}",
      ".bnx-kv b{color:var(--dsw-alias-label-primary);font-weight:600;text-align:right;overflow-wrap:anywhere}",
      ".bnx-tag-chip{display:inline-flex;align-items:center;gap:3px;font-size:11px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:20px;padding:1px 5px 1px 8px;line-height:1.5;white-space:nowrap}",
      ".bnx-tag-remove{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-size:13px;line-height:1;padding:0 2px}",
      ".bnx-tag-add{display:flex;gap:5px;margin-top:7px;align-items:center}",
      ".bnx-tag-add .bn-input{min-width:0;font-size:11px}",
      ".bnx-pack-mini{border-top:1px solid var(--dsw-alias-border-l1);padding:7px 0}",
      ".bnx-pack-mini:first-child{border-top:0}",
      ".bnx-pack-buttons{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}",
      ".bnx-tabs{display:inline-flex;align-items:center;gap:2px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:7px;padding:2px;margin-bottom:10px}",
      ".bnx-tab{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;border-radius:5px;padding:4px 11px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;min-height:27px}",
      ".bnx-tab.active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-weight:700;box-shadow:0 1px 2px rgba(0,0,0,.08)}",
      ".bnx-tab-count{font-size:10.5px;font-weight:600;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border-radius:10px;padding:0 5px;line-height:1.5}",
      ".bnx-batch-list{display:flex;flex-direction:column;gap:10px}",
      ".bnx-batch-card{padding:13px 15px;position:relative}",
      ".bnx-batch-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}",
      ".bnx-batch-titleline{display:flex;align-items:center;gap:7px;flex-wrap:wrap}",
      ".bnx-batch-title{font-size:14px;font-weight:700;color:var(--dsw-alias-label-primary);margin:0}",
      ".bnx-batch-path{display:flex;align-items:center;gap:5px;margin-top:3px;font-size:11px;color:var(--dsw-alias-label-secondary);min-width:0}",
      ".bnx-batch-path code{font-family:ui-monospace,Consolas,monospace;font-size:10.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}",
      ".bnx-batch-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
      ".bnx-batch-progressmeta{display:flex;justify-content:space-between;gap:10px;margin-top:9px;font-size:11px;color:var(--dsw-alias-label-secondary)}",
      ".bnx-progress{height:5px;border-radius:3px;background:var(--dsw-alias-bg-layer-2);overflow:hidden;margin:6px 0 8px}",
      ".bnx-progress>span{display:block;height:100%;background:var(--dsw-alias-brand-primary);border-radius:3px;transition:width .25s ease}",
      ".bnx-progress.running>span{background:var(--dsw-alias-state-warn-primary)}",
      ".bnx-batch-itemrow{display:grid;grid-template-columns:28px minmax(0,1fr) auto auto;align-items:center;gap:8px;border-top:1px solid var(--dsw-alias-border-l1);padding:7px 0;font-size:12px}",
      ".bnx-batch-itemrow .title{font-weight:600;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}",
      ".bnx-batch-itemrow .meta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:1px}",
      ".bnx-batch-current{border-top:1px solid var(--dsw-alias-border-l1);padding-top:8px;font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.6}",
      ".bnx-batch-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px;color:var(--dsw-alias-label-secondary)}",
      ".bnx-batch-details{margin-top:5px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:7px}",
      ".bnx-batch-details>summary{font-size:11px;color:var(--dsw-alias-label-secondary);cursor:pointer;outline:none}",
      ".bnx-batch-details>summary:hover{color:var(--dsw-alias-brand-primary)}",
      ".bnx-menu-wrap{position:relative;display:inline-flex}",
      ".bnx-menu{position:absolute;right:0;top:30px;min-width:146px;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;box-shadow:0 12px 30px rgba(0,0,0,.2);padding:4px;z-index:20;display:flex;flex-direction:column;gap:1px}",
      ".bnx-menu-item{appearance:none;border:0;background:transparent;text-align:left;font:inherit;font-size:12px;color:var(--dsw-alias-label-primary);padding:6px 7px;border-radius:5px;cursor:pointer;display:flex;align-items:center;gap:6px;white-space:nowrap}",
      ".bnx-menu-item:hover{background:var(--dsw-alias-bg-layer-2)}",
      ".bnx-menu-item.danger{color:var(--dsw-alias-state-error-primary)}",
      ".bnx-menu-item:disabled{opacity:.45;cursor:not-allowed}",
      ".bnx-overlay{position:fixed;inset:0;background:rgba(4,16,28,.42);z-index:80;display:flex;align-items:center;justify-content:center;padding:20px}",
      ".bnx-modal{width:min(460px,100%);max-height:85vh;overflow:auto;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:17px 18px;box-shadow:0 22px 60px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:8px}",
      ".bnx-modal.wide{width:min(520px,100%)}",
      ".bnx-modal-title{font-size:16px;font-weight:700;margin:0;line-height:1.4}",
      ".bnx-modal-body{font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary);margin:0}",
      ".bnx-modal-actions{display:flex;justify-content:flex-end;gap:7px;margin-top:5px;flex-wrap:wrap}",
      ".bnx-keep-list{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;padding:8px 9px;background:var(--dsw-alias-bg-layer-2);font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary)}",
      ".bnx-keep-item{display:flex;align-items:center;gap:5px}",
      ".bnx-keep-item .bnx-icon{width:13px;height:13px;color:var(--dsw-alias-state-success-primary)}",
      ".bnx-backlink{appearance:none;border:0;background:transparent;padding:0;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;cursor:pointer;margin-bottom:3px;display:inline-flex;align-items:center;gap:4px}",
      ".bnx-backlink:hover{text-decoration:underline}",
      ".bnx-batch-form-grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(240px,.72fr);gap:13px;align-items:start}",
      ".bnx-form-col,.bnx-summary-col{display:flex;flex-direction:column;gap:10px;min-width:0}",
      ".bnx-form-card{padding:12px 13px}",
      ".bnx-label{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary);margin-bottom:5px}",
      ".bnx-label .hf-meta{font-weight:400}",
      ".bnx-input-row{display:flex;gap:6px;align-items:center}",
      ".bnx-input-row .bnx-field{flex:1;min-width:0}",
      ".bnx-input-row .bn-input{flex:1}",
      ".bnx-field{min-width:0}",
      ".bnx-path-row{display:flex;gap:6px;align-items:center}",
      ".bnx-path-row .bn-input{flex:1;min-width:0;font-size:12px}",
      ".bnx-path-status{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;font-size:11px;color:var(--dsw-alias-label-secondary);flex-wrap:wrap}",
      ".bnx-path-ok{color:var(--dsw-alias-state-success-primary);font-weight:600;display:inline-flex;align-items:center;gap:4px}",
      ".bnx-path-bad{color:var(--dsw-alias-state-error-primary);font-weight:600;display:inline-flex;align-items:center;gap:4px}",
      ".bnx-page-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:5px;max-height:170px;overflow:auto;padding:2px;margin-top:7px}",
      ".bnx-page-chip{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);border-radius:6px;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;padding:4px 6px;cursor:pointer;text-align:left;line-height:1.35;min-height:28px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".bnx-page-chip.on{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1);font-weight:600}",
      ".bnx-page-chip:disabled{opacity:.45;cursor:not-allowed}",
      ".bnx-preview-card{padding:13px 14px}",
      ".bnx-preview-title{font-size:16px;font-weight:700;margin:0 0 3px;line-height:1.4;color:var(--dsw-alias-label-primary)}",
      ".bnx-preview-line{font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary);margin-top:4px}",
      ".bnx-preview-rule{height:1px;background:var(--dsw-alias-border-l1);margin:9px 0}",
      ".bnx-preview-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px}",
      ".bnx-source-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:7px}",
      ".bnx-rec-page{display:flex;flex-direction:column;gap:10px;min-width:0}",
      ".bnx-rec-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}",
      ".bnx-rec-summary-bar{display:flex;flex-direction:column;gap:6px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);padding:9px 11px}",
      ".bnx-rec-summary-main{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary)}",
      ".bnx-rec-summary-main b{color:var(--dsw-alias-label-primary)}",
      ".bnx-rec-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;color:var(--dsw-alias-label-secondary)}",
      ".bnx-rec-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
      ".bnx-rec-toolbar .bn-select{width:auto;min-width:98px;font-size:12px;padding:5px 7px}",
      ".bnx-rec-search{flex:1;min-width:170px;font-size:12px;padding:5px 8px}",
      ".bnx-rec-pillbar{display:flex;align-items:center;gap:5px;flex-wrap:wrap}",
      ".bnx-rec-pill{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;border-radius:20px;padding:3px 8px;line-height:1.4;cursor:pointer}",
      ".bnx-rec-pill.active{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);font-weight:600}",
      ".bnx-rec-table{border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}",
      ".bnx-rec-head,.bnx-rec-row{display:grid;grid-template-columns:24px minmax(0,1.65fr) minmax(82px,.55fr) 82px 44px;gap:8px;align-items:start;padding:8px 11px}",
      ".bnx-rec-head{font-size:10.5px;color:var(--dsw-alias-label-secondary);font-weight:700;border-bottom:1px solid var(--dsw-alias-border-l1);padding-top:9px;padding-bottom:7px;letter-spacing:.02em}",
      ".bnx-rec-row{border-top:1px solid var(--dsw-alias-border-l1);font-size:12px;line-height:1.45}",
      ".bnx-rec-head + .bnx-rec-row{border-top:0}",
      ".bnx-rec-row.selected{background:var(--dsw-alias-bg-layer-2)}",
      ".bnx-rec-row input[type=\"checkbox\"],.bnx-rec-head input[type=\"checkbox\"],.bnx-rec-check{width:14px;height:14px;margin:2px 0 0;accent-color:var(--dsw-alias-brand-primary);cursor:pointer}",
      ".bnx-rec-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;line-height:1.5}",
      ".bnx-rec-meta{font-size:10.5px;color:var(--dsw-alias-label-secondary);line-height:1.55;margin-top:2px;overflow-wrap:anywhere}",
      ".bnx-rec-mono{font-family:ui-monospace,Consolas,monospace;font-size:10px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}",
      ".bnx-rec-actions-inline{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}",
      ".bnx-rec-cell{min-width:0;font-size:11.5px;color:var(--dsw-alias-label-primary)}",
      ".bnx-rec-group{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary);padding:9px 11px 5px;background:var(--dsw-alias-bg-layer-2);border-top:1px solid var(--dsw-alias-border-l1)}",
      ".bnx-rec-pagination{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;color:var(--dsw-alias-label-secondary);flex-wrap:wrap}",
      ".bnx-rec-empty{text-align:center;padding:27px 14px;color:var(--dsw-alias-label-secondary);font-size:12px}",
      ".bnx-rec-checkall{display:inline-flex;align-items:center;gap:5px;cursor:pointer}",
      ".bnx-focus{min-height:calc(100vh - 48px);background:var(--dsw-alias-bg-base);display:flex;flex-direction:column;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55}",
      ".bnx-focus *{box-sizing:border-box}",
      ".bnx-focus-top{height:48px;flex:0 0 48px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 22px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}",
      ".bnx-focus-left{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}",
      ".bnx-focus-progress{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--dsw-alias-label-secondary);flex-wrap:wrap;justify-content:flex-end}",
      ".bnx-focus-bar{width:110px;height:5px;background:var(--dsw-alias-bg-layer-2);border-radius:3px;overflow:hidden}",
      ".bnx-focus-bar span{display:block;height:100%;background:var(--dsw-alias-brand-primary);border-radius:3px}",
      ".bnx-review-stage{padding:30px 28px 40px;display:flex;flex-direction:column;align-items:center;gap:15px;flex:1}",
      ".bnx-review-card{width:min(780px,100%);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:24px 28px 22px;box-shadow:0 12px 34px rgba(0,0,0,.08)}",
      ".bnx-review-question{font-family:\"STZhongsong\",\"STSong\",serif;font-size:22px;font-weight:700;line-height:1.6;margin:8px 0 14px;color:var(--dsw-alias-label-primary)}",
      ".bnx-review-answer{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:12px 14px;font-size:13px;line-height:1.75;color:var(--dsw-alias-label-primary);margin-bottom:10px}",
      ".bnx-review-evidence{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px}",
      ".bnx-review-ratings{display:flex;gap:7px;margin-top:13px}",
      ".bnx-rate{flex:1;appearance:none;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;padding:8px 4px;text-align:center;line-height:1.4;font-size:11px;cursor:pointer}",
      ".bnx-rate:hover{border-color:var(--dsw-alias-brand-primary)}",
      ".bnx-rate b{display:block;font-size:13px;margin-bottom:1px}",
      ".bnx-rate small{display:block;font-size:10px;color:var(--dsw-alias-label-secondary);margin-top:1px}",
      ".bnx-rate.good{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}",
      ".bnx-rate:disabled{opacity:.5;cursor:not-allowed}",
      ".bnx-review-meta{max-width:780px;width:100%;text-align:center;font-size:11px;color:var(--dsw-alias-label-secondary);line-height:1.65}",
      ".bnx-review-empty{width:min(780px,100%);margin-top:60px}",
      ".bnx-review-dots{display:flex;gap:4px;width:min(780px,100%);margin-top:2px}",
      ".bnx-review-dots span{height:4px;flex:1;background:var(--dsw-alias-bg-layer-2);border-radius:2px}",
      ".bnx-review-dots span.done{background:var(--dsw-alias-brand-primary)}",
      ".bnx-degrade{padding:10px 12px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6}",
      "@media(max-width:1050px){",
      "  .bnx-nav{display:none}",
      "  .bnx-mobile-tabs{display:flex}",
      "  .bnx-shell{display:block;min-height:auto}",
      "  .bnx-topbar{top:0}",
      "  .bnx-note-grid{grid-template-columns:96px minmax(0,1fr)}",
      "  .bnx-note-aside{grid-column:2}",
      "  .bnx-home-grid{grid-template-columns:minmax(0,1fr)}",
      "  .bnx-home-side{display:grid;grid-template-columns:1fr 1fr;align-items:start}",
      "  .bnx-course-grid{grid-template-columns:repeat(2,minmax(0,1fr))}",
      "}",
      "@media(max-width:760px){",
      "  .bnx-topbar{padding:0 14px;gap:8px}",
      "  .bnx-search-wrap{flex-basis:150px;min-width:110px}",
      "  .bnx-search-kbd{display:none}",
      "  .bnx-search-panel{width:min(380px,calc(100vw - 24px));right:-4px}",
      "  .bnx-content{padding:18px 16px 36px}",
      "  .bnx-h1{font-size:23px}",
      "  .bnx-pagehead{flex-direction:column;gap:8px}",
      "  .bnx-home-lists{grid-template-columns:1fr}",
      "  .bnx-home-side{grid-template-columns:1fr}",
      "  .bnx-course-grid{grid-template-columns:1fr}",
      "  .bnx-note-grid{grid-template-columns:minmax(0,1fr)}",
      "  .bnx-note-aside{grid-column:auto}",
      "  .bnx-toc{display:flex;flex-wrap:wrap;align-items:center;gap:3px;padding:9px 10px}",
      "  .bnx-toc-title{width:100%;margin-bottom:2px}",
      "  .bnx-toc-item{width:auto;border-left:0;padding:3px 6px}",
      "  .bnx-toc-item.active{border-left:0;background:var(--dsw-alias-bg-layer-2)}",
      "  .bnx-batch-form-grid{grid-template-columns:1fr}",
      "  .bnx-asset-row{align-items:flex-start;flex-direction:column;gap:8px}",
      "  .bnx-asset-actions{justify-content:flex-start}",
      "  .bnx-batch-itemrow{grid-template-columns:30px minmax(0,1fr) auto}",
      "  .bnx-batch-itemrow > :last-child{grid-column:2 / -1;justify-self:start}",
      "  .bnx-rec-head{display:none}",
      "  .bnx-rec-row{grid-template-columns:24px minmax(0,1fr);padding:10px 10px}",
      "  .bnx-rec-row .bnx-rec-cell{grid-column:2}",
      "  .bnx-rec-row .bnx-rec-course{color:var(--dsw-alias-label-secondary)}",
      "  .bnx-rec-row .bnx-rec-actions-inline{grid-column:2}",
      "  .bnx-rec-summary-main{align-items:flex-start}",
      "  .bnx-review-stage{padding:18px 12px 28px}",
      "  .bnx-review-card{padding:17px 15px}",
      "  .bnx-review-question{font-size:18px}",
      "  .bnx-review-ratings{gap:4px}",
      "  .bnx-rate{padding:7px 2px;font-size:10px}",
      "  .bnx-focus-top{padding:0 12px;height:auto;min-height:48px;flex-wrap:wrap;padding-top:5px;padding-bottom:5px}",
      "  .bnx-modal{padding:14px}",
      "}"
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
      if (!response.ok || payload?.ok === false) {
        const error = new Error(payload?.error || `HTTP ${response.status}`)
        error.status = response.status
        error.payload = payload
        throw error
      }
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

        h(RecordsManagerV17, { t, onProof: openProof }),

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

    const BNX_ROUTE_KEY = 'dsh-notes:course-center:v1'
    const BNX_ICONS = {
      play: ['M8 5v14l11-7z'],
      home: ['M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z'],
      book: ['M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z', 'M4 5.5v15.5', 'M8 7.5h8M8 11h6'],
      clock: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M12 7v5l3 2'],
      layers: ['M12 3 3 8l9 5 9-5z', 'M3 12.5 12 17.5l9-5', 'M3 16.5 12 21.5l9-5'],
      search: ['M10.7 4a6.7 6.7 0 1 0 0 13.4 6.7 6.7 0 0 0 0-13.4z', 'm16 16 4.7 4.7'],
      folder: ['M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
      file: ['M6 3h8l4 4v14H6z', 'M14 3v5h5', 'M9 12h6M9 16h6'],
      arrowLeft: ['M20 12H5', 'm11 6-6 6 6 6'],
      chevronRight: ['m9 5 7 7-7 7'],
      chevronDown: ['m6 9 6 6 6-6'],
      more: ['M5 12a1 1 0 1 0 0 .01', 'M12 12a1 1 0 1 0 0 .01', 'M19 12a1 1 0 1 0 0 .01'],
      plus: ['M12 5v14M5 12h14'],
      pause: ['M8 5v14M16 5v14'],
      refresh: ['M20 11a8 8 0 1 0 1 5', 'M20 4v7h-7'],
      trash: ['M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6'],
      check: ['m5 12 4 4L19 6'],
      warning: ['M12 4 3 20h18z', 'M12 9v5M12 17.5v.2'],
      restore: ['M4 12a8 8 0 1 0 2.4-5.7', 'M4 4v5h5'],
      sparkle: ['m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', 'm19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z'],
      close: ['m6 6 12 12M18 6 6 18'],
      download: ['M12 4v12M7 11l5 5 5-5M4 20h16'],
      info: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 11v6M12 7.5v.2'],
    }

    function BnxIcon({ name, size = 16 }) {
      const paths = BNX_ICONS[name] || []
      return h('svg', { className: 'bnx-icon', width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true' },
        paths.map((d, index) => h('path', { key: index, d })))
    }

    function bnxTabOfRoute(route) {
      if (!route) return 'home'
      if (route.name === 'batch') return 'batch'
      if (route.name === 'review') return 'review'
      if (route.name === 'home') return 'home'
      return 'courses'
    }

    function bnxDefaultNavMemory() {
      return {
        home: { name: 'home' },
        courses: { name: 'courses' },
        batch: { name: 'batch', tab: 'records', screen: 'list' },
      }
    }

    function bnxLoadStoredState() {
      try {
        const raw = window.sessionStorage.getItem(BNX_ROUTE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        return parsed && typeof parsed === 'object' ? parsed : null
      } catch { return null }
    }

    function bnxStoreState(value) {
      try { window.sessionStorage.setItem(BNX_ROUTE_KEY, JSON.stringify(value)) } catch {}
    }

    function bnxValidRoute(route) {
      if (!route || typeof route !== 'object') return { name: 'home' }
      if (route.name === 'home' || route.name === 'courses') return { name: route.name }
      if (route.name === 'course') return route.courseId ? { name: 'course', courseId: String(route.courseId), filters: route.filters || 'all' } : { name: 'courses' }
      if (route.name === 'asset') return route.assetId ? route : { name: 'courses' }
      if (route.name === 'batch') return { name: 'batch', tab: route.tab === 'trash' ? 'trash' : 'records', screen: route.screen === 'new' ? 'new' : 'list' }
      if (route.name === 'review') return { name: 'review', courseId: route.courseId || null, returnTo: route.returnTo && typeof route.returnTo === 'object' ? route.returnTo : { name: 'home' } }
      return { name: 'home' }
    }

    function BnxStatusBadge({ status, t }) {
      const cls = ['completed'].includes(status) ? 'bnx-badge-green'
        : ['failed'].includes(status) ? 'bnx-badge-red'
          : ['running', 'queued', 'cancelling'].includes(status) ? 'bnx-badge-orange'
            : ['cancelled', 'interrupted', 'partial', 'paused'].includes(status) ? 'bnx-badge-amber' : 'bnx-badge-gray'
      return h('span', { className: 'bnx-badge ' + cls }, statusLabel(t, status))
    }

    function BnxBatchBadge({ status, t }) {
      const cls = ['completed'].includes(status) ? 'bnx-badge-green'
        : ['failed'].includes(status) ? 'bnx-badge-red'
          : ['running', 'queued'].includes(status) ? 'bnx-badge-orange'
            : ['paused', 'partial'].includes(status) ? 'bnx-badge-amber' : 'bnx-badge-gray'
      return h('span', { className: 'bnx-badge ' + cls }, batchStatusLabel(t, status))
    }

    function BnxTabs({ t, active, dueCount, onSelect }) {
      const items = [['home', t('v17.nav.home'), 'home', null], ['courses', t('v17.nav.courses'), 'book', null], ['review', t('v17.nav.review'), 'clock', dueCount], ['batch', t('v17.nav.batch'), 'layers', null]]
      return h('div', { className: 'bnx-mobile-tabs' }, items.map(([key, label, icon, badge]) => h('button', {
        key, type: 'button', className: 'bnx-mobile-tab' + (active === key ? ' active' : ''), onClick: () => onSelect(key),
      }, h(BnxIcon, { name: icon, size: 14 }), label, badge ? h('span', { className: 'bnx-tab-count' }, String(badge)) : null)))
    }

    function bnxRecordsQuery(filters, includePage = true, page = 1) {
      const params = new URLSearchParams()
      params.set('status', filters.status || 'all')
      if (includePage) { params.set('page', String(page)); params.set('pageSize', '15') }
      if (filters.courseId) params.set('courseId', filters.courseId)
      if (filters.groupBy) params.set('groupBy', filters.groupBy)
      if (filters.q) params.set('q', filters.q)
      if (filters.timeRange && filters.timeRange !== 'all') params.set('from', new Date(Date.now() - (Number(filters.timeRange) || 7) * 86400000).toISOString())
      return params.toString()
    }

    function RecordsManagerV17({ t, onProof }) {
      const [filters, setFilters] = useState({ status: 'all', courseId: '', groupBy: '', timeRange: 'all', q: '' })
      const [qInput, setQInput] = useState('')
      const [page, setPage] = useState(1)
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [message, setMessage] = useState(null)
      const [selected, setSelected] = useState([])
      const [selectedMeta, setSelectedMeta] = useState({})
      const [allScope, setAllScope] = useState(false)
      const [busy, setBusy] = useState('')
      const [reload, setReload] = useState(0)
      const [dialog, setDialog] = useState(null)
      const [reassignCourseId, setReassignCourseId] = useState('')
      const [reassignNewName, setReassignNewName] = useState('')
      const [purgePlugin, setPurgePlugin] = useState(false)
      const [purgePdf, setPurgePdf] = useState(false)
      const headCheckRef = useRef(null)

      const notify = (text, isError = false) => setMessage({ text, error: isError })
      const clearSelection = useCallback(() => { setSelected([]); setSelectedMeta({}); setAllScope(false) }, [])

      useEffect(() => {
        let alive = true
        setLoading(true); setError('')
        api('/records?' + bnxRecordsQuery(filters, true, page)).then((result) => {
          if (!alive) return
          setData(result); setLoading(false)
        }).catch((err) => { if (alive) { setError(err?.message || String(err)); setLoading(false) } })
        return () => { alive = false }
      }, [filters, page, reload])

      const items = data?.items || []
      const pageIds = items.map((row) => row.id)
      const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
      const somePageSelected = pageIds.some((id) => selected.includes(id))
      useEffect(() => {
        if (headCheckRef.current) headCheckRef.current.indeterminate = somePageSelected && !allPageSelected
      }, [somePageSelected, allPageSelected])

      const updateFilter = (key, value) => {
        if (filters[key] === value) return
        const hadSelection = selected.length > 0
        setFilters((prev) => ({ ...prev, [key]: value }))
        setPage(1)
        clearSelection()
        if (hadSelection) notify(t('v17.records.filtersCleared'))
      }
      const rememberRows = (rows) => {
        const next = {}
        for (const row of rows) {
          next[row.id] = { active: Boolean(row.active), deleted: Boolean(row.deletedAt), taskStatus: row.taskStatus, canDelete: Boolean(row.canDelete), canRestore: Boolean(row.deletedAt) }
        }
        return next
      }
      const toggleRow = (row) => {
        setAllScope(false)
        setSelected((prev) => {
          if (prev.includes(row.id)) {
            setSelectedMeta((meta) => { const copy = { ...meta }; delete copy[row.id]; return copy })
            return prev.filter((id) => id !== row.id)
          }
          setSelectedMeta((meta) => ({ ...meta, [row.id]: rememberRows([row])[row.id] }))
          return [...prev, row.id]
        })
      }
      const togglePage = () => {
        if (!items.length) return
        setAllScope(false)
        if (allPageSelected) {
          setSelected((prev) => prev.filter((id) => !pageIds.includes(id)))
          setSelectedMeta((meta) => { const copy = { ...meta }; for (const id of pageIds) delete copy[id]; return copy })
        } else {
          setSelected((prev) => [...new Set([...prev, ...pageIds])])
          setSelectedMeta((meta) => {
            const patch = rememberRows(items)
            return { ...meta, ...patch }
          })
        }
      }
      const selectAllFiltered = async () => {
        if (!data || data.total <= items.length || loading) return
        setBusy('select-all')
        try {
          const result = await api('/records/selection?' + bnxRecordsQuery(filters, false))
          const entries = result.items || []
          setSelected(entries.map((row) => row.id))
          const meta = {}
          for (const row of entries) {
            meta[row.id] = { active: Boolean(row.active), deleted: Boolean(row.deleted), taskStatus: row.taskStatus, canDelete: Boolean(row.canDelete), canRestore: Boolean(row.canRestore) }
          }
          setSelectedMeta(meta)
          setAllScope(true)
        } catch (err) {
          notify(t('v17.records.selectionFailed').replace('{error}', err?.message || err), true)
        } finally { setBusy('') }
      }
      const eligibleIds = (ids, mode) => {
        const metaFor = (id) => selectedMeta[id] || { active: false, deleted: false }
        if (mode === 'restore') return ids.filter((id) => metaFor(id).deleted)
        return ids.filter((id) => !metaFor(id).active)
      }
      const finishAction = (res, successKey, sourceIds = null) => {
        const results = Array.isArray(res?.results) ? res.results : []
        const failedIds = results.filter((r) => !r.ok).map((r) => r.id)
        const ok = results.filter((r) => r.ok).length
        const failed = results.length - ok
        if (failed > 0) notify(t('records.partial').replace('{ok}', String(ok)).replace('{failed}', String(failed)), true)
        else notify(t(successKey).replace('{count}', String(ok)))
        if (failedIds.length) {
          setSelected(failedIds)
          setSelectedMeta((prev) => {
            const next = {}
            for (const id of failedIds) if (prev[id]) next[id] = prev[id]
            return next
          })
          setAllScope(false)
        } else {
          clearSelection()
        }
        setDialog(null)
        setReload((n) => n + 1)
      }
      const finishError = (err, successKey, dialogOpen = false) => {
        const results = err?.payload?.results
        if (Array.isArray(results) && results.length) {
          finishAction({ results }, successKey)
          return
        }
        notify(t('records.actionFailed').replace('{error}', err?.message || err), true)
        if (dialogOpen) setDialog(null)
      }
      const runSoftDelete = async (ids) => {
        const eligible = eligibleIds(ids, 'soft')
        const skipped = ids.length - eligible.length
        if (!eligible.length) { notify(t('v17.records.noneEligible'), true); return }
        if (!window.confirm(t('v17.records.confirmSoftDetailed').replace('{eligible}', String(eligible.length)).replace('{skipped}', String(skipped)))) return
        setBusy('delete'); notify('')
        try {
          const res = await api('/records/delete', { method: 'POST', body: { ids, mode: 'soft' } })
          finishAction(res, 'records.softDeleted')
        } catch (err) { finishError(err, 'records.softDeleted') }
        finally { setBusy('') }
      }
      const runRestore = async (ids) => {
        const eligible = eligibleIds(ids, 'restore')
        if (!eligible.length) { notify(t('v17.records.noneEligible'), true); return }
        if (!window.confirm(t('v17.records.confirmRestoreDetailed').replace('{count}', String(eligible.length)))) return
        setBusy('restore'); notify('')
        try {
          const res = await api('/records/restore', { method: 'POST', body: { ids } })
          finishAction(res, 'records.restored')
        } catch (err) { finishError(err, 'records.restored') }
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
        if (!eligibleIds(ids, 'reassign').length) { notify(t('v17.records.noneEligible'), true); return }
        setReassignCourseId(''); setReassignNewName(''); setDialog({ type: 'reassign', ids })
      }
      const openPurge = (ids) => {
        if (!eligibleIds(ids, 'purge').length) { notify(t('v17.records.noneEligible'), true); return }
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
          finishAction(res, 'action.ok')
        } catch (err) { finishError(err, 'action.ok', true) }
        finally { setBusy('') }
      }
      const applyPurge = async () => {
        if (!dialog?.ids?.length) return
        setBusy('purge')
        try {
          const res = await api('/records/delete', { method: 'POST', body: { ids: dialog.ids, mode: 'purge', cleanup: { pluginData: purgePlugin, pdf: purgePdf } } })
          finishAction(res, 'records.purgeDone')
        } catch (err) { finishError(err, 'records.purgeDone', true) }
        finally { setBusy('') }
      }

      const selectedCount = selected.length
      const isTrashView = filters.status === 'trash'
      const allSelectable = data && !allScope && data.total > items.length && selectedCount < data.total
      const selectedLabel = allScope
        ? t('v17.records.selectedAll').replace('{count}', String(selectedCount))
        : (selectedCount > 0 && allPageSelected && selectedCount === pageIds.length
          ? t('v17.records.selectedPage').replace('{count}', String(selectedCount))
          : t('v17.records.selectedCount').replace('{count}', String(selectedCount)))
      const selectedEligibleCount = (mode) => eligibleIds(selected, mode).length
      const lastDialogIds = dialog?.ids || []
      const dialogEligible = dialog?.type === 'reassign' ? selectedEligibleCount('reassign') : dialog?.type === 'purge' ? eligibleIds(dialog?.ids || [], 'purge').length : 0
      const dialogSkipped = dialog ? lastDialogIds.length - dialogEligible : 0

      let lastGroup = null
      return h('section', { className: 'bn-section' },
        h('div', { className: 'bnx-rec-page' },
          h('div', { className: 'bnx-rec-top' },
            h('div', null, h('div', { className: 'bnx-eyebrow' }, t('nav')), h('h3', { className: 'bnx-h2' }, t('records.title')), h('div', { className: 'bnx-sub' }, t('v17.records.subtitle'))),
            h('button', { type: 'button', className: 'bnx-btn small', onClick: () => setReload((n) => n + 1), disabled: loading }, h(BnxIcon, { name: 'refresh', size: 13 }), t('records.refresh'))),
          message?.text ? h('div', { className: 'bnx-msg' + (message.error ? ' error' : '') }, message.text) : null,
          error ? h('div', { className: 'bnx-error' }, h('span', null, t('loadFailed').replace('{error}', error)), h('button', { type: 'button', className: 'bnx-btn small', onClick: () => setReload((n) => n + 1) }, t('v17.retry'))) : null,
          h('div', { className: 'bnx-rec-toolbar' },
            h('select', { className: 'bn-select', value: filters.status, onChange: (e) => updateFilter('status', e.target.value), 'aria-label': t('records.status') },
              [['all', 'records.status.all'], ['active', 'records.status.active'], ['completed', 'tasks.completed'], ['failed', 'tasks.failed'], ['cancelled', 'tasks.cancelled'], ['interrupted', 'tasks.interrupted'], ['trash', 'records.status.trash']].map(([value, key]) => h('option', { key: value, value }, t(key)))),
            h('select', { className: 'bn-select', value: filters.courseId, onChange: (e) => updateFilter('courseId', e.target.value), 'aria-label': t('records.course') },
              h('option', { value: '' }, t('records.course.all')),
              (data?.courses || []).map((course) => h('option', { key: course.id, value: course.id }, course.name))),
            h('select', { className: 'bn-select', value: filters.groupBy, onChange: (e) => updateFilter('groupBy', e.target.value), 'aria-label': t('records.group') },
              [['', 'records.group.none'], ['course', 'records.group.course'], ['date', 'records.group.date'], ['status', 'records.group.status']].map(([value, key]) => h('option', { key: value || 'none', value }, t(key)))),
            h('select', { className: 'bn-select', value: filters.timeRange, onChange: (e) => updateFilter('timeRange', e.target.value), 'aria-label': t('records.time') },
              [['all', 'records.time.all'], ['7', 'records.time.7'], ['30', 'records.time.30']].map(([value, key]) => h('option', { key: value, value }, t(key)))),
            h('input', { className: 'bn-input bnx-rec-search', value: qInput, placeholder: t('records.searchPlaceholder'), onChange: (e) => setQInput(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') updateFilter('q', qInput.trim()) }, 'aria-label': t('records.searchPlaceholder') }),
            h('button', { type: 'button', className: 'bnx-btn small', onClick: () => updateFilter('q', qInput.trim()) }, t('records.search'))),
          h('div', { className: 'bnx-rec-summary-bar' },
            h('div', { className: 'bnx-rec-summary-main' },
              selectedCount > 0 ? h('span', null, h('b', null, selectedLabel), ' · ', t('v17.records.selectScope')) : h('span', null, t('v17.records.selectHint')),
              h('span', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
                allSelectable ? h('button', { type: 'button', className: 'bnx-link', disabled: busy === 'select-all', onClick: () => void selectAllFiltered() }, busy === 'select-all' ? t('loading') : t('v17.records.selectAll').replace('{count}', String(data.total))) : null,
                selectedCount > 0 ? h('button', { type: 'button', className: 'bnx-link', onClick: clearSelection, style: { color: 'var(--dsw-alias-label-secondary)' } }, t('v17.records.clearSelection')) : null)),
            selectedCount > 0 ? h('div', { className: 'bnx-rec-actions' },
              isTrashView
                ? h(React.Fragment, null,
                  h('button', { type: 'button', className: 'bnx-btn small', disabled: Boolean(busy) || selectedEligibleCount('restore') === 0, onClick: () => void runRestore(selected) }, t('records.restore')),
                  h('button', { type: 'button', className: 'bnx-btn small danger', disabled: Boolean(busy) || selectedEligibleCount('purge') === 0, onClick: () => openPurge(selected) }, t('records.purge')))
                : h(React.Fragment, null,
                  h('button', { type: 'button', className: 'bnx-btn small', disabled: Boolean(busy) || selectedEligibleCount('reassign') === 0, onClick: () => openReassign(selected) }, t('records.reassign')),
                  h('button', { type: 'button', className: 'bnx-btn small danger', disabled: Boolean(busy) || selectedEligibleCount('soft') === 0, onClick: () => void runSoftDelete(selected) }, t('records.softDelete')),
                  h('button', { type: 'button', className: 'bnx-btn small danger', disabled: Boolean(busy) || selectedEligibleCount('purge') === 0, onClick: () => openPurge(selected) }, t('records.purge'))),
              h('span', { style: { marginLeft: 'auto' } }, t('v17.records.selectScope'))) : null),
          h('div', { className: 'bnx-rec-table' },
            h('div', { className: 'bnx-rec-head' },
              h('input', { ref: headCheckRef, type: 'checkbox', checked: allPageSelected, onChange: togglePage, disabled: !items.length, 'aria-label': t('records.selected').replace('{count}', String(selectedCount)) }),
              h('span', null, t('v17.records.col.record')), h('span', null, t('v17.records.col.course')), h('span', null, t('v17.records.col.status')), h('span', null, t('v17.records.col.version'))),
            loading && !data ? h('div', { className: 'bnx-rec-empty' }, t('records.loading')) : null,
            !loading && data && !items.length ? h('div', { className: 'bnx-rec-empty' }, t('records.empty')) : null,
            items.map((row) => {
              const group = recordGroup(row, filters.groupBy, t)
              const showGroup = filters.groupBy && group.key !== lastGroup
              lastGroup = group.key
              const activeStatus = ['queued', 'running', 'cancelling'].includes(row.taskStatus)
              return h(React.Fragment, { key: row.id },
                showGroup ? h('div', { className: 'bnx-rec-group' }, group.label, data?.groups?.find((g) => g.key === group.key) ? ` · ${data.groups.find((g) => g.key === group.key).count}` : '') : null,
                h('div', { className: 'bnx-rec-row' + (selected.includes(row.id) ? ' selected' : '') },
                  h('input', { type: 'checkbox', checked: selected.includes(row.id), onChange: () => toggleRow(row), className: 'bnx-rec-check', 'aria-label': row.id }),
                  h('div', null,
                    h('div', { className: 'bnx-rec-title' }, row.title || row.url || row.id),
                    h('div', { className: 'bnx-rec-meta' }, `${row.id} · ${fmtDateTime(row.createdAt)}${row.version ? ` · v${row.version}` : ''}`),
                    row.pdfPath ? h('div', { className: 'bnx-rec-mono' }, row.pdfPath) : null,
                    row.pdfMissing ? h('div', { className: 'bnx-rec-meta' }, t('course.asset.pdfMissing')) : null,
                    row.error ? h('div', { className: 'bnx-rec-meta' }, row.error) : null,
                    row.deletedAt ? h('div', { className: 'bnx-rec-meta' }, t('records.deletedAt')) : null,
                    h('div', { className: 'bnx-rec-actions-inline' },
                      row.deletedAt ? h('button', { type: 'button', className: 'bnx-btn small', disabled: Boolean(busy), onClick: () => void runRestore([row.id]) }, t('records.restore')) : null,
                      !row.deletedAt && row.hasTranscript ? h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: () => onProof(row.id) }, t('records.proofread')) : null,
                      !row.deletedAt && row.taskStatus === 'completed' && row.pdfPath && !row.pdfMissing ? h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: () => window.open(API_BASE + '/library/generations/' + encodeURIComponent(row.id) + '/pdf', '_blank', 'noopener') }, t('records.openPdf')) : null,
                      activeStatus ? h('button', { type: 'button', className: 'bnx-btn small danger', disabled: busy === row.id + ':cancel', onClick: () => void runTaskAction(row.id, 'cancel') }, t('records.cancel')) : null,
                      !row.deletedAt && ['failed', 'cancelled', 'interrupted'].includes(row.taskStatus) ? h('button', { type: 'button', className: 'bnx-btn small ghost', disabled: busy === row.id + ':retry', onClick: () => void runTaskAction(row.id, 'retry') }, t('records.retry')) : null)),
                  h('div', { className: 'bnx-rec-cell bnx-rec-course' }, row.courseName || row.originalCourseName || t('records.noCourse'), row.reassigned ? h('div', { className: 'bnx-rec-meta' }, t('records.reassigned')) : null),
                  h('div', { className: 'bnx-rec-cell' }, h(BnxStatusBadge, { status: row.taskStatus, t })),
                  h('div', { className: 'bnx-rec-cell' }, row.version ? `v${row.version}` : '—'))
              )
            })),
          data && data.totalPages > 1 ? h('div', { className: 'bnx-rec-pagination' },
            h('span', null, t('v17.records.page').replace('{page}', String(data.page)).replace('{pages}', String(data.totalPages))),
            h('span', { className: 'row', style: { gap: '5px' } },
              h('button', { type: 'button', className: 'bnx-btn small', disabled: data.page <= 1, onClick: () => setPage(Math.max(1, data.page - 1)) }, t('records.prev')),
              h('button', { type: 'button', className: 'bnx-btn small', disabled: data.page >= data.totalPages, onClick: () => setPage(Math.min(data.totalPages, data.page + 1)) }, t('records.next')))) : null,
          dialog?.type === 'reassign' && h('div', { className: 'bnx-overlay', onClick: (e) => { if (e.target === e.currentTarget) setDialog(null) } },
            h('div', { className: 'bnx-modal', role: 'dialog', 'aria-modal': 'true' },
              h('h3', { className: 'bnx-modal-title' }, t('records.reassignTitle')),
              h('p', { className: 'bnx-modal-body' }, t('records.reassignHint')),
              h('p', { className: 'bnx-modal-body' }, t('v17.records.modalCounts').replace('{eligible}', String(dialogEligible)).replace('{skipped}', String(dialogSkipped))),
              h('label', { className: 'bnx-field' }, h('span', { className: 'bnx-meta' }, t('records.targetCourse')),
                h('select', { className: 'bn-select', value: reassignCourseId, onChange: (e) => { setReassignCourseId(e.target.value); setReassignNewName('') } },
                  h('option', { value: '' }, '—'), (data?.courses || []).map((course) => h('option', { key: course.id, value: course.id }, course.name)))),
              h('input', { className: 'bn-input', placeholder: t('records.newCoursePlaceholder'), value: reassignNewName, onChange: (e) => { setReassignNewName(e.target.value); if (e.target.value) setReassignCourseId('') } }),
              h('div', { className: 'bnx-modal-actions' },
                h('button', { type: 'button', className: 'bnx-btn', onClick: () => setDialog(null) }, t('records.cancelBtn')),
                h('button', { type: 'button', className: 'bnx-btn primary', disabled: Boolean(busy) || (!reassignCourseId && !reassignNewName.trim()), onClick: () => void applyReassign() }, t('records.apply'))))),
          dialog?.type === 'purge' && h('div', { className: 'bnx-overlay', onClick: (e) => { if (e.target === e.currentTarget) setDialog(null) } },
            h('div', { className: 'bnx-modal', role: 'dialog', 'aria-modal': 'true' },
              h('h3', { className: 'bnx-modal-title' }, t('records.purgeTitle').replace('{count}', String(dialog.ids.length))),
              h('p', { className: 'bnx-modal-body' }, t('records.purgeHint')),
              h('p', { className: 'bnx-modal-body' }, t('v17.records.modalCounts').replace('{eligible}', String(dialogEligible)).replace('{skipped}', String(dialogSkipped))),
              h('label', { className: 'bn-check' }, h('input', { type: 'checkbox', checked: purgePlugin, onChange: (e) => setPurgePlugin(e.target.checked) }), h('span', null, t('records.purgePluginData'))),
              h('label', { className: 'bn-check' }, h('input', { type: 'checkbox', checked: purgePdf, onChange: (e) => setPurgePdf(e.target.checked) }), h('span', null, t('records.purgePdf'))),
              h('div', { className: 'bnx-modal-actions' },
                h('button', { type: 'button', className: 'bnx-btn', onClick: () => setDialog(null) }, t('records.cancelBtn')),
                h('button', { type: 'button', className: 'bnx-btn danger', disabled: Boolean(busy), onClick: () => void applyPurge() }, t('records.purgeConfirm')))))
        )
      )
    }

    function CourseShellV17({ t, active, crumbs, dueCount, recent, onNavigate, onRefresh, onOpenRecent, searchQ, setSearchQ, searchOpen, setSearchOpen, searchState, onOpenSearchResult, children }) {
      const inputRef = useRef(null)
      const wrapRef = useRef(null)
      useEffect(() => {
        const handler = (event) => {
          if ((event.ctrlKey || event.metaKey) && String(event.key || '').toLowerCase() === 'k') {
            event.preventDefault(); setSearchOpen(true); setTimeout(() => inputRef.current?.focus(), 0)
          } else if (event.key === 'Escape' && searchOpen) { setSearchOpen(false) }
        }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
      }, [searchOpen, setSearchOpen])
      useEffect(() => {
        if (!searchOpen) return
        const handler = (event) => { if (wrapRef.current && !wrapRef.current.contains(event.target)) setSearchOpen(false) }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
      }, [searchOpen, setSearchOpen])
      const hasResults = searchOpen && searchQ.trim()
      const navItems = [
        ['home', t('v17.nav.home'), 'home', null],
        ['courses', t('v17.nav.courses'), 'book', null],
        ['review', t('v17.nav.review'), 'clock', dueCount > 0 ? dueCount : null],
        ['batch', t('v17.nav.batch'), 'layers', null],
      ]
      return h('div', { className: 'bnx-app' },
        h('div', { className: 'bnx-shell' },
          h('aside', { className: 'bnx-nav' },
            h('div', { className: 'bnx-brand' }, h('div', { className: 'bnx-logo' }, '学'), h('div', null, h('div', { className: 'bnx-brand-name' }, t('nav')), h('div', { className: 'bnx-brand-sub' }, t('v17.appSubtitle')))),
            navItems.map(([key, label, icon, badge]) => h('button', {
              key, type: 'button', className: 'bnx-nav-item' + (active === key ? ' active' : ''), 'aria-current': active === key ? 'page' : undefined, onClick: () => onNavigate(key),
            }, h(BnxIcon, { name: icon }), label, badge ? h('span', { className: 'bnx-nav-count' }, String(badge)) : null)),
            h('div', { className: 'bnx-nav-line' }),
            h('div', { className: 'bnx-nav-caption' }, t('v17.nav.recent')),
            (recent || []).slice(0, 3).map((asset) => h('button', { key: asset.id, type: 'button', className: 'bnx-nav-recent', onClick: () => onOpenRecent(asset), title: asset.title || '' }, h('span', { className: 'bnx-dot' }), asset.title || t('course.asset.noDoc'))),
            h('div', { className: 'bnx-nav-foot' }, t('v17.nav.foot'))),
          h('div', { className: 'bnx-main' },
            h('header', { className: 'bnx-topbar' },
              h('div', { className: 'bnx-crumb' },
                (crumbs || []).map((crumb, index) => h(React.Fragment, { key: index },
                  index > 0 ? h('span', { className: 'bnx-crumb-sep' }, '/') : null,
                  crumb.onClick && index !== (crumbs || []).length - 1
                    ? h('button', { type: 'button', className: 'bnx-crumb-btn', onClick: crumb.onClick }, crumb.label)
                    : h(index === (crumbs || []).length - 1 ? 'b' : 'span', null, crumb.label)))),
              h('div', { className: 'bnx-topbar-right' },
                h('div', { className: 'bnx-search-wrap', ref: wrapRef },
                  h('div', { className: 'bnx-search' }, h(BnxIcon, { name: 'search', size: 14 }), h('input', {
                    ref: inputRef, className: 'bnx-search-input', value: searchQ, placeholder: t('v17.searchPlaceholder'), 'aria-label': t('v17.searchPlaceholder'),
                    onFocus: () => setSearchOpen(true), onChange: (e) => { setSearchQ(e.target.value); setSearchOpen(true) },
                    onKeyDown: (e) => { if (e.key === 'Enter' && searchState?.results?.length) { onOpenSearchResult(searchState.results[0]) } },
                  }), h('span', { className: 'bnx-search-kbd' }, 'Ctrl K')),
                  hasResults ? h('div', { className: 'bnx-search-panel' },
                    h('div', { className: 'bnx-meta', style: { padding: '2px 5px 7px' } }, searchState?.loading ? t('v17.searchLoading') : searchState?.error ? t('v17.searchError').replace('{error}', searchState.error) : t('course.search.results').replace('{q}', searchQ.trim()).replace('{count}', String(searchState?.total ?? searchState?.results?.length ?? 0))),
                    searchState?.results?.length ? searchState.results.map((hit) => h('button', {
                      key: hit.generationId || (hit.assetId + ':' + hit.version), type: 'button', className: 'bnx-search-result', onClick: () => onOpenSearchResult(hit),
                    }, h('div', { className: 'bnx-search-result-title' }, hit.title || '—'), h('div', { className: 'bnx-search-result-meta' }, [hit.courseName || '', hit.version ? `v${hit.version}` : '', hit.section || ''].filter(Boolean).join(' · ')), h('div', { className: 'bnx-search-result-snip' }, hit.snippet || hit.summary || ''))) : (!searchState?.loading && !searchState?.error ? h('div', { className: 'bnx-empty', style: { padding: '14px 8px' } }, t('course.search.empty')) : null)) : null),
                h('button', { type: 'button', className: 'bnx-icon-btn', onClick: onRefresh, 'aria-label': t('refresh'), title: t('refresh') }, h(BnxIcon, { name: 'refresh', size: 15 }))),
              h('div', null)),
            h(BnxTabs, { t, active, dueCount, onSelect: onNavigate }),
            h('main', { className: 'bnx-content' }, children))))
    }

    function HomeViewV17({ t, overview, loading, error, onOpenCourse, onOpenCourses, onOpenAsset, onOpenBatch, onOpenReview, onRefresh }) {
      const [busyAction, setBusyAction] = useState('')
      const [actionError, setActionError] = useState('')
      if (loading && !overview) return h('div', { className: 'bnx-empty' }, t('loading'))
      if (error && !overview) return h('div', { className: 'bnx-error' }, h('span', null, t('course.loadFailed').replace('{error}', error)), h('button', { type: 'button', className: 'bnx-btn small', onClick: onRefresh }, t('v17.retry')))
      const stats = overview?.stats || { courses: 0, dueCount: 0 }
      const courses = overview?.courses || []
      const recent = overview?.recent || []
      const dueCount = Number(stats.dueCount || overview?.dueCount || 0)
      const unfinishedTasks = overview?.unfinishedTasks || []
      const pausedBatches = overview?.pausedBatches || []
      const last = recent[0] || null
      let lastCourse = null
      if (last) for (const course of courses) if ((course.assets || []).some((asset) => asset.id === last.id)) { lastCourse = course; break }
      const resumeBatch = async (id) => {
        setBusyAction('batch:' + id); setActionError('')
        try { await api(`/batches/${encodeURIComponent(id)}/resume`, { method: 'POST', body: {} }); await onRefresh() }
        catch (err) { setActionError(t('v17.home.resumeFailed').replace('{error}', err?.message || err)) }
        finally { setBusyAction('') }
      }
      const retryTask = async (id) => {
        setBusyAction('task:' + id); setActionError('')
        try { await api(`/tasks/${encodeURIComponent(id)}/retry`, { method: 'POST', body: {} }); await onRefresh() }
        catch (err) { setActionError(t('v17.home.retryFailed').replace('{error}', err?.message || err)) }
        finally { setBusyAction('') }
      }
      let hero = null
      if (last) {
        const viewCourse = lastCourse ? h('button', { type: 'button', className: 'bnx-btn ghost', onClick: () => onOpenCourse(lastCourse.id) }, t('v17.home.viewCourse')) : null
        const sub = `${lastCourse?.name || t('v17.home.noteFallback')}${last.lastOpenedAt ? ' · ' + t('v17.home.lastOpenedAt').replace('{time}', fmtDateTime(last.lastOpenedAt)) : ''}`
        hero = h('div', { className: 'bnx-card accent bnx-hero-card' },
          h('div', { className: 'bnx-hero-eyebrow' }, t('v17.home.continueLast')),
          h('div', { className: 'bnx-hero-title' }, last.title || t('course.asset.noDoc')),
          h('div', { className: 'bnx-hero-sub' }, sub),
          h('div', { className: 'bnx-hero-actions' },
            h('button', { type: 'button', className: 'bnx-btn primary', onClick: () => onOpenAsset(last.id) }, h(BnxIcon, { name: 'play', size: 14 }), t('v17.home.continueReading')),
            viewCourse))
      } else if (dueCount > 0) {
        hero = h('div', { className: 'bnx-card accent bnx-hero-card' },
          h('div', { className: 'bnx-hero-eyebrow' }, t('v17.home.reviewFirst')),
          h('div', { className: 'bnx-hero-title' }, t('v17.home.reviewTitle')),
          h('div', { className: 'bnx-hero-sub' }, t('v17.home.reviewSub')),
          h('div', { className: 'bnx-hero-actions' }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: () => onOpenReview(null) }, h(BnxIcon, { name: 'clock', size: 14 }), t('v17.home.startReview'))))
      } else if (courses.length) {
        hero = h('div', { className: 'bnx-card accent bnx-hero-card' },
          h('div', { className: 'bnx-hero-eyebrow' }, t('v17.home.courseFirst')),
          h('div', { className: 'bnx-hero-title' }, courses[0].name || t('records.noCourse')),
          h('div', { className: 'bnx-hero-sub' }, t('v17.home.courseSub').replace('{videos}', String(courses[0].videoCount || 0)).replace('{versions}', String(courses[0].versionCount || 0))),
          h('div', { className: 'bnx-hero-actions' }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: () => onOpenCourse(courses[0].id) }, t('v17.home.viewCourse'))))
      } else {
        hero = h('div', { className: 'bnx-card bnx-hero-card' },
          h('div', { className: 'bnx-empty' },
            h('strong', null, t('v17.home.emptyTitle')), t('v17.home.emptyBody'),
            h('div', { style: { marginTop: '9px' } }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: onOpenBatch }, t('course.openBatch')))))
      }
      const recentRows = recent.slice(0, 4).map((asset, index) => h('button', { key: asset.id, type: 'button', className: 'bnx-recent-item', onClick: () => onOpenAsset(asset.id) },
        h('span', { className: 'bnx-dot-box' }, String(index + 1).padStart(2, '0')),
        h('span', null, h('span', { className: 'bnx-recent-title' }, asset.title || t('course.asset.noDoc')), h('span', { className: 'bnx-recent-meta' }, fmtDateTime(asset.lastOpenedAt) || '—'))))
      const courseRows = courses.slice(0, 4).map((course) => h('button', { key: course.id, type: 'button', className: 'bnx-recent-item', onClick: () => onOpenCourse(course.id) },
        h('span', { className: 'bnx-dot-box' }, (course.name || '课').slice(0, 1)),
        h('span', { style: { flex: 1 } }, h('span', { className: 'bnx-recent-title' }, course.name || t('records.noCourse')), h('span', { className: 'bnx-recent-meta' }, `${course.videoCount || 0} 视频 · ${course.versionCount || 0} 版本`)),
        course.dueCount ? h('span', { className: 'bnx-badge bnx-badge-orange' }, String(course.dueCount)) : null))
      const pausedRows = pausedBatches.map((batch) => h('div', { key: batch.id, className: 'bnx-inline-card', style: { alignItems: 'flex-start', marginBottom: '9px' } },
        h('div', { style: { minWidth: 0 } },
          h('div', { className: 'bnx-inline-title' }, batch.courseName || batch.title || batch.id),
          h('div', { className: 'bnx-meta' }, t('v17.home.pausedBatch').replace('{done}', String(batch.counts?.completed || 0)).replace('{total}', String(batch.totalCount || 0)))),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' } },
          h('span', { className: 'bnx-badge bnx-badge-amber' }, t('batch.status.paused')),
          h('button', { type: 'button', className: 'bnx-btn small primary', disabled: busyAction === 'batch:' + batch.id, onClick: () => void resumeBatch(batch.id) }, t('batch.resume')))))
      const taskRows = unfinishedTasks.slice(0, 5).map((task) => h('div', { key: task.id, className: 'bnx-inline-card', style: { alignItems: 'flex-start', marginBottom: '8px' } },
        h('div', { style: { minWidth: 0 } },
          h('div', { className: 'bnx-inline-title' }, task.title || task.id),
          h('div', { className: 'bnx-meta' }, `${task.id} · ${fmtDateTime(task.updatedAt || task.createdAt)}`)),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' } },
          h('span', { className: 'bnx-badge ' + (task.status === 'failed' ? 'bnx-badge-red' : task.status === 'interrupted' ? 'bnx-badge-amber' : 'bnx-badge-orange') }, statusLabel(t, task.status)),
          ['failed', 'cancelled', 'interrupted'].includes(task.status) ? h('button', { type: 'button', className: 'bnx-btn small', disabled: busyAction === 'task:' + task.id, onClick: () => void retryTask(task.id) }, t('tasks.retry')) : null)))
      return h('div', null,
        h('div', { className: 'bnx-pagehead' },
          h('div', null, h('div', { className: 'bnx-eyebrow' }, t('v17.home.eyebrow')), h('h1', { className: 'bnx-h1' }, t('v17.home.title')), h('div', { className: 'bnx-sub' }, t('v17.home.subtitle'))),
          h('div', { className: 'bnx-pagehead-actions' }, h('span', { className: 'bnx-tag' }, t('v17.home.localIndex').replace('{count}', String(courses.length))))),
        actionError ? h('div', { className: 'bnx-error', style: { marginBottom: '10px' } }, h('span', null, actionError), h('button', { type: 'button', className: 'bnx-btn small', onClick: () => setActionError('') }, t('v17.close'))) : null,
        h('div', { className: 'bnx-home-grid' },
          h('div', { className: 'bnx-home-main' },
            hero,
            h('div', { className: 'bnx-home-lists' },
              h('div', { className: 'bnx-card' },
                h('div', { className: 'bnx-card-head' }, h('h3', { className: 'bnx-card-title' }, t('v17.home.recentTitle')), h('button', { type: 'button', className: 'bnx-link', onClick: onOpenCourses }, t('v17.home.viewAll'))),
                recent.length ? h('div', { className: 'bnx-list' }, recentRows) : h('div', { className: 'bnx-empty' }, t('v17.home.noRecent'))),
              h('div', { className: 'bnx-card' },
                h('div', { className: 'bnx-card-head' }, h('h3', { className: 'bnx-card-title' }, t('v17.home.coursesTitle')), h('button', { type: 'button', className: 'bnx-link', onClick: onOpenCourses }, t('v17.home.view'))),
                courses.length ? h('div', { className: 'bnx-list' }, courseRows) : h('div', { className: 'bnx-empty' }, t('v17.home.noCourses'))))),
          h('div', { className: 'bnx-home-side' },
            h('div', { className: 'bnx-card tint' },
              h('div', { className: 'bnx-card-title' }, t('v17.home.dueTitle')),
              h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '5px', marginTop: '5px' } }, h('span', { className: 'bnx-big-count' }, String(dueCount)), h('span', { className: 'bnx-big-sub' }, t('v17.home.dueCount').replace('{count}', String(dueCount)))),
              h('div', { className: 'bnx-sub', style: { marginTop: '2px', marginBottom: '9px' } }, t('v17.home.dueMeta')),
              h('button', { type: 'button', className: 'bnx-btn primary', disabled: dueCount === 0, onClick: () => onOpenReview(null) }, t('v17.home.startReview'))),
            h('div', { className: 'bnx-card' },
              h('div', { className: 'bnx-card-head' }, h('h3', { className: 'bnx-card-title' }, t('course.unfinished.title')), h('button', { type: 'button', className: 'bnx-link', onClick: onOpenBatch }, t('v17.home.viewAll'))),
              pausedRows,
              taskRows,
              !pausedBatches.length && !unfinishedTasks.length ? h('div', { className: 'bnx-empty' }, t('course.unfinished.empty')) : null))))
    }

    function CoursesViewV17({ t, courses, loading, error, onRetry, onOpenCourse, onNewBatch }) {
      if (loading && !courses.length) return h('div', { className: 'bnx-empty' }, t('loading'))
      if (error) return h('div', { className: 'bnx-error' }, h('span', null, t('course.loadFailed').replace('{error}', error)), h('button', { type: 'button', className: 'bnx-btn small', onClick: onRetry }, t('v17.retry')))
      return h('div', null,
        h('div', { className: 'bnx-pagehead' },
          h('div', null, h('div', { className: 'bnx-eyebrow' }, t('v17.courses.eyebrow')), h('h1', { className: 'bnx-h1' }, t('v17.courses.title')), h('div', { className: 'bnx-sub' }, t('v17.courses.subtitle').replace('{count}', String(courses.length)))),
          h('div', { className: 'bnx-pagehead-actions' }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: onNewBatch }, h(BnxIcon, { name: 'plus', size: 14 }), t('v17.courses.newBatch')))),
        courses.length ? h('div', { className: 'bnx-course-grid' }, courses.map((course) => {
          const tags = [...new Set((course.assets || []).flatMap((asset) => asset.tags || []).filter(Boolean))].slice(0, 3)
          return h('button', { key: course.id, type: 'button', className: 'bnx-course-card', onClick: () => onOpenCourse(course.id) },
            h('div', { className: 'bnx-course-card-head' }, h('div', null, h('div', { className: 'bnx-course-card-title' }, course.name || t('records.noCourse')), h('div', { className: 'bnx-course-card-path', title: course.folderPath || '' }, course.folderPath || t('course.course.noFolder'))), h(BnxIcon, { name: 'chevronRight', size: 16 })),
            h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' } }, h('span', { className: 'bnx-tag' }, t('v17.courses.videos').replace('{count}', String(course.videoCount || 0))), h('span', { className: 'bnx-tag' }, t('v17.courses.versions').replace('{count}', String(course.versionCount || 0))), course.dueCount ? h('span', { className: 'bnx-badge bnx-badge-orange' }, t('v17.courses.due').replace('{count}', String(course.dueCount))) : null),
            h('div', { className: 'bnx-course-card-tags' }, tags.map((tag) => h('span', { key: tag, className: 'bnx-tag' }, `#${tag}`))),
            h('div', { className: 'bnx-course-card-foot' }, h('span', null, t('v17.courses.updated').replace('{date}', course.latestAt ? fmtDateTime(course.latestAt) : '—')), h('span', null, t('v17.courses.open'))))
        })) : h('div', { className: 'bnx-card bnx-empty' }, h('strong', null, t('v17.courses.emptyTitle')), t('v17.courses.emptyBody'), h('div', { style: { marginTop: '9px' } }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: onNewBatch }, t('v17.course.emptyBatch')))),
        h('div', { className: 'bnx-meta', style: { marginTop: '12px', lineHeight: 1.65 } }, t('v17.courses.info')))
    }

    function CourseViewV17({ t, courseId, filter, onFilterChange, onBack, onOpenAsset, onOpenReview, refreshKey }) {
      const [course, setCourse] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [reload, setReload] = useState(0)
      useEffect(() => {
        let alive = true
        setLoading(true); setError('')
        api('/library/courses/' + encodeURIComponent(courseId)).then((data) => { if (alive) { setCourse(data.course); setLoading(false) } })
          .catch((err) => { if (alive) { setError(err?.message || String(err)); setLoading(false) } })
        return () => { alive = false }
      }, [courseId, refreshKey, reload])
      if (loading && !course) return h('div', { className: 'bnx-empty' }, t('course.loading'))
      if (error) return h('div', { className: 'bnx-error' }, h('span', null, t('course.loadFailed').replace('{error}', error)), h('button', { type: 'button', className: 'bnx-btn small', onClick: onBack }, t('v17.course.back')))
      if (!course) return null
      const assets = course.assets || []
      const dueCount = Number(course.dueCount || 0)
      const countDue = assets.filter((asset) => Number(asset.dueCount || 0) > 0).length
      const countMissing = assets.filter((asset) => Boolean(asset.generations?.[0]?.pdfMissing)).length
      const filtered = assets.filter((asset) => filter === 'due' ? Number(asset.dueCount || 0) > 0 : filter === 'missing' ? Boolean(asset.generations?.[0]?.pdfMissing) : true)
      const openPdf = (gen) => { if (gen) window.open(API_BASE + '/library/generations/' + encodeURIComponent(gen.id) + '/pdf', '_blank', 'noopener') }
      return h('div', null,
        h('button', { type: 'button', className: 'bnx-backlink', onClick: onBack }, h(BnxIcon, { name: 'arrowLeft', size: 14 }), t('v17.course.back')),
        h('div', { className: 'bnx-pagehead' },
          h('div', null, h('div', { className: 'bnx-eyebrow' }, t('v17.course.eyebrow')), h('h1', { className: 'bnx-h1' }, course.name || t('records.noCourse')), h('div', { className: 'bnx-mono' }, course.folderPath || t('course.course.noFolder')), h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '7px' } }, h('span', { className: 'bnx-tag' }, t('v17.course.videos').replace('{count}', String(course.videoCount || 0))), h('span', { className: 'bnx-tag' }, t('v17.course.versions').replace('{count}', String(course.versionCount || 0))), dueCount ? h('span', { className: 'bnx-badge bnx-badge-orange' }, t('v17.course.dueFilter').replace('{count}', String(dueCount))) : null)),
            h('div', { className: 'bnx-pagehead-actions' }, dueCount > 0 ? h('button', { type: 'button', className: 'bnx-btn primary', onClick: () => onOpenReview(course.id) }, h(BnxIcon, { name: 'clock', size: 14 }), t('v17.course.startReview').replace('{count}', String(dueCount))) : null)),
        h('div', { className: 'bnx-filterbar' },
          h('button', { type: 'button', className: 'bnx-filter' + (filter === 'all' ? ' active' : ''), onClick: () => onFilterChange('all') }, `${t('v17.course.filter.all')} ${assets.length}`),
          h('button', { type: 'button', className: 'bnx-filter' + (filter === 'due' ? ' active' : ''), onClick: () => onFilterChange('due') }, `${t('v17.course.filter.due')} ${countDue}`),
          h('button', { type: 'button', className: 'bnx-filter' + (filter === 'missing' ? ' active' : ''), onClick: () => onFilterChange('missing') }, `${t('v17.course.filter.missing')} ${countMissing}`),
          h('span', { className: 'bnx-meta', style: { marginLeft: 'auto' } }, t('v17.course.sort'))),
        filtered.length ? h('div', { className: 'bnx-asset-list' }, filtered.map((asset) => {
          const latest = asset.generations?.[0] || null
          const missing = Boolean(latest?.pdfMissing)
          return h('div', { key: asset.id, className: 'bnx-asset-row' },
            h('div', { className: 'bnx-asset-main' },
              h('div', { className: 'bnx-asset-titleline' }, h('span', { className: 'bnx-page-tag' }, 'P' + (asset.page ?? '—')), h('button', { type: 'button', className: 'bnx-asset-title', onClick: () => onOpenAsset(asset.id, latest?.id || null) }, asset.title || latest?.title || '—'), latest?.version ? h('span', { className: 'bnx-badge bnx-badge-gray' }, 'v' + latest.version) : null, latest?.pdfMissing ? h('span', { className: 'bnx-badge bnx-badge-amber' }, t('v17.course.missing')) : null, Number(asset.dueCount || 0) > 0 ? h('span', { className: 'bnx-badge bnx-badge-orange' }, t('v17.course.dueFilter').replace('{count}', String(asset.dueCount))) : null),
              h('div', { className: 'bnx-asset-meta' }, [fmtDateTime(latest?.completedAt || latest?.createdAt), latest?.revisionId ? latest.revisionId : null, latest && !missing ? t('v17.course.pdfAvailable') : null].filter(Boolean).join(' · ')),
              h('div', { className: 'bnx-asset-summary' }, asset.latestSummary || latest?.summary || ''),
              (asset.tags || []).length ? h('div', { className: 'bnx-asset-tags' }, asset.tags.slice(0, 6).map((tag) => h('span', { key: tag, className: 'bnx-tag' }, `#${tag}`))) : null),
            h('div', { className: 'bnx-asset-actions' }, h('button', { type: 'button', className: 'bnx-btn small', onClick: () => onOpenAsset(asset.id, latest?.id || null) }, t('v17.course.open')), latest && !missing ? h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: () => openPdf(latest) }, t('v17.course.pdf')) : null))
        })) : h('div', { className: 'bnx-card bnx-empty' }, assets.length ? t('v17.course.noFiltered') : t('course.course.assetsEmpty')))
    }

    function AssetViewV17({ t, assetId, initialGenerationId, highlight, onBack, onOpenReview, refreshKey }) {
      const [asset, setAsset] = useState(null)
      const [selectedId, setSelectedId] = useState(initialGenerationId || '')
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [busy, setBusy] = useState('')
      const [message, setMessage] = useState(null)
      const [tagInput, setTagInput] = useState('')
      const [showProof, setShowProof] = useState(false)
      const [reload, setReload] = useState(0)
      const [activeSection, setActiveSection] = useState('')
      const requestRef = useRef(0)
      useEffect(() => { setSelectedId(initialGenerationId || ''); setShowProof(false); setTagInput(''); setActiveSection('') }, [assetId, initialGenerationId])
      useEffect(() => {
        let alive = true
        const requestId = ++requestRef.current
        setLoading(true); setError('')
        const query = selectedId ? `?generation=${encodeURIComponent(selectedId)}` : ''
        api('/library/assets/' + encodeURIComponent(assetId) + query).then((data) => {
          if (!alive || requestId !== requestRef.current) return
          setAsset(data.asset); setLoading(false)
        }).catch((err) => { if (alive && requestId === requestRef.current) { setError(err?.message || String(err)); setLoading(false) } })
        return () => { alive = false }
      }, [assetId, selectedId, reload, refreshKey])
      if (loading && !asset) return h('div', { className: 'bnx-empty' }, t('course.asset.loading'))
      if (error) return h('div', { className: 'bnx-error' }, h('span', null, t('course.loadFailed').replace('{error}', error)), h('button', { type: 'button', className: 'bnx-btn small', onClick: onBack }, t('v17.asset.backCourse')))
      if (!asset) return null
      const currentId = selectedId || asset.selectedGenerationId
      const gen = asset.generations?.find((item) => item.id === currentId) || asset.generations?.[0] || null
      const noteDoc = asset.noteDoc || null
      const blocks = (noteDoc?.blocks || []).filter((block) => (block.section || block.kind === 'heading') && !(block.kind === 'heading' && block.level === 1))
      const headings = (noteDoc?.blocks || []).filter((block) => block.kind === 'heading' && block.level >= 2)
      const activeId = activeSection || headings[0]?.id || ''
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
      const scrollToBlock = (id) => { setActiveSection(id); try { document.getElementById('bnx-note-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) } catch {} }
      return h('div', null,
        h('button', { type: 'button', className: 'bnx-backlink', onClick: onBack }, h(BnxIcon, { name: 'arrowLeft', size: 14 }), t('v17.asset.backCourse')),
        h('div', { className: 'bnx-pagehead', style: { marginBottom: '8px' } },
          h('div', { style: { minWidth: 0 } },
            h('div', { className: 'bnx-eyebrow' }, t('v17.asset.eyebrow')),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' } }, h('h1', { className: 'bnx-h1', style: { fontSize: '23px', margin: 0 } }, asset.title || gen?.title || '—'), gen?.version ? h('span', { className: 'bnx-badge bnx-badge-green' }, 'v' + (gen.version || '?')) : null, gen?.revisionId ? h('span', { className: 'bnx-tag' }, gen.revisionId) : null),
            h('div', { className: 'bnx-meta', style: { marginTop: '5px' } }, [gen?.courseName || asset.courseName, fmtDateTime(gen?.completedAt || gen?.createdAt), asset.packs?.length ? t('v17.asset.packsCount').replace('{count}', String(asset.packs.length)) : null].filter(Boolean).join(' · '))),
          h('div', { className: 'bnx-note-head-actions' },
            gen && !gen.pdfMissing ? h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: openPdf }, h(BnxIcon, { name: 'file', size: 13 }), t('course.asset.openPdf')) : null,
            gen ? h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: () => setShowProof((x) => !x) }, h(BnxIcon, { name: 'edit', size: 13 }), showProof ? t('course.asset.closeProof') : t('course.asset.proof')) : null,
            gen ? h('button', { type: 'button', className: 'bnx-btn small primary', disabled: Boolean(busy), onClick: () => void generate() }, h(BnxIcon, { name: 'sparkle', size: 13 }), busy === 'generate' ? t('course.asset.generating') : t('course.asset.generate')) : null)),
        message?.text ? h('div', { className: 'bnx-msg' + (message.error ? ' error' : ''), style: { marginBottom: '9px' } }, message.text) : null,
        gen?.pdfMissing ? h('div', { className: 'bnx-warn', style: { marginBottom: '9px' } }, h('b', null, t('v17.asset.missingPdf')), h('div', { className: 'bnx-mono', style: { marginTop: '3px' } }, gen.pdfPath || t('course.asset.noPdf'))) : null,
        h('div', { className: 'bnx-note-grid' },
          h('aside', { className: 'bnx-card soft bnx-toc' },
            h('div', { className: 'bnx-toc-title' }, t('v17.asset.toc')),
            headings.length ? headings.map((block) => h('button', { key: block.id, type: 'button', className: 'bnx-toc-item' + (activeId === block.id ? ' active' : ''), onClick: () => scrollToBlock(block.id) }, block.text)) : h('div', { className: 'bnx-meta' }, '—'),
            h('div', { style: { height: '1px', background: 'var(--dsw-alias-border-l1)', margin: '10px 0' } }),
            h('div', { className: 'bnx-toc-title', style: { marginBottom: '4px' } }, t('v17.asset.versionLabel')),
            h('div', { className: 'bnx-meta' }, gen?.version ? `v${gen.version}` : '—'),
            h('div', { className: 'bnx-meta' }, gen?.revisionId ? gen.revisionId : t('v17.asset.original'))),
          h('div', { className: 'bnx-card bnx-note-body' },
            noteDoc && blocks.length ? blocks.map((block) => h('div', { key: block.id, id: 'bnx-note-' + block.id, className: 'bnx-note-block ' + block.kind + (block.section ? '' : ' meta') },
              block.kind === 'heading' ? h('h4', { className: 'bnx-note-block heading', style: { margin: block.level >= 2 ? '14px 0 4px' : '0 0 4px', fontSize: block.level >= 2 ? '16px' : '20px' } }, h(Highlighted, { text: block.text, query: highlight })) : h('p', null, h(Highlighted, { text: block.text, query: highlight }), highlight && String(block.text).toLowerCase().includes(String(highlight).toLowerCase()) ? h('span', { className: 'bnx-timechip' }, t('v17.asset.searchHit')) : null))) : h('div', { className: 'bnx-empty' }, h('strong', null, t('course.asset.knowledge')), t('course.asset.noDoc'), gen && !gen.pdfMissing ? h('div', { style: { marginTop: '8px' } }, h('button', { type: 'button', className: 'bnx-btn small', onClick: openPdf }, t('course.asset.openPdf'))) : null)),
          h('aside', { className: 'bnx-note-aside' },
            h('div', { className: 'bnx-card bnx-note-aside-card' },
              h('div', { className: 'bnx-card-title', style: { fontSize: '12px', marginBottom: '5px' } }, t('course.asset.version')),
              h('select', { className: 'bn-select', style: { width: '100%', fontSize: '11px', padding: '5px 6px' }, value: currentId || '', onChange: (e) => { setSelectedId(e.target.value); setShowProof(false); setActiveSection('') } },
                (asset.generations || []).map((item) => h('option', { key: item.id, value: item.id }, `v${item.version ?? '?'} · ${fmtDateTime(item.completedAt || item.createdAt)}`))),
              h('div', { className: 'bnx-kv', style: { marginTop: '7px' } }, h('span', null, t('v17.asset.versionLabel')), h('b', null, gen?.version ? 'v' + gen.version : '—')),
              h('div', { className: 'bnx-kv' }, h('span', null, t('v17.asset.revision')), h('b', null, gen?.revisionId || t('v17.asset.original'))),
              gen?.pdfPath && !gen.pdfMissing ? h('div', { className: 'bnx-kv' }, h('span', null, t('v17.asset.pdfPath')), h('b', null, t('v17.asset.pdfAvailable'))) : null),
            h('div', { className: 'bnx-card bnx-note-aside-card' },
              h('div', { className: 'bnx-card-title', style: { fontSize: '12px', marginBottom: '4px' } }, t('v17.asset.packs')),
              asset.packs?.length ? asset.packs.map((pack) => h('div', { key: pack.id, className: 'bnx-pack-mini' },
                h('div', { style: { fontSize: '11px', fontWeight: 600 } }, t('course.asset.packSummary').replace('{cards}', String(pack.cardCount)).replace('{quizzes}', String(pack.quizCount)).replace('{due}', String(pack.dueCount))),
                h('div', { className: 'bnx-meta' }, fmtDateTime(pack.createdAt)),
                h('div', { className: 'bnx-pack-buttons' }, h('button', { type: 'button', className: 'bnx-btn small', onClick: () => void exportPack(pack, 'md') }, t('course.asset.exportMd')), h('button', { type: 'button', className: 'bnx-btn small', onClick: () => void exportPack(pack, 'tsv') }, t('course.asset.exportTsv'))),
                pack.dueCount > 0 ? h('button', { type: 'button', className: 'bnx-btn small primary', style: { marginTop: '6px' }, onClick: () => onOpenReview(gen?.courseId || null) }, t('course.asset.review')) : null)) : h('div', { className: 'bnx-meta' }, t('course.asset.packsEmpty')),
              h('div', { className: 'bnx-card-title', style: { fontSize: '12px', margin: '11px 0 4px' } }, t('v17.asset.summary')),
              h('div', { className: 'bnx-sub', style: { fontSize: '11px', lineHeight: 1.6 } }, gen?.summary || asset.latestSummary || '—')),
            h('div', { className: 'bnx-card bnx-note-aside-card' },
              h('div', { className: 'bnx-card-title', style: { fontSize: '12px', marginBottom: '5px' } }, t('course.asset.tags')),
              (asset.tags || []).length ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } }, asset.tags.map((tag) => h('span', { key: tag, className: 'bnx-tag-chip' }, tag, h('button', { type: 'button', className: 'bnx-tag-remove', onClick: () => void updateTags(asset.tags.filter((x) => x !== tag)), disabled: Boolean(busy), 'aria-label': 'remove ' + tag }, '×')))) : h('div', { className: 'bnx-meta' }, t('course.asset.tagsEmpty')),
              h('div', { className: 'bnx-tag-add' }, h('input', { className: 'bn-input', value: tagInput, placeholder: t('course.asset.tagsHint'), onChange: (e) => setTagInput(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }, 'aria-label': t('course.asset.addTag') }), h('button', { type: 'button', className: 'bnx-btn small', onClick: addTag, disabled: Boolean(busy) || !tagInput.trim() }, t('v17.asset.add')))))),
        showProof && gen ? h('div', { style: { marginTop: '12px' } }, h(ProofPanel, { t, taskId: gen.id, onChanged: () => setReload((n) => n + 1) })) : null)
    }

    function NewBatchV17({ t, pickDirectory, onBack, onCreated }) {
      const [url, setUrl] = useState('')
      const [source, setSource] = useState(null)
      const [inspecting, setInspecting] = useState(false)
      const [inspectError, setInspectError] = useState('')
      const [selectedPages, setSelectedPages] = useState([])
      const [rangeText, setRangeText] = useState('')
      const [courses, setCourses] = useState([])
      const [selectedCourseId, setSelectedCourseId] = useState('')
      const [targetFolder, setTargetFolder] = useState('')
      const [pathState, setPathState] = useState(null)
      const [manual, setManual] = useState(!pickDirectory)
      const [checking, setChecking] = useState(false)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const pathRequest = useRef(0)
      const pickerSupported = typeof pickDirectory === 'function'
      useEffect(() => {
        let alive = true
        api('/library/overview').then((data) => { if (alive) setCourses(data.courses || []) }).catch(() => {})
        return () => { alive = false }
      }, [])
      const inspect = async () => {
        if (!url.trim()) return
        setInspecting(true); setInspectError(''); setError('')
        try {
          const data = await api('/batches/inspect', { method: 'POST', body: { url: url.trim() } })
          setSource(data.source); setSelectedPages((data.source?.items || []).slice(0, 1).map((item) => Number(item.page))); setRangeText('')
        } catch (err) { setInspectError(t('batch.inspectFailed').replace('{error}', err?.message || err)) }
        finally { setInspecting(false) }
      }
      const togglePage = (page) => setSelectedPages((prev) => prev.includes(page) ? prev.filter((p) => p !== page) : [...prev, page].sort((a, b) => a - b))
      const applyRange = () => {
        try {
          const pages = parsePageTokensClient(rangeText)
          const available = new Set((source?.items || []).map((item) => Number(item.page)))
          const unknown = pages.filter((page) => !available.has(page))
          if (unknown.length) throw new Error('不存在的分P：' + unknown.slice(0, 8).join('、'))
          setSelectedPages(pages)
        } catch (err) { setInspectError(err?.message || String(err)) }
      }
      const checkPath = async (folder) => {
        const directory = String(folder || '').trim()
        if (!directory) { setPathState({ status: 'error', message: t('v17.batch.new.pathRequired') }); return }
        const requestId = ++pathRequest.current
        setChecking(true); setPathState(null)
        try {
          const data = await api('/batches/destination/check', { method: 'POST', body: { targetFolder: directory } })
          if (requestId !== pathRequest.current) return
          setPathState({ status: 'ok', destination: data.destination })
        } catch (err) {
          if (requestId !== pathRequest.current) return
          setPathState({ status: 'error', message: err?.message || String(err) })
        } finally { if (requestId === pathRequest.current) setChecking(false) }
      }
      const selectCourse = (id) => {
        setSelectedCourseId(id)
        const course = courses.find((item) => item.id === id)
        if (course?.folderPath) {
          setTargetFolder(course.folderPath); setPathState(null); setError('')
          void checkPath(course.folderPath)
        }
      }
      const chooseFolder = async () => {
        if (!pickerSupported) { setManual(true); return }
        setError('')
        try {
          const result = await pickDirectory()
          if (!result || result.unsupported) { if (result?.unsupported) setManual(true); return }
          if (result.error) { setManual(true); setError(result.error); return }
          if (!result.path) return
          setTargetFolder(result.path); setSelectedCourseId(''); setPathState(null)
          await checkPath(result.path)
        } catch (err) { setManual(true); setError(err?.message || String(err)) }
      }
      const readCurrentPath = () => checkPath(targetFolder)
      const choosePath = () => {
        if (manual) void readCurrentPath()
        else void chooseFolder()
      }
      const create = async () => {
        if (!source || !selectedPages.length) { setError(t('v17.batch.new.sourceRequired')); return }
        if (pathState?.status !== 'ok') { setError(t('v17.batch.new.destinationRequired')); return }
        setBusy(true); setError('')
        try {
          const body = { url: url.trim(), selection: { pages: selectedPages }, targetFolder: pathState.destination.realPath }
          const matched = courses.find((course) => course.id === selectedCourseId)
          if (matched?.name) body.courseName = matched.name
          const data = await api('/batches', { method: 'POST', body })
          onCreated?.(data.batch)
        } catch (err) { setError(t('batch.createFailed').replace('{error}', err?.message || err)) }
        finally { setBusy(false) }
      }
      const normalizedPath = (value) => String(value || '').replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()
      const realPath = pathState?.status === 'ok' ? pathState.destination.realPath : ''
      const matchedCourse = courses.find((course) => course.folderPath && realPath && normalizedPath(course.folderPath) === normalizedPath(realPath))
      const selectedCourse = courses.find((course) => course.id === selectedCourseId)
      const canCreate = Boolean(source && selectedPages.length && pathState?.status === 'ok' && !busy)
      const selectedTitle = source?.title ? t('v17.batch.new.sourceTitle').replace('{title}', source.title) : ''
      return h('div', null,
        h('button', { type: 'button', className: 'bnx-backlink', onClick: onBack }, h(BnxIcon, { name: 'arrowLeft', size: 14 }), t('v17.batch.new.back')),
        h('div', { className: 'bnx-pagehead', style: { marginBottom: '9px' } },
          h('div', null, h('div', { className: 'bnx-eyebrow' }, t('v17.batch.new.eyebrow')), h('h1', { className: 'bnx-h1', style: { fontSize: '24px' } }, t('v17.batch.new.title')), h('div', { className: 'bnx-sub' }, t('v17.batch.new.subtitle')))),
        inspectError ? h('div', { className: 'bnx-error', style: { marginBottom: '8px' } }, h('span', null, inspectError), h('button', { type: 'button', className: 'bnx-btn small', onClick: () => setInspectError('') }, t('v17.close'))) : null,
        error ? h('div', { className: 'bnx-error', style: { marginBottom: '8px' } }, h('span', null, error), h('button', { type: 'button', className: 'bnx-btn small', onClick: () => setError('') }, t('v17.close'))) : null,
        h('div', { className: 'bnx-batch-form-grid' },
          h('div', { className: 'bnx-form-col' },
            h('div', { className: 'bnx-card bnx-form-card' },
              h('div', { className: 'bnx-label' }, h('span', null, t('v17.batch.new.source'), ' *'), h('span', { className: 'bnx-meta', style: { fontWeight: 400 } }, t('v17.batch.new.sourceHint'))),
              h('div', { className: 'bnx-input-row' }, h('input', { className: 'bn-input', value: url, placeholder: 'https://www.bilibili.com/video/BV…', onChange: (e) => setUrl(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') void inspect() }, 'aria-label': t('v17.batch.new.source') }), h('button', { type: 'button', className: 'bnx-btn primary', disabled: inspecting || !url.trim(), onClick: () => void inspect() }, inspecting ? t('batch.inspecting') : t('batch.inspect'))),
              source ? h('div', { className: 'bnx-source-meta' }, h('span', { className: 'bnx-badge bnx-badge-green' }, t('v17.batch.new.readDone').replace('{count}', String(source.total || source.items?.length || 0))), h('span', { className: 'bnx-tag' }, source.providerName || source.provider || '—'), selectedTitle ? h('span', { className: 'bnx-meta' }, selectedTitle) : null) : null,
              source?.truncated ? h('div', { className: 'bnx-meta', style: { marginTop: '5px' } }, t('batch.truncated').replace('{total}', String(source.items?.length || 0))) : null),
            h('div', { className: 'bnx-card bnx-form-card' },
              h('div', { className: 'bnx-label' }, h('span', null, t('v17.batch.new.selectPages'), ' *'), h('span', { className: 'bnx-meta', style: { fontWeight: 400 } }, t('v17.batch.new.selected').replace('{selected}', String(selectedPages.length)).replace('{total}', String(source?.items?.length || 0)))),
              h('div', { className: 'bnx-input-row', style: { flexWrap: 'wrap' } }, h('input', { className: 'bn-input', style: { maxWidth: '150px' }, value: rangeText, placeholder: t('batch.rangePlaceholder'), onChange: (e) => setRangeText(e.target.value), 'aria-label': t('batch.rangePlaceholder') }), h('button', { type: 'button', className: 'bnx-btn small', onClick: applyRange, disabled: !rangeText.trim() || !source }, t('batch.applyRange')), h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: () => setSelectedPages((source?.items || []).map((item) => Number(item.page))), disabled: !source }, t('v17.batch.new.all')), h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: () => setSelectedPages([]), disabled: !source }, t('v17.batch.new.clear'))),
              source ? h('div', { className: 'bnx-page-grid' }, (source.items || []).map((item) => h('button', { key: item.page, type: 'button', className: 'bnx-page-chip' + (selectedPages.includes(Number(item.page)) ? ' on' : ''), title: item.title || '', onClick: () => togglePage(Number(item.page)) }, `P${item.page}${item.title ? ' · ' + item.title : ''}`))) : h('div', { className: 'bnx-meta', style: { marginTop: '7px' } }, t('v17.batch.new.noSource'))),
            h('div', { className: 'bnx-card bnx-form-card' },
              h('div', { className: 'bnx-label' }, h('span', null, t('v17.batch.new.destination'), ' *'), pickerSupported ? h('button', { type: 'button', className: 'bnx-link', style: { fontWeight: 400, fontSize: '11px' }, onClick: () => setManual((x) => !x) }, manual ? t('v17.batch.new.picker') : t('v17.batch.new.manual')) : null),
              h('select', { className: 'bn-select', value: selectedCourseId, onChange: (e) => selectCourse(e.target.value), style: { marginBottom: '6px', fontSize: '12px' }, 'aria-label': t('v17.batch.new.chooseExisting') }, h('option', { value: '' }, t('v17.batch.new.chooseExisting')), courses.filter((course) => course.folderPath).map((course) => h('option', { key: course.id, value: course.id }, `${course.name} · ${course.folderPath}`))),
              h('div', { className: 'bnx-input-row', style: { alignItems: 'stretch', flexWrap: 'wrap' } },
                h('input', { className: 'bn-input', style: { flex: '1 1 220px' }, value: targetFolder, readOnly: !manual, placeholder: t('v17.batch.new.pathPlaceholder'), onChange: (e) => { setTargetFolder(e.target.value); setSelectedCourseId(''); setPathState(null) }, 'aria-label': t('v17.batch.new.destination') }),
                manual ? h('button', { type: 'button', className: 'bnx-btn small', disabled: checking || !targetFolder.trim(), onClick: () => void readCurrentPath() }, checking ? t('v17.batch.new.checking') : t('v17.batch.new.checkPath')) : h('button', { type: 'button', className: 'bnx-btn small', disabled: checking, onClick: () => void chooseFolder() }, checking ? t('v17.batch.new.checking') : t('v17.batch.new.chooseFolder'))),
              h('div', { className: 'bnx-path-status' },
                h('span', null, t('v17.batch.new.destinationHelp')),
                checking ? h('span', { className: 'bnx-meta' }, t('v17.batch.new.checking')) : pathState?.status === 'ok' ? h('span', { className: 'bnx-path-ok' }, h(BnxIcon, { name: 'check', size: 13 }), t('v17.batch.new.pathOk')) : pathState?.status === 'error' ? h('span', { className: 'bnx-path-bad', title: pathState.message }, h(BnxIcon, { name: 'warning', size: 13 }), t('v17.batch.new.pathInvalid')) : null),
              pathState?.status === 'error' ? h('div', { className: 'bnx-warn', style: { marginTop: '6px' } }, pathState.message) : null,
              h('div', { className: 'bnx-path-status', style: { marginTop: '4px' } }, h('span', null, t('v17.batch.new.cancelNote')), pathState?.status === 'ok' ? h('span', { className: 'bnx-badge ' + (matchedCourse || selectedCourse ? 'bnx-badge-green' : 'bnx-badge-orange') }, matchedCourse || selectedCourse ? t('v17.batch.new.existingCourse') : t('v17.batch.new.newCourse')) : null),
              manual ? h('div', { className: 'bnx-meta', style: { marginTop: '5px' } }, t('v17.batch.new.manualHint')) : null),
            h('div', { className: 'bnx-meta', style: { display: 'flex', gap: '5px', alignItems: 'flex-start', lineHeight: 1.65 } }, h(BnxIcon, { name: 'info', size: 13 }), h('span', null, t('v17.batch.new.frozen')))),
          h('div', { className: 'bnx-summary-col' },
            h('div', { className: 'bnx-card tint bnx-preview-card' },
              h('div', { className: 'bnx-eyebrow', style: { marginBottom: '3px' } }, t('v17.batch.new.preview')),
              h('div', { className: 'bnx-preview-title' }, t('v17.batch.new.pdfCount').replace('{count}', String(selectedPages.length))),
              h('div', { className: 'bnx-preview-line' }, t('v17.batch.new.overviewNote')),
              h('div', { className: 'bnx-preview-rule' }),
              h('div', { className: 'bnx-preview-line', style: { marginTop: 0 } }, h('b', { style: { color: 'var(--dsw-alias-label-primary)' } }, t('v17.batch.new.direct')), h('div', { className: 'bnx-mono', style: { marginTop: '3px' } }, realPath || targetFolder || '—')),
              h('div', { className: 'bnx-meta', style: { marginTop: '7px' } }, t('v17.batch.new.noOverwrite')),
              h('div', { className: 'bnx-meta', style: { marginTop: '3px' } }, t('v17.batch.new.checkBefore')),
              h('div', { className: 'bnx-preview-actions' }, h('button', { type: 'button', className: 'bnx-btn primary', disabled: !canCreate, onClick: () => void create() }, busy ? t('batch.creating') : t('batch.create')), h('button', { type: 'button', className: 'bnx-btn ghost', disabled: busy, onClick: onBack }, t('v17.batch.new.cancel')))),
            h('div', { className: 'bnx-card soft', style: { padding: '10px 12px' } }, h('div', { className: 'bnx-card-title', style: { fontSize: '12px', marginBottom: '3px' } }, t('v17.batch.new.picker')), h('div', { className: 'bnx-meta', style: { lineHeight: 1.65 } }, t('v17.batch.new.pickerHelp'))))))
    }

    function BatchCardV17({ t, batch, tab, busy, menuOpen, onToggleMenu, onAction, onSkip, onRegenerate, onOpenOverview, onDelete, onRestore }) {
      const items = batch.items || []
      const done = batch.counts?.completed || 0
      const total = batch.totalCount || items.length
      const percent = total > 0 ? Math.round((done / total) * 100) : 0
      const terminal = ['completed', 'partial', 'failed', 'cancelled'].includes(batch.status)
      const isTrash = tab === 'trash' || Boolean(batch.deletedAt)
      const activeItem = items.find((item) => ['queued', 'running', 'cancelling'].includes(item.status))
      const openIdOf = (item) => item.taskId || (item.reused ? item.reusedTaskId : null)
      const menu = menuOpen ? h('div', { className: 'bnx-menu', role: 'menu' },
        done > 0 ? h('button', { type: 'button', className: 'bnx-menu-item', disabled: busy === batch.id + ':overview', onClick: () => onRegenerate(batch.id) }, h(BnxIcon, { name: 'refresh', size: 13 }), t('batch.overviewGen')) : null,
        batch.deletable ? h('button', { type: 'button', className: 'bnx-menu-item danger', disabled: Boolean(busy), onClick: () => onDelete(batch) }, h(BnxIcon, { name: 'trash', size: 13 }), t('v17.batch.moveTrash')) : null) : null
      const actions = []
      if (isTrash) {
        actions.push(h('button', { key: 'restore', type: 'button', className: 'bnx-btn small primary', disabled: busy === batch.id + ':restore', onClick: () => onRestore(batch.id) }, h(BnxIcon, { name: 'restore', size: 13 }), t('records.restore')))
      } else {
        if (!terminal) {
          actions.push(batch.status === 'paused'
            ? h('button', { key: 'resume', type: 'button', className: 'bnx-btn small primary', disabled: busy === batch.id + ':resume', onClick: () => onAction(batch.id, 'resume') }, h(BnxIcon, { name: 'play', size: 13 }), t('batch.resume'))
            : h('button', { key: 'pause', type: 'button', className: 'bnx-btn small', disabled: busy === batch.id + ':pause', onClick: () => onAction(batch.id, 'pause') }, h(BnxIcon, { name: 'pause', size: 13 }), t('batch.pause')))
        }
        if (terminal && batch.overview?.status !== 'pending' && (done > 0 || batch.deletable)) {
          actions.push(h('div', { key: 'menu', className: 'bnx-menu-wrap' },
            h('button', { type: 'button', className: 'bnx-btn small ghost', 'aria-label': t('v17.batch.more'), onClick: onToggleMenu }, '…'),
            menu))
        }
      }
      const head = h('div', { className: 'bnx-batch-head' },
        h('div', { style: { minWidth: 0 } },
          h('div', { className: 'bnx-batch-titleline' }, h('h3', { className: 'bnx-batch-title' }, batch.title || batch.url || batch.id), h(BnxBatchBadge, { status: batch.status, t })),
          h('div', { className: 'bnx-batch-path' }, h(BnxIcon, { name: 'folder', size: 13 }), h('code', { title: batch.targetDir || '' }, batch.targetDir || '—')),
          batch.destinationError ? h('div', { className: 'bnx-warn', style: { marginTop: '5px' } }, batch.destinationError) : null),
        h('div', { className: 'bnx-batch-actions' }, actions))
      if (isTrash) {
        return h('article', { className: 'bnx-card bnx-batch-card' },
          head,
          h('div', { className: 'bnx-batch-foot', style: { borderTop: 0, paddingTop: '0', marginTop: '6px' } },
            h('span', null, t('records.deletedAt') + ' · ' + fmtDateTime(batch.deletedAt)),
            h('span', null, t('batch.progress').replace('{done}', String(done)).replace('{total}', String(total)))))
      }
      const progressMeta = h('div', { className: 'bnx-batch-progressmeta' }, h('span', null, t('batch.progress').replace('{done}', String(done)).replace('{total}', String(total))), h('span', null, `${percent}%`))
      const progressBar = h('div', { className: 'bnx-progress' + (batch.status === 'running' ? ' running' : '') }, h('span', { style: { width: `${percent}%` } }))
      let overviewLine = null
      if (batch.overview?.status === 'ready') {
        overviewLine = h('div', { className: 'bnx-batch-foot', style: { borderTop: 0, paddingTop: '0', marginTop: '0' } },
          h('span', null, h('span', { className: 'bnx-badge bnx-badge-green' }, t('batch.overviewReady')), ' ' + t('batch.overviewVersion').replace('{version}', String(batch.overview.version || 1))),
          h('button', { type: 'button', className: 'bnx-btn small', onClick: () => onOpenOverview(batch.id) }, t('batch.overviewOpen')))
      } else if (batch.overview?.status === 'pending') {
        overviewLine = h('div', { className: 'bnx-batch-foot', style: { borderTop: 0, paddingTop: '0', marginTop: '0' } }, h('span', { className: 'bnx-meta' }, t('batch.overviewPending')))
      } else if (batch.overview?.status === 'failed') {
        overviewLine = h('div', { className: 'bnx-warn', style: { marginBottom: '8px' } }, t('batch.overviewError').replace('{error}', batch.overview.error || '—'), batch.overview.markdownPath ? ' ' + t('batch.overviewDraft').replace('{path}', batch.overview.markdownPath) : '')
      }
      let activeLine = null
      if (activeItem) {
        activeLine = h('div', { className: 'bnx-batch-current' },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
            h('span', { className: 'bnx-page-tag' }, 'P' + activeItem.page),
            h('span', { style: { fontWeight: 600, color: 'var(--dsw-alias-label-primary)' } }, activeItem.title || '—'),
            h(BnxStatusBadge, { status: activeItem.status, t }),
            h('button', { type: 'button', className: 'bnx-btn small ghost', style: { marginLeft: 'auto' }, disabled: busy === batch.id + ':skip', onClick: () => onSkip(batch.id, activeItem.id) }, t('batch.skip'))),
          activeItem.error ? h('div', { className: 'bnx-meta', style: { color: 'var(--dsw-alias-state-error-primary)' } }, activeItem.error) : null)
      }
      const details = items.length ? h('details', { className: 'bnx-batch-details' },
        h('summary', null, t('v17.batch.items').replace('{count}', String(items.length))),
        h('div', { style: { marginTop: '5px' } }, items.map((item) => {
          const openFileId = openIdOf(item)
          const canSkip = !terminal && !['completed', 'failed', 'cancelled', 'skipped', 'interrupted'].includes(item.status)
          return h('div', { key: item.id, className: 'bnx-batch-itemrow' },
            h('span', { className: 'bnx-page-tag' }, 'P' + item.page),
            h('div', null,
              h('div', { className: 'title' }, item.title || '—'),
              item.error ? h('div', { className: 'meta' }, item.error) : null,
              item.skipReason ? h('div', { className: 'meta' }, item.skipReason) : null,
              item.reused ? h('div', { className: 'meta' }, t('batch.itemReused')) : null,
              item.recordDeleted ? h('div', { className: 'meta' }, t('batch.recordDeleted')) : null),
            h(BnxStatusBadge, { status: item.status, t }),
            h('div', { style: { display: 'flex', gap: '4px', justifyContent: 'flex-end', flexWrap: 'wrap' } },
              canSkip ? h('button', { type: 'button', className: 'bnx-btn small ghost', disabled: busy === batch.id + ':skip', onClick: () => onSkip(batch.id, item.id) }, t('batch.skip')) : null,
              openFileId && item.status === 'completed' ? h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: () => window.open(API_BASE + '/library/generations/' + encodeURIComponent(openFileId) + '/pdf', '_blank', 'noopener') }, t('batch.openPdf')) : null))
        }))) : null
      return h('article', { className: 'bnx-card bnx-batch-card' },
        head, progressMeta, progressBar, overviewLine,
        batch.status === 'paused' && batch.resumeReason === 'restart' ? h('div', { className: 'bnx-meta', style: { marginBottom: '6px' } }, t('v17.batch.pausedRestart')) : null,
        activeLine, details)
    }

    function BatchViewV17({ t, tab = 'records', screen = 'list', onChange, pickDirectory, refreshKey }) {
      const [batches, setBatches] = useState([])
      const [counts, setCounts] = useState({ active: 0, trash: 0 })
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [message, setMessage] = useState(null)
      const [busy, setBusy] = useState('')
      const [reload, setReload] = useState(0)
      const [menuId, setMenuId] = useState(null)
      const [dialog, setDialog] = useState(null)
      useEffect(() => {
        if (!menuId) return
        const handler = (event) => { if (!event.target?.closest?.('.bnx-menu-wrap')) setMenuId(null) }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
      }, [menuId])
      useEffect(() => {
        if (screen !== 'list') return
        let alive = true
        const load = async (silent = false) => {
          if (!silent) setLoading(true)
          try {
            const data = await api('/batches?view=' + (tab === 'trash' ? 'trash' : 'active'))
            if (!alive) return
            setBatches(data.batches || []); setCounts(data.counts || { active: 0, trash: 0 }); setError('')
          } catch (err) { if (alive) setError(t('v17.batch.loadFailed').replace('{error}', err?.message || err)) }
          finally { if (alive && !silent) setLoading(false) }
        }
        void load()
        const timer = setInterval(() => { if (tab === 'records') void load(true) }, 4000)
        return () => { alive = false; clearInterval(timer) }
      }, [tab, screen, reload, refreshKey])
      if (screen === 'new') {
        return h(NewBatchV17, { t, pickDirectory, onBack: () => onChange({ tab, screen: 'list' }), onCreated: () => { setReload((n) => n + 1); onChange({ tab: 'records', screen: 'list' }) } })
      }
      const notify = (text, isError = false) => setMessage({ text, error: isError })
      const act = async (id, action) => {
        setBusy(id + ':' + action); setMenuId(null); notify('')
        try {
          const data = await api(`/batches/${encodeURIComponent(id)}/${action}`, { method: 'POST', body: {} })
          if (data.batch) setBatches((prev) => prev.map((batch) => batch.id === id ? data.batch : batch))
          setReload((n) => n + 1)
          if (action === 'resume') notify(t('v17.batch.resumed'))
        } catch (err) { notify(t('v17.batch.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const skip = async (batchId, itemId) => {
        setBusy(batchId + ':skip'); setMenuId(null); notify('')
        try {
          const data = await api(`/batches/${encodeURIComponent(batchId)}/items/${encodeURIComponent(itemId)}/skip`, { method: 'POST', body: {} })
          if (data.batch) setBatches((prev) => prev.map((batch) => batch.id === batchId ? data.batch : batch))
          setReload((n) => n + 1)
        } catch (err) { notify(t('v17.batch.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const regenerate = async (id) => {
        setBusy(id + ':overview'); setMenuId(null); notify('')
        try { await api(`/batches/${encodeURIComponent(id)}/overview`, { method: 'POST', body: {} }); setReload((n) => n + 1); notify(t('v17.batch.overviewSubmitted')) }
        catch (err) { notify(t('v17.batch.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const restore = async (id) => {
        setBusy(id + ':restore'); notify('')
        try { await api(`/batches/${encodeURIComponent(id)}/restore`, { method: 'POST', body: {} }); notify(t('v17.batch.restored')); setReload((n) => n + 1) }
        catch (err) { notify(t('v17.batch.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const confirmDelete = async () => {
        const id = dialog?.batch?.id
        if (!id) return
        setBusy(id + ':delete')
        try {
          await api(`/batches/${encodeURIComponent(id)}/delete`, { method: 'POST', body: {} })
          setDialog(null); notify(t('v17.batch.movedTrash')); setReload((n) => n + 1)
        } catch (err) { setDialog(null); notify(t('v17.batch.actionFailed').replace('{error}', err?.message || err), true) }
        finally { setBusy('') }
      }
      const openOverview = (id) => { window.open(API_BASE + '/batches/' + encodeURIComponent(id) + '/overview.pdf', '_blank', 'noopener') }
      const cards = batches.map((batch) => h(BatchCardV17, {
        key: batch.id, t, batch, tab, busy, menuOpen: menuId === batch.id,
        onToggleMenu: () => setMenuId(menuId === batch.id ? null : batch.id),
        onAction: act, onSkip: skip, onRegenerate: regenerate, onOpenOverview: openOverview,
        onDelete: (value) => { setMenuId(null); setDialog({ type: 'delete', batch: value }) }, onRestore: restore,
      }))
      const dialogBatch = dialog?.batch || null
      return h('div', null,
        h('div', { className: 'bnx-pagehead' },
          h('div', null, h('div', { className: 'bnx-eyebrow' }, t('v17.batch.eyebrow')), h('h1', { className: 'bnx-h1' }, t('batch.title')), h('div', { className: 'bnx-sub' }, t('v17.batch.subtitle'))),
          h('div', { className: 'bnx-pagehead-actions' }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: () => onChange({ tab: 'records', screen: 'new' }) }, h(BnxIcon, { name: 'plus', size: 14 }), t('v17.batch.newBatch')))),
        message?.text ? h('div', { className: 'bnx-msg' + (message.error ? ' error' : ''), style: { marginBottom: '9px' } }, message.text) : null,
        error ? h('div', { className: 'bnx-error', style: { marginBottom: '9px' } }, h('span', null, error), h('button', { type: 'button', className: 'bnx-btn small', onClick: () => setReload((n) => n + 1) }, t('v17.retry'))) : null,
        h('div', { className: 'bnx-tabs', role: 'tablist' },
          h('button', { type: 'button', className: 'bnx-tab' + (tab === 'records' ? ' active' : ''), onClick: () => { setMenuId(null); onChange({ tab: 'records', screen: 'list' }) }, role: 'tab', 'aria-selected': tab === 'records' }, t('v17.batch.tab.records'), h('span', { className: 'bnx-tab-count' }, String(counts.active ?? 0))),
          h('button', { type: 'button', className: 'bnx-tab' + (tab === 'trash' ? ' active' : ''), onClick: () => { setMenuId(null); onChange({ tab: 'trash', screen: 'list' }) }, role: 'tab', 'aria-selected': tab === 'trash' }, t('v17.batch.tab.trash'), h('span', { className: 'bnx-tab-count' }, String(counts.trash ?? 0)))),
        loading && !batches.length ? h('div', { className: 'bnx-card bnx-empty' }, t('loading')) : null,
        !loading && !error && !batches.length ? h('div', { className: 'bnx-card bnx-empty' },
          h('strong', null, t('v17.batch.emptyTitle')),
          tab === 'trash' ? t('v17.batch.trashEmpty') : t('v17.batch.emptyBody'),
          tab === 'records' ? h('div', { style: { marginTop: '9px' } }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: () => onChange({ tab: 'records', screen: 'new' }) }, t('v17.batch.newBatch'))) : null) : null,
        cards.length ? h('div', { className: 'bnx-batch-list' }, cards) : null,
        tab === 'trash' && batches.length ? h('div', { className: 'bnx-meta', style: { marginTop: '9px', lineHeight: 1.65 } }, t('v17.batch.trashNote')) : null,
        dialog?.type === 'delete' && dialogBatch ? h('div', { className: 'bnx-overlay', onClick: (e) => { if (e.target === e.currentTarget) setDialog(null) } },
          h('div', { className: 'bnx-modal', role: 'dialog', 'aria-modal': 'true' },
            h('div', { className: 'bnx-eyebrow', style: { marginBottom: '1px' } }, t('v17.batch.deleteRecord')),
            h('h3', { className: 'bnx-modal-title' }, t('v17.batch.deleteTitle')),
            h('p', { className: 'bnx-modal-body' }, t('v17.batch.deleteBody')),
            h('div', { className: 'bnx-keep-list' },
              h('div', { className: 'bnx-keep-item' }, h(BnxIcon, { name: 'check', size: 13 }), t('v17.batch.keepChildren').replace('{count}', String(dialogBatch.items?.length || 0))),
              h('div', { className: 'bnx-keep-item' }, h(BnxIcon, { name: 'check', size: 13 }), t('v17.batch.keepPdfs').replace('{count}', String(dialogBatch.counts?.completed || 0))),
              h('div', { className: 'bnx-keep-item' }, h(BnxIcon, { name: 'check', size: 13 }), t('v17.batch.keepOverview')),
              h('div', { className: 'bnx-keep-item' }, h(BnxIcon, { name: 'check', size: 13 }), t('v17.batch.keepStudy'))),
            h('p', { className: 'bnx-modal-body' }, t('v17.batch.deleteRecover')),
            h('div', { className: 'bnx-modal-actions' },
              h('button', { type: 'button', className: 'bnx-btn', onClick: () => setDialog(null) }, t('v17.batch.confirmCancel')),
              h('button', { type: 'button', className: 'bnx-btn danger', disabled: busy === dialogBatch.id + ':delete', onClick: () => void confirmDelete() }, t('v17.batch.confirmDelete'))))) : null)
    }

    function ReviewViewV17({ t, courseId, onBack }) {
      const [items, setItems] = useState([])
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const [message, setMessage] = useState(null)
      const [revealed, setRevealed] = useState(false)
      const [quizResult, setQuizResult] = useState(null)
      const [chosenIndex, setChosenIndex] = useState(null)
      const [done, setDone] = useState(0)
      const [total, setTotal] = useState(0)
      const load = useCallback(async () => {
        setLoading(true); setError(''); setDone(0)
        try {
          const params = new URLSearchParams(); params.set('limit', '100')
          if (courseId) params.set('courseId', courseId)
          const data = await api('/study/due?' + params.toString())
          setItems(data.items || []); setTotal(data.items?.length || 0); setRevealed(false); setQuizResult(null); setChosenIndex(null); setMessage(null)
        } catch (err) { setError(err?.message || String(err)) }
        finally { setLoading(false) }
      }, [courseId])
      useEffect(() => { void load() }, [load])
      const current = items[0] || null
      const notify = (text, isError = false) => setMessage({ text, error: isError })
      const next = () => { setItems((prev) => prev.slice(1)); setDone((n) => n + 1); setRevealed(false); setQuizResult(null); setChosenIndex(null); setMessage(null) }
      const review = async (rating) => {
        if (!current || busy) return
        setBusy(true); notify('')
        try { await api('/study/review', { method: 'POST', body: { itemId: current.id, rating } }); next() }
        catch (err) { notify(t('action.failed').replace('{error}', err?.message || err), true) }
        finally { setBusy(false) }
      }
      const answerQuiz = async (index) => {
        if (!current || busy || quizResult) return
        setBusy(true); setChosenIndex(index); notify('')
        try { const data = await api('/study/quiz/attempt', { method: 'POST', body: { quizId: current.contentId, answerIndex: index } }); setQuizResult(data) }
        catch (err) { notify(t('action.failed').replace('{error}', err?.message || err), true); setChosenIndex(null) }
        finally { setBusy(false) }
      }
      const progress = total > 0 ? Math.round((done / total) * 100) : 0
      const currentNumber = total > 0 ? Math.min(done + 1, total) : 0
      const top = h('div', { className: 'bnx-focus-top' },
        h('div', { className: 'bnx-focus-left' },
          h('button', { type: 'button', className: 'bnx-btn small ghost', onClick: onBack }, h(BnxIcon, { name: 'arrowLeft', size: 14 }), t('v17.review.exit')),
          h('span', { className: 'bnx-tag' }, current?.courseName ? `${current.courseName} · ${t('course.tab.review')}` : t('course.tab.review'))),
        h('div', { className: 'bnx-focus-progress' },
          total > 0 ? h('span', null, `${currentNumber} / ${total}`) : null,
          total > 0 ? h('div', { className: 'bnx-focus-bar' }, h('span', { style: { width: `${progress}%` } })) : null,
          h('span', { className: 'bnx-badge bnx-badge-gray' }, t('v17.review.badge'))))
      return h('div', { className: 'bnx-focus' },
        top,
        loading && !items.length ? h('div', { className: 'bnx-review-stage' }, h('div', { className: 'bnx-card bnx-review-empty' }, h('div', { className: 'bnx-empty' }, t('loading')))) : null,
        error ? h('div', { className: 'bnx-review-stage' }, h('div', { className: 'bnx-card bnx-review-empty' }, h('div', { className: 'bnx-error' }, h('span', null, t('loadFailed').replace('{error}', error)), h('button', { type: 'button', className: 'bnx-btn small', onClick: () => void load() }, t('v17.retry'))))) : null,
        !loading && !error ? h('div', { className: 'bnx-review-stage' },
          !current ? h('div', { className: 'bnx-card bnx-review-empty' }, h('div', { className: 'bnx-empty' }, h('strong', null, done > 0 ? t('v17.review.done') : t('v17.review.title')), done > 0 ? t('v17.review.doneBody').replace('{count}', String(done)) : t('review.empty'), h('div', { style: { marginTop: '10px' } }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: onBack }, t('v17.review.back'))))) : h(React.Fragment, null,
            h('div', { className: 'bnx-review-card' },
              h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } }, h('span', { className: 'bnx-badge ' + (current.kind === 'quiz' ? 'bnx-badge-blue' : 'bnx-badge-orange') }, current.kind === 'quiz' ? t('review.quiz') : t('review.card')), h('span', { className: 'bnx-meta' }, current.courseName || '')),
              current.kind === 'card'
                ? h(React.Fragment, null,
                  h('div', { className: 'bnx-review-question' }, current.front),
                  revealed ? h('div', { className: 'bnx-review-answer' }, current.back) : h('div', { style: { marginTop: '10px' } }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: () => setRevealed(true) }, t('review.show'))),
                  revealed ? h(EvidenceList, { item: current }) : null,
                  revealed ? h('div', { className: 'bnx-review-ratings' },
                    h('button', { type: 'button', className: 'bnx-rate', disabled: busy, onClick: () => void review('again') }, h('b', null, t('review.again')), t('v17.review.time.again'), h('small', null, t('v17.review.hint.again'))),
                    h('button', { type: 'button', className: 'bnx-rate', disabled: busy, onClick: () => void review('hard') }, h('b', null, t('review.hard')), t('v17.review.time.hard'), h('small', null, t('v17.review.hint.hard'))),
                    h('button', { type: 'button', className: 'bnx-rate good', disabled: busy, onClick: () => void review('good') }, h('b', null, t('review.good')), t('v17.review.time.good'), h('small', null, t('v17.review.hint.good'))),
                    h('button', { type: 'button', className: 'bnx-rate', disabled: busy, onClick: () => void review('easy') }, h('b', null, t('review.easy')), t('v17.review.time.easy'), h('small', null, t('v17.review.hint.easy')))) : null)
                : h(React.Fragment, null,
                  h('div', { className: 'bnx-review-question' }, current.question),
                  h('div', { style: { display: 'flex', flexDirection: 'column', gap: '5px' } }, (current.options || []).map((option, index) => {
                    let cls = 'bn-option'
                    if (quizResult) { if (index === quizResult.answerIndex) cls += ' correct'; if (chosenIndex === index && !quizResult.correct) cls += ' wrong' }
                    return h('button', { key: index, type: 'button', className: cls, disabled: busy || Boolean(quizResult), onClick: () => void answerQuiz(index) }, `${String.fromCharCode(65 + index)}. ${option}`)
                  })),
                  quizResult ? h(React.Fragment, null, h('div', { className: 'bnx-review-answer', style: { marginTop: '10px' } }, h('b', null, quizResult.correct ? t('review.correct') : t('review.wrong')), `　${t('review.answer')}: ${String.fromCharCode(65 + quizResult.answerIndex)}. ${current.options[quizResult.answerIndex]}`, quizResult.explanation ? h('div', { style: { marginTop: '5px' } }, `${t('review.explanation')}: ${quizResult.explanation}`) : null), h(EvidenceList, { item: current }), h('div', { style: { marginTop: '11px' } }, h('button', { type: 'button', className: 'bnx-btn primary', onClick: next }, t('review.next')))) : null),
              message?.text ? h('div', { className: 'bnx-msg' + (message.error ? ' error' : ''), style: { marginTop: '9px' } }, message.text) : null,
            ), h('div', { className: 'bnx-review-meta' }, t('v17.review.note')))) : null
      )
    }

    function bnxCenterInitialState() {
      const raw = bnxLoadStoredState() || {}
      const dflt = bnxDefaultNavMemory()
      const memory = { ...dflt }
      if (raw.navMemory && typeof raw.navMemory === 'object') {
        for (const key of ['home', 'courses', 'batch']) {
          const candidate = raw.navMemory[key] ? bnxValidRoute(raw.navMemory[key]) : null
          if (!candidate) continue
          if (key === 'home' && candidate.name === 'home') memory.home = candidate
          if (key === 'courses' && ['courses', 'course', 'asset'].includes(candidate.name)) memory.courses = candidate
          if (key === 'batch' && candidate.name === 'batch') memory.batch = candidate
        }
      }
      return { route: bnxValidRoute(raw.route), navMemory: memory, courseFilters: raw.courseFilters && typeof raw.courseFilters === 'object' ? raw.courseFilters : {} }
    }

    function CourseCenterPageV17({ t, pickDirectory }) {
      const [initial] = useState(() => bnxCenterInitialState())
      const [route, setRoute] = useState(initial.route)
      const [navMemory, setNavMemory] = useState(initial.navMemory)
      const [courseFilters, setCourseFilters] = useState(initial.courseFilters)
      const [overview, setOverview] = useState(null)
      const [overviewLoading, setOverviewLoading] = useState(true)
      const [overviewError, setOverviewError] = useState('')
      const [refreshKey, setRefreshKey] = useState(0)
      const [searchQ, setSearchQ] = useState('')
      const [searchOpen, setSearchOpen] = useState(false)
      const [searchState, setSearchState] = useState({ loading: false, results: [], total: 0, error: '' })

      const loadOverview = useCallback(async () => {
        setOverviewLoading(true); setOverviewError('')
        try {
          const data = await api('/library/overview')
          setOverview(data)
        } catch (err) { setOverviewError(err?.message || String(err)) }
        finally { setOverviewLoading(false) }
      }, [])
      useEffect(() => { void loadOverview() }, [loadOverview, refreshKey, route.name])
      useEffect(() => { bnxStoreState({ route, navMemory, courseFilters }) }, [route, navMemory, courseFilters])
      useEffect(() => {
        const q = searchQ.trim()
        if (!q) { setSearchState({ loading: false, results: [], total: 0, error: '' }); return }
        let alive = true
        const timer = setTimeout(async () => {
          setSearchState({ loading: true, results: [], total: 0, error: '' })
          try {
            const data = await api('/library/search?q=' + encodeURIComponent(q) + '&limit=30')
            if (alive) setSearchState({ loading: false, results: data.results || [], total: data.total || 0, error: '' })
          } catch (err) { if (alive) setSearchState({ loading: false, results: [], total: 0, error: err?.message || String(err) }) }
        }, 280)
        return () => { alive = false; clearTimeout(timer) }
      }, [searchQ])

      const go = (next, remember = true) => {
        const safe = bnxValidRoute(next)
        setRoute(safe); setSearchOpen(false)
        if (remember) {
          setNavMemory((prev) => {
            if (safe.name === 'home') return { ...prev, home: safe }
            if (safe.name === 'batch') return { ...prev, batch: safe }
            if (['courses', 'course', 'asset'].includes(safe.name)) return { ...prev, courses: safe }
            return prev
          })
        }
      }
      const openCourse = (courseId) => go({ name: 'course', courseId })
      const openCourses = () => go({ name: 'courses' })
      const openAsset = (assetId, generationId = null, highlight = '') => {
        const from = route.name === 'review' ? { name: 'home' } : route
        go({ name: 'asset', assetId, generationId, highlight, from })
        void api('/library/assets/' + encodeURIComponent(assetId) + '/open', { method: 'POST', body: { generationId: generationId || null } }).catch(() => {})
      }
      const openReview = (courseId = null) => {
        setSearchOpen(false)
        setRoute({ name: 'review', courseId: courseId || null, returnTo: route.name === 'review' ? route.returnTo : route })
      }
      const goNav = (key) => {
        if (key === 'review') { openReview(null); return }
        const current = bnxTabOfRoute(route)
        if (key === current) {
          if (key === 'home') go({ name: 'home' })
          else if (key === 'courses') go({ name: 'courses' })
          else if (key === 'batch') go({ name: 'batch', tab: 'records', screen: 'list' })
          return
        }
        if (key === 'home') go({ name: 'home' })
        else if (key === 'courses') go(navMemory.courses || { name: 'courses' })
        else if (key === 'batch') go(navMemory.batch || { name: 'batch', tab: 'records', screen: 'list' })
      }
      const currentCourseId = route.name === 'course' ? route.courseId : route.name === 'asset' ? (route.from?.courseId || null) : null
      const crumbCourse = currentCourseId ? (overview?.courses || []).find((course) => course.id === currentCourseId) : null
      const coursesCrumb = { label: t('v17.nav.courses'), onClick: openCourses }
      const batchCrumb = { label: t('batch.title'), onClick: () => go({ name: 'batch', tab: 'records', screen: 'list' }) }
      let crumbs = [{ label: t('v17.nav.home') }]
      if (route.name === 'courses') crumbs = [coursesCrumb]
      else if (route.name === 'course') crumbs = [coursesCrumb, { label: crumbCourse?.name || t('v17.course.crumb') }]
      else if (route.name === 'asset') crumbs = [coursesCrumb, ...(crumbCourse ? [{ label: crumbCourse.name, onClick: () => openCourse(crumbCourse.id) }] : []), { label: t('v17.asset.crumb') }]
      else if (route.name === 'batch') crumbs = route.screen === 'new' ? [batchCrumb, { label: t('v17.batch.new.title') }] : [{ label: t('batch.title') }]
      else if (route.name === 'home') crumbs = [{ label: t('v17.nav.home') }]

      if (route.name === 'review') {
        return h(ReviewViewV17, { t, courseId: route.courseId, onBack: () => go(route.returnTo || { name: 'home' }) })
      }
      const dueCount = Number(overview?.stats?.dueCount || overview?.dueCount || 0)
      let content = null
      if (route.name === 'home') content = h(HomeViewV17, { t, overview, loading: overviewLoading, error: overviewError, onOpenCourse: openCourse, onOpenCourses: openCourses, onOpenAsset: openAsset, onOpenBatch: () => go({ name: 'batch', tab: 'records', screen: 'list' }), onOpenReview: openReview, onRefresh: loadOverview })
      else if (route.name === 'courses') content = h(CoursesViewV17, { t, courses: overview?.courses || [], loading: overviewLoading, error: overviewError, onRetry: loadOverview, onOpenCourse: openCourse, onNewBatch: () => go({ name: 'batch', tab: 'records', screen: 'new' }) })
      else if (route.name === 'course') content = h(CourseViewV17, { t, courseId: route.courseId, filter: courseFilters[route.courseId] || 'all', onFilterChange: (next) => setCourseFilters((prev) => ({ ...prev, [route.courseId]: next })), onBack: openCourses, onOpenAsset: openAsset, onOpenReview: openReview, refreshKey })
      else if (route.name === 'asset') content = h(AssetViewV17, { t, assetId: route.assetId, initialGenerationId: route.generationId || null, highlight: route.highlight || '', onBack: () => go(route.from || { name: 'home' }), onOpenReview: openReview, refreshKey })
      else if (route.name === 'batch') content = h(BatchViewV17, { t, tab: route.tab || 'records', screen: route.screen || 'list', onChange: (patch) => go({ ...route, ...patch }), pickDirectory, refreshKey })
      return h(CourseShellV17, {
        t, active: bnxTabOfRoute(route), crumbs, dueCount, recent: overview?.recent || [], onNavigate: goNav, onRefresh: () => setRefreshKey((n) => n + 1), onOpenRecent: (asset) => openAsset(asset.id),
        searchQ, setSearchQ, searchOpen, setSearchOpen, searchState,
        onOpenSearchResult: (hit) => { setSearchOpen(false); openAsset(hit.assetId, hit.generationId || null, searchQ.trim()) },
      }, content)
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
        let uiWorkspace = null
        try {
          ctx.inject(['uiWorkspace'], (scoped) => { uiWorkspace = scoped.uiWorkspace })
        } catch (error) { console.warn('[dsh-notes] uiWorkspace service unavailable:', error?.message || error) }
        const pickDirectory = async () => {
          if (!uiWorkspace?.pickDirectory) return { ok: false, unsupported: true }
          try { return { ok: true, path: (await uiWorkspace.pickDirectory()) || null } }
          catch (error) { return { ok: false, error: error?.message || String(error) } }
        }
        const openCourseCenter = () => { try { layout?.selectPanel?.('dsh-notes-course') } catch (error) { console.warn('[dsh-notes] cannot open course center:', error?.message || error) } }
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section', id: 'notes', order: 35, label: () => t('nav'), inject: () => ({ t, openCourseCenter }),
        }, BiliSettingsPage))
        try {
          ctx.inject(['layout'], (pageCtx) => {
            pageCtx.slots.inject('main', () => pageCtx.slots.register({
              name: 'main', key: 'dsh-notes-course', locale: NS, inject: () => ({ t, pickDirectory }),
            }, CourseCenterPageV17))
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
