<div align="center">

# RebuttalFlow

**先理清每位审稿人在问什么，再用证据逐条回答。**

RebuttalFlow 是为 OpenReview 论文作者设计的本地 Rebuttal 工作台。审稿原话、论文段落、实验结果和合作者批注，都能和回复放在一起看。

可独立使用，也可通过 MCP 接入 **Claude Code、Codex 或 Cursor**。

<p>
  <a href="https://pypi.org/project/rebuttalflow/"><img alt="RebuttalFlow 的 PyPI 版本" src="https://img.shields.io/pypi/v/rebuttalflow?style=flat-square"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-24624f?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-24624f?style=flat-square"></a>
</p>

<a href="#快速开始"><strong>快速开始</strong></a> · <a href="https://zhoujun-ye.github.io/RebuttalFlow/">项目主页</a> · <a href="docs/author-response-guide.md">作者指南</a> · <a href="README.md">English</a>

</div>

## RebuttalFlow 能帮你做什么？

| 回复期间遇到的问题 | 在工作台里怎么处理 |
| --- | --- |
| **先补哪个实验？** | 按原话登记问题，合并能用同一组实验回答的需求，查看优先级和还没关联回复的问题。 |
| **证据在哪里？** | 定位投稿 PDF 中的对应段落，检索评审点名的论文，核对发表时间，记录与本文的差异。 |
| **新会话怎么接着写？** | 跨会话简报列出待答问题、截止时间、每封回复剩余的字符数和未处理的批注。 |
| **稿子改了什么？** | 在三栏审阅台对照原话、Markdown 回复和批注，预览公式，比较自己或 Agent 保存的两个版本。 |
| **重跑后哪些回复要改？** | 将数字和表格绑定到 CSV 或 JSON，补跑后一次同步多封回复。点击数值查看来源，复核被标记的结论。 |
| **压字时删掉了关键对照？** | 先保存完整稿，再检查短稿是否遗漏锁定事实、移除实验绑定或仍然超限，不覆盖原稿。 |
| **怎么请人挑错？** | 用单文件离线 HTML 收回导师的划词批注。也可准备不含内部笔记的材料，让可选 Agent 从审稿人或领域主席视角提出质疑。 |
| **追问答全了吗？** | 保留首轮原文并追加追问。提交前检查问题覆盖、匿名风险、格式和跨回复一致性，再导出 Markdown 或单页 TeX 骨架。 |

## 三栏审阅台

**左栏**看审稿原话和关联的论文段落，**中栏**写回复、查证据、看字符预算，**右栏**处理针对具体段落的批注。

[![审阅台：检索结果低于基线，R1 和 R3 均需复核](website/public/review-desk.png)](website/public/review-desk.png)

*图中为合成示例：* 补跑后，准确率从 **78.4% 降到 70.0%**，低于 **72.6%** 的基线。执行 `rebuttal metric sync` 后，R1 和 R3 的数字一起更新。由于变化幅度较大，两封回复都要复核后才能导出。**结论该怎么改，由你判断。**

[复现这个例子](examples/lightweight_workspace_demo/README.md) · [用 Noise2Same 公开结果核对示例回复](examples/public_evidence_audit/README.md)

## 快速开始

要使用图中的编辑器和版本对比，请用 [uv](https://docs.astral.sh/uv/getting-started/installation/)、Git 和 Python 3.11+ 安装仓库最新版。在新的私有论文目录里准备 `reviews.md`，用 `# R1`、`# R2` 等标题分隔评审。

```sh
uv tool install git+https://github.com/Zhoujun-Ye/RebuttalFlow.git
rebuttal init reviews.md
rebuttal ui
```

打开终端显示的本机地址，选一位审稿人，点击 **Write response** 开始写稿。全程不需要 Agent 或 API Key。[PyPI 发布版](https://pypi.org/project/rebuttalflow/) 可能尚未包含仓库的最新功能。

**已经有 OpenReview 导出文件？** 把 `reviews.md` 换成获准使用的 JSON 文件、带引号的公开论坛链接，或用 `-` 粘贴评审。初始化时可加 `--pdf paper.pdf` 关联只读投稿 PDF。

**想让 Agent 帮你拆解评审？** 导入只保留原文，不会自动拆解问题。在初始化命令后加 `--client codex`、`--client claude` 或 `--client cursor`。已有工作区用 `rebuttal setup codex --write`，按需替换客户端名称，不要重新初始化。重新打开项目后可以这样问：

> 用 RebuttalFlow 按所需证据整理审稿问题，保留每条原话。列出哪些问题可以用同一个实验回答、已有的对照和仍缺的结果。不要运行实验或提交。

## 从收到评审到交付终稿

<p align="center">
  <a href="docs/assets/rebuttalflow-features.png">
    <img src="docs/assets/rebuttalflow-features.png" alt="RebuttalFlow 功能全景图：跨会话简报、问题分流、实验数据同步、短稿复核、三栏审阅台与离线导师批注" width="100%">
  </a>
  <br>
  <sub>从首轮评审到本地导出 · <a href="docs/assets/rebuttalflow-features.excalidraw">可编辑 Excalidraw 源图</a></sub>
</p>

<details>
<summary>各阶段常用命令</summary>

```sh
rebuttal brief                                      # 恢复进度
rebuttal map --coverage                             # 找出尚未关联回复的问题
rebuttal review plan R1                             # 查看 R1 原话与证据
rebuttal recon run --offline                        # 离线提取候选文献
rebuttal metric sync                                # 同步绑定的数值与表格
rebuttal review compress-check R1 --candidate short.md
rebuttal share                                      # 生成离线导师批注页
rebuttal feedback import advisor-comments.json
rebuttal review add-followup R1 note.txt
rebuttal check                                      # 查看提交前检查结果
rebuttal export                                     # 仅导出本地 Markdown
```

</details>

[实验绑定和命令指南](docs/cli-guide.md) · [全部文档](docs/README.md) · [参与贡献](CONTRIBUTING.md)

## 隐私与边界

新建的 `.rebuttal/` 和默认导师包目录 `rebuttal-share/` 会忽略其内容。原始材料、客户端配置、自定义输出、终稿与已跟踪文件**不在保护范围内**。提交代码前请检查 `git status`。

审阅台只在本机监听。可选 Agent 可能把材料发送给服务商，请只用获准的材料。使用 `rebuttal recon run --offline` 避免联网检索文献。请自行核对科学证据和实际表单限制，**最终由作者本人提交。**
