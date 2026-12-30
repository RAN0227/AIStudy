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
        asrAutoInstall: !!config.asrAutoInstall, autoKeyframes: !!config.autoKeyframes,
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
        asrAutoInstall: !!draft.asrAutoInstall, autoKeyframes: !!draft.autoKeyframes,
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
      const { t, close } = props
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

      useEffect(() => {
        if (!selectedId || !overview) return
        const ready = Boolean(overview.tasks.find((task) => task.id === selectedId)?.hasTranscript)
        if (ready && !transcriptReadyRef.current) void loadProof(selectedId)
        transcriptReadyRef.current = ready
      }, [overview, selectedId, loadProof])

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
        transcriptReadyRef.current = Boolean(overview?.tasks.find((task) => task.id === id)?.hasTranscript)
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
          h('div', { className: 'bn-row' }, h('button', { className: 'bn-btn', onClick: () => { void refresh(); void loadHealth() } }, t('refresh')), h('button', { className: 'bn-btn', onClick: close }, '×')),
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
              h('div', null, check('asrAutoInstall', t('config.asrAutoInstall')), check('autoKeyframes', t('config.autoKeyframes'))),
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

        h('section', { className: 'bn-card' },
          h('h3', null, t('tasks.title')),
          active.length ? h('div', { className: 'bn-sub', style: { marginBottom: '4px' } }, `${t('tasks.active')} · ${active.length}`) : null,
          active.length ? active.map((task) => h('div', { key: task.id, className: 'bn-task' },
            h('div', { className: 'bn-task-head' },
              h('span', { className: 'bn-task-id' }, task.id),
              h('span', { className: 'bn-badge ' + task.status }, statusLabel(t, task.status)),
              h('span', null, task.phase || ''),
              task.progress ? h('span', { className: 'bn-sub' }, `${task.progress.percent}%`) : null,
            ),
            h('div', { className: 'bn-result' }, task.detail || ''),
            task.progress ? h('div', { className: 'bn-progress' }, h('span', { style: { width: `${task.progress.percent}%` } })) : null,
            h('div', { className: 'bn-row' },
              h('button', { className: 'bn-btn small danger', disabled: busy === task.id + ':cancel', onClick: () => runTaskAction(task.id, 'cancel') }, t('tasks.cancel')),
              h('button', { className: 'bn-btn small', onClick: () => openProof(task.id) }, t('tasks.proofread')),
            ),
          )) : null,
          !tasks.length ? h('div', { className: 'bn-empty' }, overviewLoading ? t('loading') : t('tasks.empty')) : null,
          historyTasks.length ? h('div', { style: { marginTop: '8px' } }, historyTasks.map((task) => h('div', { key: task.id, className: 'bn-task' },
            h('div', { className: 'bn-task-head' },
              h('span', { className: 'bn-task-id' }, task.id),
              h('span', { className: 'bn-badge ' + task.status }, statusLabel(t, task.status)),
              task.generationVersion ? h('span', { className: 'bn-sub' }, `v${task.generationVersion}`) : null,
              task.title ? h('span', null, task.title) : h('span', { className: 'bn-sub' }, task.url || ''),
            ),
            h('div', { className: 'bn-result' },
              task.result?.pdfPath ? h('code', null, task.result.pdfPath) : task.detail || t('tasks.noPdf'),
            ),
            task.result?.summary ? h('div', { className: 'bn-result' }, task.result.summary) : null,
            h('div', { className: 'bn-row' },
              ['failed', 'cancelled', 'interrupted'].includes(task.status) ? h('button', { className: 'bn-btn small', disabled: busy === task.id + ':retry', onClick: () => runTaskAction(task.id, 'retry') }, t('tasks.retry')) : null,
              task.bvid || task.origin ? h('button', { className: 'bn-btn small', onClick: () => openProof(task.id) }, t('tasks.proofread')) : null,
              h('span', { className: 'bn-sub' }, fmtDateTime(task.completedAt || task.createdAt)),
            ),
          ))) : null,
        ),

        proofSection,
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
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section', id: 'notes', order: 35, label: () => t('nav'), inject: () => ({ t }),
        }, BiliSettingsPage))
      },
    }
  },
})
