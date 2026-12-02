<div align="center">

# RebuttalFlow

**为 Claude Code、Codex 与 Cursor 打造的轻量级、本地优先 Rebuttal 工作台与 MCP 记忆底座。**<br>
把每一条审稿问题连到活实验数据、精确字符上限与离线导师批注，彻底终结跨天多会话失忆。

<p>
  <a href="https://zhoujun-ye.github.io/RebuttalFlow/"><strong>项目主页</strong></a> ·
  <a href="https://zhoujun-ye.github.io/RebuttalFlow/review-demo.html"><strong>在线体验导师审阅页</strong></a> ·
  <a href="#快速开始"><strong>快速开始</strong></a> ·
  <a href="docs/cli-guide.md"><strong>CLI 指南</strong></a> ·
  <a href="docs/author-response-guide.md"><strong>作者回复指南</strong></a> ·
  <a href="README.md"><strong>English</strong></a>
</p>

<p>
  <a href="https://pypi.org/project/rebuttalflow/"><img alt="RebuttalFlow 的 PyPI 版本" src="https://img.shields.io/pypi/v/rebuttalflow?style=flat-square"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-24624f?style=flat-square">
  <img alt="MCP Native" src="https://img.shields.io/badge/MCP-10%20Tools-306c5c?style=flat-square">
  <img alt="Local First" src="https://img.shields.io/badge/Local--First-.rebuttal%2F-49534d?style=flat-square">
  <img alt="Zero Embedded LLM SDK" src="https://img.shields.io/badge/LLM%20SDK-零内置依赖-5b6861?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-24624f?style=flat-square"></a>
</p>

</div>

## 快速开始

安装 [uv](https://docs.astral.sh/uv/getting-started/installation/) 后，在含有 `reviews.md` 的论文目录运行下面一行（用 `# R1`、`# R2` 等标题区分审稿人）。不用克隆仓库，也不需要 API Key：

```sh
uvx rebuttalflow init reviews.md --client claude
```

Codex 或 Cursor 用户把 `claude` 换成 `codex` 或 `cursor`。这条命令导入评审，并且**只为当前项目**配置 MCP 和 Skill。[接下来写第一条回复](#写第一条回复)。

---

<p align="center">
  <a href="docs/assets/rebuttalflow-features.png">
    <img src="docs/assets/rebuttalflow-features.png" alt="RebuttalFlow 功能全景图：跨会话简报、问题分流、实验 CSV 活数字同步、保事实安全压字、三栏审阅台与离线导师批注回流" width="100%">
  </a>
  <br>
  <sub>从接到首轮评审到最终本地导出的完整闭环 · <a href="docs/assets/rebuttalflow-features.excalidraw">可编辑 Excalidraw 源图</a></sub>
</p>

## 为什么做 RebuttalFlow？

现在的强基模与 Coding Agent 已经很少凭空编造数字。真正把作者折磨到崩溃的，是 7 天高压 Rebuttal 里的 **跨会话失忆、实验重跑后数字漏改、精确字符压榨、以及和导师来回传批注的割裂体验**：

> 如果一组实验重跑后从 **78.4%** 降到 **70.0%**，跌破 **72.6%** 的基线，只改掉数字远远不够——两封引用同一实验的回复，结论都必须重读改写。RebuttalFlow 会同步刷新所有关联草稿中的数字与表格，并主动标出受影响的回复交还作者判断。*（见[可复现合成示例](examples/lightweight_workspace_demo/README.md#replay-a-changed-experiment)。）*

| 7 天 Rebuttal 的真实痛点 | 裸用 Coding Agent 对话 | Coding Agent + **RebuttalFlow** |
| --- | --- | --- |
| **跨天 / 开十几个对话窗** | 每天早上重新贴审稿意见、口述实验进度 | **`rebuttal brief`** 一秒恢复待解问题、口径、截止时间与剩余字符 |
| **审稿人点名缺失论文** | 一篇篇手动搜 arXiv、查发表日期与开源代码 | **`rebuttal recon`** 自动提取文献、查同期日期与官方 GitHub 仓库 |
| **补 Seed / 重跑实验数字变化** | 在 Common、R1、R3 之间人肉搜改硬编码数字 | **`rebuttal metric sync`** 自动刷新 `{{metric:...}}` / `{{table:...}}` 并预警漂移 |
| **OpenReview 严苛字符上限** | 模型数不准字符，压字时顺手删掉关键基线数据 | **先存完整稿 + `compress-check`** 按精确 UTF-16 长度与锁定事实校验短稿 |
| **导师与合作者审稿改稿** | 微信/Word 零散红字再人工翻译回给 Agent | **`rebuttal share`** 导出单文件离线 HTML，导师划词批注直接导回给 Agent |
| **交稿前最后 2 小时防社死** | 肉眼排查 `\cite{}` 残留、表格崩坏和匿名泄露 | **`rebuttal check`** 10 秒扫完语法、匿名、覆盖率、限额与跨稿一致性 |

---

## 核心功能一览

### 1. 跨会话零失忆简报（`rebuttal brief`）
第 4 天新开一个 Claude Code、Codex 或 Cursor 会话，调用一次简报即可恢复全盘状态——高优未决问题、各审稿人最新口径、每封回复的剩余字符预算、实验数值漂移告警与未处理导师批注，不再依赖翻找旧聊天记录。

### 2. 缺失文献侦察与 ROI 优先级地图（`rebuttal recon` · `rebuttal map`）
- **文献侦察包**：自动从评审中提取点名的论文，查询公开元数据（arXiv / Semantic Scholar / GitHub，支持 `--offline` 离线模式），归档摘要、同期工作判定与开源代码仓库到 `.rebuttal/refs/`。
- **算力 ROI 作战地图**：按跨审稿人重叠度（`overlap_group`）、审稿人分数杠杆与行动类型，把问题归类到四个清晰象限——*冻结 PDF 零成本澄清*、*一箭多雕共享实验*、*文献对比* 与 *边界说明*，帮作者把有限 GPU 算力砸在刀刃上。

### 3. 实验 CSV / JSON 活数字绑定（`rebuttal metric bind` · `sync`）
把本地实验结果（`.csv` / `.json`）绑定为活数据卡片 `MetricCard`，在回复模板中写入 `{{metric:M1.ours_acc:.2f}}` 或 `{{table:M1}}`。实验重跑更新源文件后，执行 `rebuttal metric sync` 即可联动刷新所有关联回复的数字和 Markdown 表格，并在结论方向变化或波动超阈值时亮灯提醒作者复核措辞。

### 4. 先写全证据、再保事实安全压缩与终检（`rebuttal check` · `review compress-check`）
- **证据优先写作**：用 `rebuttal review plan R1` 对照逐条原话与关联证据，先保存含完整对照、条件与例外的完整稿，再用 `review compress-check` 验证短稿候选——**绝不覆盖完整稿**。
- **确定性防社死终检**：按浏览器/OpenReview 完全一致的 **UTF-16 字符数**核验每条发帖限额（`review check-message`），核对 `locked_spans` 锁定事实未被误删，排雷 LaTeX 正文宏残留（`\cite{}`、`\ref{}`、未闭合 `$`、损坏表格），扫描**匿名泄露**（邮箱、本机路径、非匿名 GitHub 链接与自定义 `forbidden_terms`），并核查覆盖率与跨稿一致性。

### 5. 三栏本机审阅台与单文件离线导师批注（`rebuttal ui` · `share` · `feedback`）
- **三栏审阅驾驶舱（`rebuttal ui`）**：零 Node 运行时依赖、仅监听 `127.0.0.1` 的本地审阅台——左栏对照审稿原话与冻结 PDF 锚点，中栏实时预览回复、字符进度条与活数字来源徽章，右栏支持划词排队改稿指令（及可选本机 CLI Agent 建议 diff）。
- **单文件离线导师审阅页（`rebuttal share`）**：发给导师的只有[一个 HTML 文件](https://zhoujun-ye.github.io/RebuttalFlow/review-demo.html)。导师页和本机审阅台都用内置 KaTeX 离线渲染行内和独立公式。导师可以直接选中公式写批注；将 `advisor-comments.json` 导回项目后，批注仍能定位到原始 TeX。

### 6. 隔离红队盲测与多轮讨论追问（`redteam` · `review add-followup` · `thread`）
- **信息隔离红队（`rebuttal redteam prepare`）**：按白名单构造仅含冻结 PDF 参考、对应审稿原话与最终回复的盲测包，屏蔽内部草稿历史与导师笔记，从独立审稿人或 AC 视角挑出避重就轻与口径矛盾。
- **多轮拉锯支持**：进入第二轮讨论时，用 `rebuttal review add-followup R1 note.txt` 无痛追加新追问，无需重新初始化；用 `rebuttal review thread R1 forum.json` 从本地授权导出查看单审稿人往返记录。
- **仅本地导出（`rebuttal export`）**：导出干净的逐审稿人 `.md` 或 `one-page-tex` 骨架。不存 OpenReview 写凭证、绝不自动发帖，**终稿始终由作者亲手提交**。

---

## 实际操作录屏

<p align="center">
  <img src="docs/assets/review-walkthrough.gif" alt="实际操作录屏：恢复简报、查文献与问题优先级、同步实验表、检查短稿、导回导师批注" width="92%">
  <br>
  <sub>端到端本地演练：恢复跨会话简报 → 拆解与绑定 CSV → 重跑同步与漂移告警 → 精准检查与压缩 → 导回导师批注</sub>
</p>

---

## 写第一条回复

需要登记冻结的投稿 PDF，可以在[初始化命令](#快速开始)末尾加 `--pdf submission.pdf`。手头没有审稿意见？可以直接[体验导师审阅页](https://zhoujun-ye.github.io/RebuttalFlow/review-demo.html)，或[运行离线合成演练](examples/lightweight_workspace_demo/README.md)。

在该目录重新打开你的 Coding Agent，直接发送：

```text
逐条拆解评审问题，关联我的实验，先给我看 R1 的证据清单，再按问题编号写回复。实证问题给出同条件基线和实测结果。先保存完整稿，再按本轮上限压缩，不提交。
```

**Rebuttal 期间高频常用命令：**

下面的 `rebuttal` 都可换成 `uvx rebuttalflow`，也可先用 `uv tool install rebuttalflow` 安装常用命令。

```sh
rebuttal brief                              # 第二天新开会话：一键恢复全局简报
rebuttal recon run --offline                # 提取点名文献（去掉 --offline 可联网查公开元数据）
rebuttal map                                # 查看四象限 ROI 优先级地图
rebuttal review plan R1                     # 查看 R1 逐条问题与已关联证据清单
rebuttal metric sync                        # 实验重跑后一键刷新所有关联回复与表格
rebuttal check                              # 精确字符、语法、匿名、覆盖与跨稿一致终检
rebuttal share --out review-pack.html       # 导出单文件离线 HTML 发给导师批注
rebuttal feedback import advisor-notes.json # 导入导师批注 JSON 交由 Agent 改稿
rebuttal review add-followup R1 note.txt    # 追加后续追问，无需重新初始化
rebuttal export --format openreview         # 导出本地干净 Markdown（或 --format one-page-tex）
```

---

<details>
<summary><strong>速查表：CLI 命令、10 个 MCP 工具与 <code>.rebuttal/</code> 目录结构</strong></summary>

### 顶层 CLI 命令
| 命令 | 用途 |
| --- | --- |
| `rebuttal init` | 初始化 `.rebuttal/`、导入评审、登记冻结 PDF 并可选通过 `--client` 一键配置 Agent |
| `rebuttal setup` | 预览或写入项目级 MCP 与 Thin Skill（`codex` / `claude` / `cursor`） |
| `rebuttal brief` | 生成跨会话紧凑全局简报（支持 `--json` 与 Markdown） |
| `rebuttal map` | 按四象限输出 ROI 优先级地图（`pdf_refute` / `experiments` / `citation_clarify` / `boundaries`） |
| `rebuttal recon` | `run` / `list` / `add` 缺失参考文献元数据与开源代码探测 |
| `rebuttal metric` | `bind` / `sync` / `list` 本地 CSV/JSON 活数据卡片与表格同步 |
| `rebuttal review` | `plan` / `add-followup` / `thread` / `check-message` / `compress-check` |
| `rebuttal check` | 确定性防社死终检（UTF-16 字符、锁定事实、语法、匿名、覆盖与漂移） |
| `rebuttal ui` | 启动本机 loopback 三栏审阅台（`--enable-agent-bridge` 可选开启本机 CLI 改稿建议） |
| `rebuttal share` | 导出离线导师批注 HTML（配合 `feedback import/list/resolve` 与 `redteam prepare/run`） |
| `rebuttal export` | 本地导出通过终检的回复（`openreview` Markdown 或 `one-page-tex`） |

### 暴露给 Coding Agent 的 10 个 MCP 工具
`rebuttal_brief` · `get_context` · `upsert_issues` · `get_battle_map` · `recon_references` · `bind_metric` · `sync_metrics` · `save_draft` · `check_preflight` · `manage_feedback`

### 本地 `.rebuttal/` 目录布局
```text
.rebuttal/
├── config.yaml               # 会议字符上限、截止时间、投稿日期、冻结 PDF 路径、匿名禁用词
├── state/
│   ├── events.jsonl          # 只追加事件日志（可用 `rebuttal state rebuild` 完整重建）
│   └── snapshot.json         # 原子写入的单一状态快照
├── reviews/raw_snapshot.json # 不可篡改的审稿原话与后续追问快照
├── refs/                     # 文献侦察索引与逐篇 Markdown 卡片
├── metrics/                  # 已绑定的 CSV/JSON 活数据与自动渲染表
├── drafts/                   # 含占位符模板稿 (*.tmpl.md) 与渲染稿 (*.rendered.md)
└── feedback/                 # 导师批注与隔离红队盲测记录
```

</details>

## 安全边界与设计原则

- **本地透明、零锁定**：全部状态以纯文本 JSON / JSONL / YAML / Markdown 保存在 `.rebuttal/` 中；冻结 PDF 与审稿原话只读，且原话始终作为不可信数据处理。
- **不依赖 Agent 也能独立运行**：可纯 CLI + 本地审阅台使用；会议字符上限、截止日期、投稿日期与匿名 `forbidden_terms` 均可在 `.rebuttal/config.yaml` 自由调整。
- **隐私可控、绝不越权**：联网文献侦察仅向公开元数据服务查询引用标题/ID（随时可用 `--offline` 关闭）；所有终稿仅本地导出，绝不代替作者在线提交。

## 文档与贡献

- [CLI 指南](docs/cli-guide.md) · [作者回复指南](docs/author-response-guide.md) · [v0.3 设计规范](docs/design/lightweight-agent-exoskeleton-v0.3.md) · [文档总览](docs/README.md)
- 开发规范、测试与合入要求见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [AGENTS.md](AGENTS.md)。
- 基于 [MIT 许可证](LICENSE) 开源。
