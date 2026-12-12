# 本地 CLI 与 MCP

在项目目录内运行，或把 `--project-dir DIR` 放在命令之前。必须用新的项目目录初始化；旧版 `.rebuttal/` 只读保留，不会自动迁移。

**首次使用。** 执行 `uvx rebuttalflow init reviews.md --client codex`，按提示重新打开项目，确认客户端信任与工具权限，使用首条提示词拆解问题。导入不等于分析；没有登记问题时，回复计划会提示先分诊。无需 Agent 时省略 `--client codex`，用 `uvx rebuttalflow ui` 打开本机链接直接起草。安装器不替你信任目录、不取消工具审批，也不改全局设置。无人值守的 `codex exec` 在没有已授权工具策略时可能拒绝调用；进程退出 0 不能证明 MCP 成功。

**本机编辑。** 点击回复旁的编辑图标修改 Markdown，勾选实际回答的问题。预览显示渲染后的字符数和差异；超限可保留完整稿，导出前仍需修正。点击绑定值查看来源，历史按钮对照最近两版。实验漂移或新追问需先复核；编辑期间如有其他写入，先保留自己的修改，关闭并重新对照最新版本。

`rebuttal init notes.json` 可读取本地 OpenReview API v2 的 `{"notes":[...]}`。也支持单个 Note、Python SDK `to_json()` 转出的 Note 列表，以及通过 `details="replies"` 保存的单篇投稿。一个工作区对应一篇论文。导入会从当前官方评审里提取正文、摘要、优缺点、问题和局限等常见字段，保留字段中的原话及匿名评审标识。缺少匿名标识时使用评审 note ID。后续讨论和决定留在原始文件里。自定义表单可先转换为包含 `reviewer_id` 与 `raw_text` 的本地 JSON。[OpenReview Note 格式](https://docs.openreview.net/reference/api-v2/entities/note/fields) · [官方 Python 客户端示例](https://github.com/openreview/openreview-py/blob/master/examples.md)

| 命令 | 输入与结果 |
| --- | --- |
| `init INPUT --pdf paper.pdf --venue neurips` | INPUT 可为 OpenReview forum URL、作者侧 API v2 JSON、Markdown、粘贴文本文件或 stdin (`-`)。URL 只向官方 API 发 GET，不下载 PDF；遇到 403 改用本地导出。仅显式 `--author-access` 才使用环境变量 OPENREVIEW_TOKEN，不读取浏览器凭据。 |
| `review add-followup R1 note.txt --note-id NOTE_ID` | 逐字追加追问，不改首轮快照；相同 ID 和原文重复导入无副作用，冲突拒绝。MCP 用 `get_context("discussion","R1")` 取追问；新追问之后需要重新审阅并保存该封信。 |
| `init [reviews.md] --pdf paper.pdf --venue iclr` | 导入原文并登记只读 PDF。可用 `--char-limit` 和 `--common-char-limit` 分别设置回复预算，用 `--deadline 2026-12-12T23:59:00-08:00` 记录带时区的截止时间。五分制可加 `--rating-scale 5`。 |
| `setup codex\|claude\|cursor [--write]` | 预览或安装项目级 MCP 和 Thin Skill；不覆盖已有不同配置。 |
| `brief [--json] [--reviewer R1]` | 六块跨会话简报。 |
| `map [--json]`、`map --coverage [--json]` | 前者按杠杆、问题严重度、共享审稿人数与成本排序。`--coverage` 逐条列出问题、状态和关联的非空草稿，并展示已记录的处置说明。 |
| `recon add TITLE --issue R1-W1`，`run [--offline] [--submission-date YYYY-MM-DD]`，`list` | 离线准备或只读探测；缓存元数据、来源与未知项。 |
| `metric bind M1 results.csv --issue R1-W1`，`sync`，`list` | 绑定并更新 CSV/JSON 数字与表格；检查报告包含旧值、新值和需要重新审阅的回复。 |
| `metric impact M1` | 查看 M1 的源路径、关联问题，以及使用该指标的草稿目标。只读取已经保存的工作区，源文件暂时离线时也可查询。 |
| `check [--target R1] [--json]` | 有阻断项则非零退出。按审稿人/公共预算计数，统一换行为 LF 后按 UTF-16 计算。 |
| `export [--out NEW_DIR] [--format openreview\|one-page-tex] [--target R1]` | 默认检验并导出整个工作区。可重复 `--target` 只准备指定回复。如果选定评审的问题由公共回复覆盖，把 `--target common` 一并加入。 |
| `ui [--port 0] [--enable-agent-bridge]` | 默认划词只入队。配置 `default_agent` 并启用桥接后，可对含公式的选区提出修改；改稿按原始 Markdown 唯一匹配，须由作者接受。无法唯一定位时仍可留批注。 |
| `share [--out review-pack.html] [--target R1]` | 默认导出到 `rebuttal-share/review-pack.html`，自定义路径不自动忽略。可重复 `--target` 只分享选择的评审和当前回复。标题显示草稿版本，批注仍用 `feedback import advisor-comments.json` 回收。 |
| `feedback import FILE` | 相对路径优先从 `--project-dir` 读取；项目中没有此文件时才查找当前终端目录并提示。下载目录中的文件也可直接使用绝对路径。 |

先保存完整的证据稿（可超长）。只在需要压缩时，用 `review compress-check R1 --candidate short.md` 预检项目目录内的短稿模板，不修改原稿。看 `missing_locked_spans` 和 `removed_bindings`，逐题确认范围和结论；通过后才保存新版本，再运行全局 `check`。隐藏维护入口：`state rebuild` 恢复派生文件；`mcp serve` 为 stdio 入口；`squeeze-check` 保留为兼容别名。

收到旧版本的批注后，用 `rebuttal feedback list --check-anchors` 核对开放批注的摘录。`anchors` 会报告 `present`、`multiple_matches`、`not_found` 或 `draft_missing`。重复或找不到的摘录需要作者定位。处理后用 `feedback resolve ID` 记为已采纳，或加 `--status dismissed` 记为已关闭。

**MCP。** 十个工具：`rebuttal_brief`、`get_context`、`upsert_issues`、`get_battle_map`、`recon_references`、`bind_metric`、`sync_metrics`、`save_draft`、`check_preflight`、`manage_feedback`。参数与枚举通过 `tools/list` 发现。读取单个实体用 `get_context(kind, id)`；压字用 `check_preflight(target, candidate_text)`；红队和批注通过 `manage_feedback(action, data)`。

**数据例子。** CSV 首行 `model,acc`，数据行 `ours,78.4`；模板 `Accuracy: {{metric:M1.ours_acc:.1f}}%`。JSON 支持扁平对象，也支持 `{"rows":[{"model":"ours","acc":78.4}],"scalars":{"score":78.4},"claim_direction":"supports"}`。一个源文件的哈希变化会重绘所有绑定稿。方向改变或指标相对变化至少 5% 时，复核原始数据与措辞后再次调用 `save_draft`（保留未指定的锁定片段和 Issue 映射）。

**文献比较。** `recon note REF-01 TEXT` 用于记录作者已经核实的比较。更新会保存在现有参考文献卡，下一次简报将它从待比较项移出。

**隐私。** `recon run` 在线模式将候选查询发送给公开服务；不希望联网请加 `--offline`。CLI 盲测是可选项，当前需可用的 macOS 沙箱、对应本机 CLI 及独立授权。默认 prepare、批注和导出不调用模型。

**评分量表。** `--rating-scale 6 --confidence-scale 5` 表示两个各自从 1 开始的区间；评分原值不换算。普通文本默认 10 / 5；有届次标识的 NeurIPS 2026 主会官方评审可识别[当届六分制](https://neurips.cc/Conferences/2026/MainTrackHandbook)，其他 OpenReview 数值评分请声明量表。零起点、负值、反向量表、非中心的边界区或文字等级可用 `--score-config scores.yaml`（不能和简写混用）：

```yaml
rating_scale:
  min: -2
  max: 2
  higher_is_better: false
  borderline: [-0.5, 0.5]
  labels: {Accept: -2, Borderline: 0, Reject: 2, Abstain: null}
confidence_scale: {min: 0, max: 100}
```

原始字符串、数值、量表随评审快照冻结。未映射标签、越界值和冲突分母会阻止初始化，不会被当成低分；显式弃权不计分。默认翻盘区是范围中间三分之一（历史 5/10 分制保留原区间），是一种工作排序而非录用概率。带 `Official Review of Submission… by Reviewer …` 标头的网页复制文本可自动分段；请单独复制评审，勿混入决定和作者回复。

用 `rebuttal state draft-diff R1` 查看这封回复最近两版渲染正文的行级差异。可用 `--from-version 1 --to-version 3 --json` 指定版本并查看字符数。版本 `0` 代表空白草稿。数字从当时保存的正文读取，源文件后来发生变化时仍可以核对原版。

起草前用 `rebuttal review plan R1`（MCP: `get_context(kind="response_plan", id="R1")`）查看本评审逐问题的证据。先拆问题、关联资料，再读取原表比较条件；这不是自动科学质量评分。

新工作区可以用 `rebuttal init reviews.md --client codex` 在导入后一次配置项目内的 Skill 和 MCP；Claude Code 和 Cursor 分别用 `claude`、`cursor`。已有工作区只运行 `rebuttal setup codex --write`。若已有客户端配置发生冲突，导入的工作区保留，按提示手动合并，不要重新初始化。

讨论阶段，把授权的原生 JSON 放在论文目录（不要放进代码仓库）。`rebuttal review thread R1 forum.json` 只读当前评审线程，支持 `{reviews,discussion}` 或包含完整线程的 `{notes}`。以已导入的论坛和评审 note ID 匹配，分别标明作者和评审；不把公共评论、决定或 AC 讨论带入稿件。Markdown 导入没有原生 note ID，须由作者提供对应消息；只有首轮 reviews 的导出也不会凭空补出追问。要登记收到的新追问，仍需显式执行 `review add-followup`。

历史复盘时，用 `review thread R1 forum.json --through NOTE_ID` 只读通往该条消息的回复链，不读取更晚的答复或旁支。MCP 对应 `get_context(kind="thread", id="R1", source_export="forum.json", through="NOTE_ID")`。

首轮与讨论按**单条消息**计数。若各评审首轮表单相同，可在 `init` 时传 `--initial-invitation ID`，从 OpenReview 表单正文的 `maxLength` 设置首轮预算。不传时的会议预设不是官方限额。保留首轮导出；收到追问后，另写回复，不消耗也不扩大首轮预算。用下列命令分别检查渲染后的正文（包括 Markdown 表格）；各评审表单不同时逐一指定实际 ID：

表单必须由作者明确指定：`Rebuttal` 读取 `rebuttal`，`Author_Response` 读取 `response`，`Official_Comment` 读取 `comment`。不会推断邀请、回退到 `Public_Comment` 或向 OpenReview 发帖。

```sh
rebuttal review check-message R1-initial.md "$REBUTTAL_INVITATION" rebuttal
rebuttal review check-message R1-followup.md "$DISCUSSION_INVITATION" comment
```

两条命令均支持 `--invitation-export forms.json` 离线读取；受限表单也可显式使用 `--author-access` 读取环境中的 token。不会上传回复。无法取得对应表单时会报错，不借用公开评论、标题或往年上限。通过只代表长度满足表单要求，不代表当前允许提交。
