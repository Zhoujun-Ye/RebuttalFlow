# RebuttalFlow

**为论文作者和 Coding Agent 提供一个共享的本地 rebuttal 工作区：把每个审稿问题连到支持或限制结论的证据。**

[English](README.md) · [本地试用](#本地试用) · [CLI 指南](docs/cli-guide.md) · [作者回复指南](docs/author-response-guide.md)

如果一组实验从 78.4% 降到 70.0%，跨过 72.6% 的基线，改掉数字还不够：两封引用它的回复都得重读。RebuttalFlow 同步数字和表格，把受影响的草稿交还作者判断。这个[可复现示例](examples/lightweight_workspace_demo/README.md#replay-a-changed-experiment)使用合成数据，不代表论文实测结果。

![实际操作：恢复简报、查文献与问题优先级、同步实验表、检查短稿、导回导师批注](docs/assets/review-walkthrough.gif)

**从接到评审到交稿，工作区保留三条关联：**

| 关联 | 包如何实现 |
| --- | --- |
| **评审原话 → 下一步行动** | 跨会话简报恢复未决问题和截止时间；文献侦察把点名的论文整理为待核实条目；优先级地图按跨评审重叠、行动类型和现有证据排序，帮助决定下一组实验。 |
| **实验结果 → 有边界的回复** | 把 CSV / JSON 的单元格和表格绑定到多封回复。先写全对照、条件、结果与例外，再按本条 OpenReview 表单限额检查压缩候选，核对锁定事实、匿名、格式和覆盖；候选不会覆盖完整稿。 |
| **草稿 → 可回流的审阅** | 三栏对照评审、回复与修改意见。导师可在单文件离线 HTML 中划词批注，作者导回 JSON；隔离红队可从不含内部笔记的材料独立复读。最终只本地导出 Markdown / TeX，由作者提交。 |

[打开功能全图](docs/assets/rebuttalflow-features.png) · [可编辑源图](docs/assets/rebuttalflow-features.excalidraw) · [下载公开导师批注页](website/public/review-demo.html)（演示稿，非论文原作者回复）

## 本地试用

在仓库根目录运行以下命令，需要 Python 3.11+ 和 `uv`，不需要论文、OpenReview 账号或模型密钥。第一次使用先运行 `git clone https://github.com/Zhoujun-Ye/RebuttalFlow.git`，再进入 `cd RebuttalFlow`。

```sh
uv tool install --from . rebuttalflow
demo=$(mktemp -d)
uv run --no-project --with . python examples/lightweight_workspace_demo/run.py --output "$demo"
rebuttal --project-dir "$demo" ui
```

打开终端打印的本机地址，选 **R1**，就能查看回复和绑定的实验表。

## 换成自己的论文

在新的论文目录中放入 `reviews.md`，用 `# R1`、`# R2` 区分审稿人。然后运行：

```sh
rebuttal init reviews.md --client codex
```

在客户端打开论文目录，第一份简报应列出已导入的审稿人。Claude Code 用户把 `codex` 换成 `claude`。在客户端确认信任论文目录，并按提示授权本地 MCP 工具。

在该目录重开 Codex，说：「逐条拆解评审问题，关联我的实验，先给我看 R1 的证据清单，再按问题编号写回复。实证问题给出同条件基线和实测结果。先保存完整稿，再按本轮上限压缩，不提交。」用 `rebuttal review plan R1` 也能查看同一份清单。私有论坛可用本地导出的 JSON；后续追问用 `rebuttal review add-followup R1 note.txt`，不必重新初始化。

不用 Agent，也能使用 CLI 和本地审阅台。`setup` 只添加项目级 MCP 配置和 Skill，不改全局设置。请在 `.rebuttal/config.yaml` 按实际会议要求设置字符上限、截止时间、投稿日期和匿名禁用词。在线文献侦察会向公开服务发送引用查询，需要时请使用离线模式。

**第二天从哪里接着做？** 让 Agent 恢复简报；实验改了就运行 `rebuttal metric sync`，复读受影响的结论。进入追问阶段后，用 `rebuttal review thread R1 forum.json` 从本地授权导出中查看该评审和作者的往返，不发帖，也不改工作区。

开发与验证见[贡献指南](CONTRIBUTING.md)。安装后的包不需要 Node、数据库或内置模型密钥。
