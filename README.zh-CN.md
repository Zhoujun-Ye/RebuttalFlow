<div align="center">

# RebuttalFlow

**实验结果变了，你的审稿回复改对了吗？**

在本机写 OpenReview 回复。多封回复共用一份实验结果，支持版本对比和导师逐句批注。可独立使用，也可通过 MCP 接入 Codex、Claude Code 或 Cursor。

<p>
  <a href="https://pypi.org/project/rebuttalflow/"><img alt="RebuttalFlow 的 PyPI 版本" src="https://img.shields.io/pypi/v/rebuttalflow?style=flat-square"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-24624f?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-24624f?style=flat-square"></a>
</p>

<a href="#快速开始"><strong>快速开始</strong></a> · <a href="https://zhoujun-ye.github.io/RebuttalFlow/">项目主页</a> · <a href="docs/author-response-guide.md">作者指南</a> · <a href="README.md">English</a>

</div>

**补跑一次实验，哪几封回复得跟着改？** R1 问检索有没有用，R3 要求同条件对照。两封回复都写着“检索提升了准确率”。可补跑后，准确率从 **78.4% 降到 70.0%**，已经低于 **72.6%** 的基线。

执行 `rebuttal metric sync`，两封绑定同一份 CSV 的回复会同步更新数值。变化幅度较大，两封回复都会被标记，复核前无法导出。**数字由工具更新，结论由你判断。**

[![审阅台：检索结果低于基线，R1 和 R3 均需复核](website/public/review-desk.png)](website/public/review-desk.png)

*本机审阅台，使用合成数据。* [复现实验变化](examples/lightweight_workspace_demo/README.md) · [用 Noise2Same 公开结果核对示例回复](examples/public_evidence_audit/README.md)

## 快速开始

要使用图中的编辑器和版本对比，请用 [uv](https://docs.astral.sh/uv/getting-started/installation/)、Git 和 Python 3.11+ 安装仓库最新版。在新的私有论文目录里准备 `reviews.md`，用 `# R1`、`# R2` 等标题分隔评审。

```sh
uv tool install git+https://github.com/Zhoujun-Ye/RebuttalFlow.git
rebuttal init reviews.md
rebuttal ui
```

打开终端显示的本机地址，选一位审稿人，点击 **Write response** 开始写稿。全程不需要 Agent 或 API Key。[PyPI 发布版](https://pypi.org/project/rebuttalflow/) 可能尚未包含仓库的最新功能。

**已经有 OpenReview 导出文件？** 把 `reviews.md` 换成获准使用的 JSON 文件、带引号的公开论坛链接，或用 `-` 粘贴评审。初始化时可加 `--pdf paper.pdf` 关联只读投稿 PDF。

**使用 Codex、Claude Code 或 Cursor？** 在初始化命令后加 `--client codex`、`--client claude` 或 `--client cursor`。已有工作区用 `rebuttal setup codex --write`，按需替换客户端名称，不要重新初始化。重新打开项目后可以这样问：

> 用 RebuttalFlow 按所需证据整理审稿问题，保留每条原话。列出哪些问题可以用同一个实验回答、已有的对照和仍缺的结果。不要运行实验或提交。

## 从收到评审到提交

| 场景 | 如何处理 |
| --- | --- |
| 换了对话窗口 | 运行 `rebuttal brief` 找回待答问题、截止时间和批注。导入原文不会自动拆解问题。 |
| 实验结果更新 | 绑定一次 CSV 或 JSON，每次补跑后显式同步，点击数字查看来源，再对比两版回复。 |
| 导师要看初稿 | 用 `rebuttal share` 生成单文件离线 HTML。用 `rebuttal feedback import advisor-comments.json` 导回逐句批注。 |
| 回复超出字数 | 保留完整证据稿。用 `rebuttal review compress-check R1 --candidate short.md` 检查短稿，不覆盖原稿。 |
| 提交前 | 运行 `rebuttal check`，人工复核证据和实际表单限制，再用 `rebuttal export` 本地导出。只有作者本人提交。 |

[实验绑定和命令指南](docs/cli-guide.md) · [全部文档](docs/README.md) · [参与贡献](CONTRIBUTING.md)

<details>
<summary>完整工作流与可编辑功能图</summary>

<p align="center">
  <a href="docs/assets/rebuttalflow-features.png">
    <img src="docs/assets/rebuttalflow-features.png" alt="RebuttalFlow 功能全景图：跨会话简报、问题分流、实验 CSV 活数字同步、保事实安全压字、三栏审阅台与离线导师批注回流" width="100%">
  </a>
  <br>
  <sub>从接到首轮评审到最终本地导出的完整闭环 · <a href="docs/assets/rebuttalflow-features.excalidraw">可编辑 Excalidraw 源图</a></sub>
</p>

</details>

## 隐私与边界

新建的 `.rebuttal/` 和默认导师包目录 `rebuttal-share/` 会忽略其内容。原始材料、客户端配置、自定义输出、终稿与已跟踪文件**不在保护范围内**。提交代码前请检查 `git status`。

审阅台只在本机监听。可选 Agent 可能把材料发送给服务商，请只用获准的材料。使用 `rebuttal recon run --offline` 避免联网检索文献。预检通过不代表科学结论成立。
