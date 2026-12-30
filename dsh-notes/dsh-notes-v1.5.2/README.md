# dsh-notes · 学习笔记（v1.5.2）

把 B 站和其它可公开访问的视频整理成一份可打印、可归档、带时间戳证据的 PDF 学习笔记。v1.5.2 兼容 DSH 0.4.0-rc.1，并移除旧 `/bili-note` 入口。v1.5.1 新增 `/note` 的可选文件名字，支持指定存储目录和文件名；插件更名为 `dsh-notes`，设置面板改叫“学习笔记”，并新增 B 站之外的通用视频来源。

- 原生快捷指令 `/note <视频链接> [存储地址] [文件名字]`
- 后台任务、阶段进度、取消、重试与重启中断记录
- 学习笔记设置页与运行体检（Python / ASR / yt-dlp / 模型 / 浏览器 / 工作区）
- 转写校对、修订稿保存、用修订稿重新生成
- 生成记录、版本、PDF 哈希，旧文件永不覆盖

## 怎么用

在 DSH 对话里直接输入原生命令：

```text
/note https://www.bilibili.com/video/BV1xxxxxxxxx
/note https://www.bilibili.com/video/BV1xxxxxxxxx "学习资料 / 期末 高数"
/note https://www.bilibili.com/video/BV1xxxxxxxxx "学习资料 / 期末 高数" "第3讲 极限"
/note https://commons.wikimedia.org/wiki/File:Basics_of_photography_%E2%80%93_how_you_learn_to_shoot_better_photos.webm "学习资料 / 摄影" "构图基础"
```

- 第一个参数是一个受支持的视频链接。存储地址是保存文件夹，可以为空以继续自动课程分类。文件名字只有在填写了存储地址后才可以填写；不填时继续按 `<标题>_知识点总结_<日期>.pdf` 自动命名。
- 自己填的文件名字必须是纯文件名，不能包含 `/`、`\`、盘符或 `..`；`< > : " | ? *`、Windows 保留名、以点或空格结尾的名称会被拒绝。会自动补齐 `.pdf`，已经以 `.pdf` 结尾则不重复添加；不擅自加日期。同名文件用 `_2`、`_3`… 避让，旧 PDF 永远不覆盖。
- 路径或文件名带空格等空白时，用成对的英文单引号或双引号包住**整个参数**。带空格的存储地址示例：`/note <链接> "学习资料 / 期末 高数"`。
- 相对存储地址按当前会话工作区解析；绝对路径也必须位于当前允许的输出根内。若设置了 `outputDir`，以该输出根为准。`..` 越界、软链接逃逸、非法 Windows 名称、根目录本身和第二参数写成 `.pdf` 文件名都会被拒绝，错误发生在创建任务或目录之前。
- 填写存储地址后，PDF 直接保存到该文件夹，**不会再**额外套一层课程目录。只写一个目录名且命中现有课程工作夹或明确别名（如 `高数` → `高等数学`）时复用现有文件夹；嵌套路径按字面使用。
- 去重范围现在包括视频、会话、存储地址、课程类型和文件名字：同一视频提交到不同目录或不同文件名可以创建新任务；完全相同的活动任务才会返回已有任务号。
- 通用来源在创建任务前会先用 yt-dlp 做一次视频信息预检；无法解析时直接报错、不创建任务。任务进入后台后仍可能因网络波动或站点风控再次失败，这时会保留失败记录，可用 `/study-note retry <任务号>` 重试。
- `/note` 使用失败时不会被覆盖：回退入口是 `/study-note`。旧 `/bili-note` 已移除，已有任务、配置和 PDF 不受影响；可用 `/study-note help` 查看管理命令。

继续支持旧用法：直接发视频链接，模型会调用 `study_notes` 工具（原 `bili_study_notes` 已更名）；工具使用同一套后台任务引擎并等待结果，返回课程类型、工作夹路径、当前视频的 PDF 路径、处理状态、简要摘要、待确认问题六项信息。

### 管理命令

以下用通用回退入口 `/study-note` 展示。

```text
/study-note help
/study-note status [任务号]
/study-note cancel <任务号>
/study-note retry <任务号>
/study-note history [视频链接]
/study-note health
/study-note config
/study-note set <配置项> <值>
/study-note proofread <任务号>
/study-note edit <任务号> <段号> <新文本>
/study-note regenerate <任务号> [修订号]
```

### 视频来源

- **B 站原生来源**：保留 v1.5 的 bilibili.com/video、b23.tv 短链、`?p=N` 分P、字幕、可选 Cookie、按需关键帧和 B站时间戳链接。一次只整理一个分 P，不读取其它分P。
- **通用公开视频来源**：通过 `yt-dlp` 读取视频信息、可选字幕和音轨。支持 yt-dlp 能处理的公开网页视频，包括本次实测的 Wikimedia Commons（维基共享资源）；其它站点是否可解析取决于 yt-dlp 和当前网络。YouTube 等站点可能在特定网络不可达。
- 通用来源没有可用字幕时，下载音轨后走本地 Whisper。通用来源暂不抓取关键帧画面，会在笔记「疑问与待确认」中明确说明；不会假装核对过画面。只有 B 站与 YouTube 来源会把正文里的时间戳生成可点击的原视频链接，其它来源保持纯文本。
- 通用来源需要 `yt-dlp`。首次使用时通过已有的 `asrAutoInstall` 开关自动安装到插件运行库目录；设置页体检会显示是否可用。也可以手动安装到 `<dataDir>/runtime/site` 或把它加入 `scripts/requirements.lock.txt` 所安装的运行库。字体和 PDF 仍由 Edge 或 Chrome 打印。
- 只处理 http(s) 的单个公开视频，不展开播放列表，不绕过登录、付费墙、DRM 或地区限制；不接受 localhost 或私有网络地址。外部平台可能需要授权 Cookie 或改变风控策略，失败时要在任务日志里给出真实失败环节。

### 设置页与体检

在 DSH 设置（以及插件管理页）可以看到 **“学习笔记”** 页面，里面包括：

- **运行体检**：Python 运行时、ASR 依赖、Whisper 模型、yt-dlp（通用视频来源）、Edge/Chrome、当前模型是否支持图像输入、输出根可写/磁盘空间、B站可选 Cookie 是否设置。每项会说明原因和下一步；体检不创建笔记文件，也不显示 Cookie 值。缺少 yt-dlp 时通用来源项显示警告，B 站来源仍可用。
- **常用配置**：`outputDir`、`timeZone`、`asrModel`、`asrLanguage`、`asrComputeType`、`asrAutoInstall`、`autoKeyframes`、`maxKeyframes`、`maxKeyframeDurationSec`、`frameMaxHeight`、`provider` / `model`；高级区还可设置 `maxChunkChars`、`maxNotesTokens`、`pythonPath`。`dataDir` 仅只读展示。
- `asrAutoInstall` 现在同时控制 ASR 运行库和通用来源 `yt-dlp` 的首次自动准备。关闭后，缺少对应依赖时会在任务中提示手动安装方式。
- 设置页的修改会保存到插件数据目录的 `state/settings.json`，不修改 profile 的 `cordis.patch.yml`。profile 中原本提供的同名配置仍作为基础值；设置页里的覆盖项重启后仍生效。正在运行和已排队的任务使用**提交时的配置快照**，所以修改只影响之后提交的任务。
- 数据目录默认仍是 `~/.dsh/bili-notes`（沿用旧路径，避免升级后丢失任务、修订、缓存和 Whisper 模型）；可用 profile 的 `dataDir` 或 `DSH_NOTES_DATA` 指定其它绝对路径。`dataDir` 仍只能通过 profile 配置修改。

### 后台任务、进度与取消

任务状态：`queued → running → completed`，以及 `failed`、`running → cancelling → cancelled`、`interrupted`。只有最终 PDF 实际存在、大小与 `%PDF-` 头校验通过，任务才会记为 `completed`。

- 全局同时最多执行 1 个任务，避免 Whisper 抢 CPU/内存；队列位置和阶段状态可在任务列表和 DSH 后台任务面板查看。
- 阶段：读取视频信息 → 取得文稿（来源字幕 / ASR） → 整理准备（分类或指定位置） → 核对关键帧 → 生成学习笔记 → 渲染 PDF → 校验完成。只有 Whisper 转写等可测环节显示真实百分比，其余阶段不伪造百分比。
- 取消会向网络请求、Whisper 子进程、模型调用和渲染传递 AbortSignal，清理该任务的临时 PDF 与目标占位文件，保留已经完成的元数据、音轨、转写、分段分析和草稿缓存。
- 重试会复用这些检查点；B站按视频 + 分P 缓存，通用来源按提取器 + 视频 id 缓存并在键前带 `ytdlp` 来源前缀。任务异常中断时，重启后会把未完成记录标为 `interrupted`，不会出现假成功。
- DSH 提供后台 jobs 能力时会同步显示任务阶段、日志、真实的转写进度以及停止按钮；没有 jobs 权限时任务仍可执行，可用 `/study-note status` 查看。

### 转写校对与证据跳转

- 来源字幕或 ASR 的**原始文稿不可变**，保存在缓存 `transcript-v1.json`；用户修改另存为 `revisions/revision-N.json`，带修订号、时间、原文哈希和逐段差异。
- 在设置页的任务列表选择任务并打开“校对 / 重生成”，可按段查看时间戳、原文和修订状态，支持行内编辑、查找/替换、撤销未保存修改、恢复原文、保存修订；也可以用 `/study-note proofread`、`/study-note edit`。
- “用修订稿重新生成”会创建新任务、新版本和新的 PDF 文件名（自动 `_2`、`_3`…），旧 PDF 和原始文稿保持不变；生成记录记下修订号。自定义文件名会在重新生成时继续沿用，并在同名时自动避让。
- 笔记与 PDF 中正文里的 `HH:MM:SS` 时间戳会变成可点击链接：B站在原链接上添加 `t` 查询参数（保留分P），YouTube 使用 `?t=…s`；代码块和公式里的数字不会被误改成链接。其它来源保持纯文本。

### 生成记录与版本

每个任务（包括失败、取消、中断的尝试）都会持久化到插件数据目录的 `state/tasks.json`，而不是课程文件夹。记录包含：

- 任务号、会话、来源、视频 id/BV 与分P、创建/开始/完成时间、耗时
- 指定的存储地址和文件名字，最终 PDF 路径、版本号、PDF 大小与 SHA-256
- ASR 模型、笔记模型、配置快照、文稿来源与修订号
- 状态、当前阶段、失败原因、阶段时间线和最近日志

每次成功生成都会新增版本；课程文件夹里只新增最终 PDF。历史记录可查看某视频的生成时间线、重试失败/取消/中断任务，或用最新修订稿/新配置重新生成。旧 v1.0/v1.5.0 产物不迁移、不改名。

## 保存位置

默认：`<当前会话工作区>/<课程类型>/<清洗后的视频标题>_知识点总结_YYYY-MM-DD.pdf`。
指定文件夹时：`<该文件夹>/<同样文件名>`，同一文件名存在时用 `_2`、`_3`…，永不覆盖。
指定文件名字时：`<该文件夹>/<文件名字>.pdf`，同名同样避让。

只有包含 `*_知识点总结_YYYY-MM-DD*.pdf` 的直接子目录才被视为已有课程工作夹。数据目录保存运行库、Whisper 模型、缓存文稿、修订稿、任务记录与草稿，不会在课程工作夹里堆放 JSON 状态文件。

## 配置（profile 与设置页）

`apply` 仍接受下列兼容配置；profile 中原本写好的 `cordis.patch.yml` 配置继续有效，并且会与设置页的 `state/settings.json` 覆盖层合并：

| 配置 | 默认 | 说明 |
| --- | --- | --- |
| `outputDir` | `null` | 输出根；`null` 使用当前会话工作区。设置页可修改 |
| `dataDir` | `~/.dsh/bili-notes` | 运行库、模型、缓存、任务记录；沿用旧路径。设置页只读 |
| `provider` / `model` | `null` | 整理模型；同时留空跟随 DSH 默认模型 |
| `asrModel` | `small` | Whisper 模型名或本地 faster-whisper 目录 |
| `asrAutoInstall` | `true` | 首次使用自动准备 ASR 和通用来源运行库（含 yt-dlp） |
| `asrDevice` / `asrComputeType` | `cpu` / `int8` | faster-whisper 运行设置 |
| `asrLanguage` | `auto` | 转写语言 |
| `autoKeyframes` | `true` | B 站来源是否按需核对关键帧；通用来源暂不启用 |
| `maxKeyframes` | `4` | 每次最多抽查的关键帧 |
| `frameMaxHeight` | `720` | 关键帧最大高度 |
| `maxKeyframeDurationSec` | `3600` | 超过该时长（秒）不自动下载画面 |
| `maxChunkChars` | `12000` | 长文稿分段整理字符数 |
| `maxNotesTokens` | `16384` | 最终笔记最大输出 token |
| `timeZone` | `Asia/Shanghai` | 日期与文件名所用时区 |
| `pythonPath` | `null` | 指定 Python 可执行文件 |

命令行快速修改示例：`/study-note set asrModel base`；`/study-note set outputDir "学习资料"`；`/study-note set provider null`（`provider` 和 `model` 必须同时填写或同时留空）。

## 失败、权限与隐私

- 链接无效、路径越界、分类不确定时，不创建笔记文件。字幕/转写失败明确说明失败环节，请你提供文稿或检查网络/运行时。
- B 站 Cookie 只来自环境变量 `DSH_BILI_COOKIE`，不落盘、不回显，不发给第三方；路径和本地路径信息不发给课程分类模型。通用来源目前不传入 Cookie，只处理公开可访问内容，需要登录或授权的链接会给出错误。
- 受权限限制的内容不会绕过：只访问公开接口或当前授权范围。
- 首次无字幕转写会在数据目录安装 `faster-whisper` 等运行库并下载模型；首次通用来源会安装 `yt-dlp`。Edge/Chrome 用于 HTML→PDF。PDF 失败时保留 Markdown 草稿并返回路径，不会把失败记为完成。
- 关键帧视觉核对仍只抽查少量帧，不逐帧核验；通用来源不做画面核验，会在「疑问与待确认」明确说明。

## 开发自检

```powershell
node --test --test-isolation=none dsh-notes/tests/core.test.js dsh-notes/tests/v15.test.js dsh-notes/tests/v151.test.js
```

30 项 Node 单元测试覆盖原有功能、v1.5 的 `/note` 与后台任务/校对/版本/设置，以及 v1.5.1 的三参数语法、文件名验证、不覆盖与去重、provider 识别、VTT/json3 字幕解析、YouTube 时间戳链接。测试也确认 `bili-note` 不再注册，回退入口只有 `/study-note`。真实后台任务、设置页/校对台 UI、实际 ASR 与浏览器渲染仍需在当前 DSH 实例中走查；30 条真实视频回归集需要真实素材，不在单元测试中伪造。

版本：`1.5.2`。许可：MIT。兼容 DSH `^0.4.0-rc.1`；Node.js ≥ 20。
