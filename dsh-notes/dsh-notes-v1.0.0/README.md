# dsh-bili-notes · B站学习视频笔记

给 DSH 发一个哔哩哔哩视频链接，自动把它整理成一份可打印、可归档的 PDF 学习笔记。

## 怎么用

安装并启用后，在任意 DSH 对话里直接发视频链接即可，例如：

```text
https://www.bilibili.com/video/BV1xxxxxxxxx
```

模型会调用 `bili_study_notes` 完成整条流程，最终只汇报六项：课程类型、工作夹路径、当前视频的 PDF 路径、处理状态、简要摘要、待确认问题（如有）。

支持的输入：`www.bilibili.com/video/BV…`、`m.bilibili.com/video/BV…`、带 `?p=N` 的分P链接、`av…` 链接和 `b23.tv/…` 短链接。一次只处理一个链接。多P视频默认整理第 1 P，需要其它分P时请提供带 `?p=N` 的链接。

## 它会做什么

1. **校验链接与读取信息**：通过 B站公开接口读取标题、UP 主、简介、分P、章节；不会凭标题伪造视频内容。
2. **优先用字幕**：读取 B站接口实际返回的官方/CC 字幕，并检查长度、覆盖范围和密度。没有字幕或字幕明显不足时，才转入本地转写。
3. **本地 Whisper 转写**：下载当前分P音轨，用 `faster-whisper` 在本机转写并保留时间戳。首次使用会安装 Python 依赖并下载 `Systran/faster-whisper-small` 模型（默认约 460 MB，镜像 `hf-mirror.com`）。音轨只存放在本机数据目录。
4. **按需核对关键帧**：当字幕/转写里出现公式、推导、代码、图表、PPT 或板书线索，且当前对话模型声明支持图像输入时，自动抽取少量关键帧让模型核对，并把画面能确认的信息加入笔记。只抽查，不会逐帧看完。
5. **分类与复用工作夹**：模型根据元数据与文稿判断课程类型。已有同名工作夹或明确同义名称（如“高数”→“高等数学”）会复用；不能可靠判断时先返回候选让用户选择，**不会擅自新建文件夹或生成 PDF**。
6. **生成 Markdown 并打印 PDF**：笔记结构为：核心结论 → 知识框架 → 详细知识点（时间戳、定义、原理/作用、关键条件、例子、易错点）→ 重点总结 → 疑问与待确认。视频没有讲清、转写可能听错、画面未核验的地方会明确写入第五部分；补充背景解释必须以“补充解释（非视频内容）”引用块区分。
7. **安全归档**：保存为 `<工作区>/<课程类型>/<清洗后的视频标题>_知识点总结_YYYY-MM-DD.pdf`。同名已存在时自动加 `_2`、`_3`……不覆盖旧文件。写入后检查 PDF 是否真实存在且为有效 PDF。

PDF 渲染使用 Windows 自带的 Microsoft Edge 无头打印（也兼容 Chrome），公式由随插件打包的 KaTeX 排版。PDF 生成失败时，Markdown 草稿保留在数据目录的缓存中并回报其路径；不会编一个成功结果。

## 保存位置

- 默认课程工作区：**当前 DSH 会话的工作区**。可以用配置 `outputDir` 改为固定目录（支持绝对路径或相对于会话工作区的路径）。
- 插件数据目录：默认 `C:\Users\<用户名>\.dsh\bili-notes`，保存运行库、Whisper 模型、缓存文稿、页面草稿和浏览器临时文件，不会写进课程工作夹。

示例：

```text
<当前工作区>/
  高等数学/
    函数与极限_知识点总结_2026-12-27.pdf
    函数与极限_知识点总结_2026-12-27_2.pdf
```

只有包含 `*_知识点总结_YYYY-MM-DD*.pdf` 的直接子目录才被视为已有课程工作夹，所以工作区里的普通代码目录不会污染课程分类。

## 失败时会怎样

- **链接无效**：让你确认正确的 B站视频链接；不猜测。
- **字幕与转写都失败**：不生成总结或 PDF，明确说明失败环节（例如官方字幕不可用、转写运行库安装失败等），并请你提供字幕/逐字稿或检查网络后重试。
- **PDF 打印失败**：保留 Markdown 草稿路径并说明原因。
- **模型输出被截断或结构校验失败**：保留可得到的不完整 Markdown 草稿与已确定的课程路径，并说明失败原因；不会生成残缺 PDF。
- **受权限限制**：只尝试公开可访问的接口和当前授权范围；不绕过付费、登录或权限限制。需要读取自己有权访问的字幕时，可由环境变量 `DSH_BILI_COOKIE` 提供 Cookie；它只随当前进程使用，不写入插件配置或笔记。

## 配置（可选）

当前 1.0.0 是纯 Host 插件，**没有单独的设置页**；全部配置可省略，省略时使用默认值。要覆盖默认配置，请编辑当前 DSH profile 的 `cordis.patch.yml`，把需要的字段合并进同名条目（不要直接改本 README），保存后通过插件管理器重新启用/重载该插件：

```yaml
- id: dsh-bili-notes
  name: dsh-bili-notes
  config:
    asrModel: base
    maxNotesTokens: 16384
    autoKeyframes: true
```

可用键如下：

| 配置 | 默认 | 说明 |
| --- | --- | --- |
| `outputDir` | `null` | 课程工作区根目录；`null` 使用当前会话工作区 |
| `dataDir` | `~/.dsh/bili-notes` | 缓存、运行库、模型目录（必须绝对路径） |
| `provider` / `model` | `null` | 用于分类、整理和关键帧核对的模型；同时留空时跟随 DSH 默认模型 |
| `asrModel` | `small` | Whisper 模型：`tiny`/`base`/`small`/`medium`/`large-v3` 等，或本地 faster-whisper 目录绝对路径 |
| `asrAutoInstall` | `true` | 缺少转写运行库时是否自动安装 |
| `asrDevice` / `asrComputeType` | `cpu` / `int8` | faster-whisper 计算设置 |
| `asrLanguage` | `auto` | 转写语言；可改为 `zh`、`en` 等 |
| `autoKeyframes` | `true` | 是否按需自动核验关键帧 |
| `maxKeyframes` | `4` | 每次最多抽查的关键帧数量 |
| `frameMaxHeight` | `720` | 关键帧画面的最大高度 |
| `maxKeyframeDurationSec` | `3600` | 超过该时长（秒）的分P不自动下载画面 |
| `maxChunkChars` | `12000` | 超长文稿分段整理的每段大致字符数 |
| `maxNotesTokens` | `16384` | 最终笔记的最大输出 token；被截断会报错并保留不完整草稿路径，不生成残缺 PDF |
| `timeZone` | `Asia/Shanghai` | 整理日期和文件名所用时区 |
| `pythonPath` | `null` | 指定 Python 可执行文件；默认寻找 DSH 捆绑 Python 和 PATH |

## 依赖与数据

- DSH `^0.3.0-rc.5`；Node.js ≥ 20。
- Python 3.10–3.12（DSH 捆绑的 Python 3.12 已验证）。
- Microsoft Edge 或 Google Chrome（用于 HTML→PDF）。
- 首次无字幕转写时自动安装到 `dataDir/runtime/site`：`faster-whisper`、`ctranslate2`、`tokenizers`、`onnxruntime`、`av`、`huggingface-hub` 等固定版本（见 `scripts/requirements.lock.txt`）。不需要系统级安装。
- 模型文件从 `hf-mirror.com` 优先下载，失败时尝试 `huggingface.co`。
- 随包附带 `marked`（MIT）和 `KaTeX`（MIT）的本地资源及许可证，PDF 渲染不依赖联网字体。
- B站视频内容和字幕仅来自 B站接口；本插件不会把视频资料发送到除 DSH 已配置的对话模型之外的第三方服务。模型调用的数据边界由你当前选择的 DSH 模型决定。

## 开发自检

```powershell
node --test --test-isolation=none dsh-bili-notes/tests/core.test.js
```

测试覆盖：链接校验、时间戳、文件名清洗、课程别名复用、字幕质量判断、未覆盖不存在的 PDF、Markdown/公式渲染等纯逻辑。安装到 DSH 后，请再用一个真实学习视频做端到端验证；实际字幕/转写和模型输出会随视频不同。
