# dsh-bili-notes · B站学习视频笔记（v1.5）

把哔哩哔哩学习视频整理成一份可打印、可归档、带时间戳证据的 PDF 学习笔记。v1.5 在原有“发链接”用法之上加入：

- 原生快捷指令 `/note <视频链接> [保存文件夹]`
- 后台任务、阶段进度、取消、重试与重启中断记录
- 设置页与运行体检（Python / ASR / 模型 / 浏览器 / 工作区）
- 转写校对、修订稿保存、用修订稿重新生成
- 生成记录、版本、PDF 哈希，旧文件永不覆盖

## 怎么用

在 DSH 对话里直接输入原生命令，不再需要通过模型解释意图：

```text
/note https://www.bilibili.com/video/BV1xxxxxxxxx
/note https://www.bilibili.com/video/BV1xxxxxxxxx 高等数学
/note https://www.bilibili.com/video/BV1xxxxxxxxx "学习资料 / 期末 高数"
```

- 第一个参数必须是一个 B站视频链接；第二个参数可选，是这次 PDF 的保存文件夹。
- 不填文件夹：沿用自动课程分类；分类不确定时只返回候选，不创建任何文件，已完成转写仍留在缓存中。
- 填写文件夹：PDF 直接保存到该文件夹，**不会**再额外套一层课程目录。
- 支持嵌套路径、路径中的空格，可用成对的外层引号包住路径。
- 只写一个目录名且命中现有课程工作夹或明确别名（如 `高数` → `高等数学`）时复用现有文件夹；嵌套路径按字面使用。
- 保存位置必须位于当前允许的输出根内：默认是当前会话工作区；若设置 `outputDir`，以解析后的输出根为准。`..` 越界、工作区外绝对路径、符号链接逃逸、已有文件、`.pdf` 文件名、非法 Windows 名称和根目录本身都会被拒绝；出错时零文件副作用。
- 同一视频、同一分 P、同一会话已有运行任务时返回已有任务号，不重复排队。

继续支持旧用法：直接发视频链接，模型会调用 `bili_study_notes` 工具；工具现在使用同一套后台任务引擎并等待结果，返回课程类型、工作夹路径、当前视频的 PDF 路径、处理状态、简要摘要、待确认问题六项信息。

如果 `/note` 已被其他插件占用，启动时不会覆盖别人：改用 `/bili-note` 作为同等入口（`/bili-note <视频链接> [保存文件夹]`）。

### 管理命令

```text
/bili-note help
/bili-note status [任务号]
/bili-note cancel <任务号>
/bili-note retry <任务号>
/bili-note history [视频链接]
/bili-note health
/bili-note config
/bili-note set <配置项> <值>
/bili-note proofread <任务号>
/bili-note edit <任务号> <段号> <新文本>
/bili-note regenerate <任务号> [修订号]
```

### 设置页与体检

在 DSH 设置（以及插件管理页）可以看到“B站学习笔记”页面，里面包括：

- **运行体检**：Python 运行时、ASR 依赖、Whisper 模型、Edge/Chrome、当前模型是否支持图像输入、输出根可写/磁盘空间、可选 Cookie 是否设置。每项会说明原因和下一步；体检不创建笔记文件，也不显示 Cookie 值。
- **常用配置**：`outputDir`、`timeZone`、`asrModel`、`asrLanguage`、`asrComputeType`、`asrAutoInstall`、`autoKeyframes`、`maxKeyframes`、`maxKeyframeDurationSec`、`frameMaxHeight`、`provider` / `model`；高级区还可设置 `maxChunkChars`、`maxNotesTokens`、`pythonPath`。`dataDir` 仅只读展示。
- 设置页的修改会保存到插件数据目录的 `state/settings.json`，不修改 profile 的 `cordis.patch.yml`。profile 中原本提供的同名配置仍作为基础值；设置页里的覆盖项重启后仍生效。正在运行和已排队的任务使用**提交时的配置快照**，所以修改只影响之后提交的任务。
- `dataDir` 仍只能通过 profile 配置修改（默认 `~/.dsh/bili-notes`）。

### 后台任务、进度与取消

任务状态：`queued → running → completed`，以及 `failed`、`running → cancelling → cancelled`、`interrupted`。只有最终 PDF 实际存在、大小与 `%PDF-` 头校验通过，任务才会记为 `completed`。

- 全局同时最多执行 1 个任务，避免 Whisper 抢 CPU/内存；队列位置和阶段状态可在任务列表和 DSH 后台任务面板查看。
- 阶段：读取视频信息 → 取得文稿（官方字幕 / ASR） → 整理准备（分类或指定位置） → 核对关键帧 → 生成学习笔记 → 渲染 PDF → 校验完成。只有 Whisper 转写等可测环节显示真实百分比，其余阶段不伪造百分比。
- 取消会向网络请求、Whisper 子进程、模型调用和渲染传递 AbortSignal，清理该任务的临时 PDF 与目标占位文件，保留已经完成的元数据、音轨、转写、分段分析和草稿缓存。
- 重试会复用这些检查点；音频、字幕/转写和元数据按视频 + 分 P 缓存。任务异常中断时，重启后会把 unfinished 记录标为 `interrupted`，不会出现假成功。
- DSH 提供后台 jobs 能力时会同步显示任务阶段、日志、真实的转写进度以及停止按钮；没有 jobs 权限时任务仍可执行，可用 `/bili-note status` 查看。

### 转写校对与证据跳转

- 官方字幕或 ASR 的**原始文稿不可变**，保存在缓存 `transcript-v1.json`；用户修改另存为 `revisions/revision-N.json`，带修订号、时间、原文哈希和逐段差异。
- 在设置页的任务列表选择任务并打开“校对 / 重生成”，可按段查看时间戳、原文和修订状态，支持行内编辑、查找/替换、撤销未保存修改、恢复原文、保存修订；也可以用 `/bili-note proofread`、`/bili-note edit`。
- “用修订稿重新生成”会创建新任务、新版本和新的 PDF 文件名（自动 `_2`、`_3`…），旧 PDF 和原始文稿保持不变；生成记录记下修订号。
- 笔记与 PDF 中正文里的 `HH:MM:SS` 时间戳会变成可点击链接，指向原视频对应的分 P 和大致秒数；代码块和公式里的数字不会被误改成链接。画面可确认的信息与仅来自文稿的说法仍按原有规则区分，不能确认的内容仍进入「疑问与待确认」。

### 生成记录与版本

每个任务（包括失败、取消、中断的尝试）都会持久化到插件数据目录的 `state/tasks.json`，而不是课程文件夹。记录包含：

- 任务号、会话、视频 BV 与分 P、创建/开始/完成时间、耗时
- ASR 模型、笔记模型、配置快照、文稿来源与修订号
- PDF / Markdown / HTML 草稿路径、版本号（按视频 + 分 P 计）、PDF 大小与 SHA-256
- 状态、当前阶段、失败原因、阶段时间线和最近日志

每次成功生成都会新增版本；课程文件夹里仍然只新增最终 PDF。历史记录可查看某视频的生成时间线、重试失败/取消/中断任务，或用最新修订稿/新配置重新生成。旧 v1.0 产物不迁移、不改名。

## 保存位置

默认：`<当前会话工作区>/<课程类型>/<清洗后的视频标题>_知识点总结_YYYY-MM-DD.pdf`。
指定文件夹时：`<该文件夹>/<同样文件名>`，同一文件名存在时用 `_2`、`_3`…，永不覆盖。

只有包含 `*_知识点总结_YYYY-MM-DD*.pdf` 的直接子目录才被视为已有课程工作夹。数据目录保存运行库、Whisper 模型、缓存文稿、修订稿、任务记录与草稿，不会在课程工作夹里堆放 JSON 状态文件。

## 配置（profile 与设置页）

`apply` 仍接受下列兼容配置；profile 中原本写好的 `cordis.patch.yml` 配置继续有效，并且会与设置页的 `state/settings.json` 覆盖层合并：

| 配置 | 默认 | 说明 |
| --- | --- | --- |
| `outputDir` | `null` | 输出根；`null` 使用当前会话工作区。设置页可修改 |
| `dataDir` | `~/.dsh/bili-notes` | 运行库、模型、缓存、任务记录；必须在 profile 中配置绝对路径，设置页只读 |
| `provider` / `model` | `null` | 整理模型；同时留空跟随 DSH 默认模型 |
| `asrModel` | `small` | Whisper 模型名或本地 faster-whisper 目录 |
| `asrAutoInstall` | `true` | 首次使用自动准备 ASR 运行库 |
| `asrDevice` / `asrComputeType` | `cpu` / `int8` | faster-whisper 运行设置 |
| `asrLanguage` | `auto` | 转写语言 |
| `autoKeyframes` | `true` | 是否按需核对关键帧 |
| `maxKeyframes` | `4` | 每次最多抽查的关键帧 |
| `frameMaxHeight` | `720` | 关键帧最大高度 |
| `maxKeyframeDurationSec` | `3600` | 超过该时长（秒）不自动下载画面 |
| `maxChunkChars` | `12000` | 长文稿分段整理字符数 |
| `maxNotesTokens` | `16384` | 最终笔记最大输出 token |
| `timeZone` | `Asia/Shanghai` | 日期与文件名所用时区 |
| `pythonPath` | `null` | 指定 Python 可执行文件 |

命令行快速修改示例：`/bili-note set asrModel base`；`/bili-note set outputDir "学习资料"`；`/bili-note set provider null`（`provider` 和 `model` 必须同时填写或同时留空）。

## 失败、权限与隐私

- 链接无效、路径越界、分类不确定时，不创建任务或任何文件。字幕/转写失败明确说明失败环节，请你提供文稿或检查网络/运行时。
- Cookie 只来自环境变量 `DSH_BILI_COOKIE`，不落盘、不回显，不发给第三方；路径和本地路径信息不发给课程分类模型。
- 受权限限制的内容不会绕过：只访问公开接口或当前授权范围。
- 首次无字幕转写会在数据目录安装 `faster-whisper` 等运行库并下载模型；Edge/Chrome 用于 HTML→PDF。PDF 失败时保留 Markdown 草稿并返回路径，不会把失败记为完成。
- `capture`/关键帧视觉核对仍然只抽查少量帧，不逐帧核验；没有可核验画面时会在「疑问与待确认」明确说明。

## 开发自检

```powershell
node --test --test-isolation=none dsh-bili-notes/tests/core.test.js dsh-bili-notes/tests/v15.test.js
```

当前 22 项 Node 单元测试覆盖原有功能（链接、字幕、ASR、课程别名、PDF 渲染、KaTeX、模型解析）以及 v1.5 的 `/note` 语法、路径边界、任务恢复与取消、修订稿、时间戳链接、设置覆盖、设置 API 与命令冲突回退。真实后台任务、设置页/校对台 UI、实际 ASR 与浏览器渲染仍需在当前 DSH 实例中按 C01–C12 走查；30 条真实视频回归集需要真实素材，不在单元测试中伪造。

版本：`1.5.0`。许可：MIT。兼容 DSH `^0.3.0-rc.5`；Node.js ≥ 20。
