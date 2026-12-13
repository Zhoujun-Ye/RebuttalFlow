<div align="center">

# <img src="website/public/mark.svg" alt="" width="34"> RebuttalFlow

**OpenReview 本地审稿回复工作台**

审稿人问了什么，哪些证据能回答，合作者建议改哪里，在同一页对照。<br>
可独立使用，无需 API Key。也可通过 MCP 接入 **Claude Code、Codex 或 Cursor**。

<p>
  <a href="https://pypi.org/project/rebuttalflow/"><img alt="RebuttalFlow 的 PyPI 版本" src="https://img.shields.io/pypi/v/rebuttalflow?style=flat-square"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-24624f?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-24624f?style=flat-square"></a>
</p>

<a href="#快速开始"><strong>快速开始</strong></a> · <a href="#作者工作流">核心功能</a> · <a href="https://zhoujun-ye.github.io/RebuttalFlow/">项目主页</a> · <a href="docs/author-response-guide.md">作者指南</a> · <a href="README.md">English</a>

</div>

[![三栏审阅台：左侧是审稿原话，中间是带实验数据的回复，右侧是针对选中段落的修改意见](website/public/response-desk.png)](website/public/response-desk.png)

<p align="center">
  <sub>审阅台截图，使用合成数据 · <a href="website/public/review-desk.png">查看同步后的提醒</a> · <a href="website/public/version-history.png">对比两个版本</a></sub>
</p>

## 作者工作流

| 阶段 | 在 RebuttalFlow 里可以做什么 |
| --- | --- |
| **排优先级** | 按原话记录问题，合并能用同一组实验回答的请求，找出还没有对应回复的问题。 |
| **查证据** | 定位投稿 PDF 段落，检索审稿人点名的文献，核对发表时间，记录与本文的差异。 |
| **接续进度** | 新会话先读一份简报，找回截止日期、字符预算、待答问题和未处理的批注。 |
| **写回复** | 在三栏审阅台对照原话、Markdown 草稿和批注，预览公式，比较自己或 Agent 保存的版本。 |
| **同步实验** | 将数值和表格绑定到 CSV 或 JSON。补跑后手动同步多封回复，查看数据来源，复核被标记的结论。 |
| **检查短稿** | 保留完整稿，检查压缩稿是否遗漏锁定事实、移除实验绑定或仍然超限。 |
| **邀请复核** | 用单文件离线 HTML 收回导师的划词批注。也可让 Agent 在看不到内部笔记的情况下，模拟审稿人或领域主席提出质疑。 |
| **追问与导出** | 保留首轮原文并追加追问。检查覆盖、匿名风险、格式和跨回复一致性，导出 Markdown 或单页 TeX 骨架。 |

### 两个可以自己核对的例子

- **[一组补跑结果影响了哪几封回复？](examples/lightweight_workspace_demo/README.md)** 合成示例里，准确率从 **78.4% 降至 70.0%**，低于 **72.6%** 的基线。执行 `rebuttal metric sync` 后，R1 和 R3 的数字一起更新。这次变化触发了导出拦截，两封回复都要由作者复核。
- **[每个数据集都支持这句结论吗？](https://zhoujun-ye.github.io/RebuttalFlow/#evidence-audit)** 对照 Noise2Same 的公开论文和评审意见，找出示例回复中说得太满的那句话。[查看案例材料](examples/public_evidence_audit/README.md)

## 快速开始

用 [uv](https://docs.astral.sh/uv/getting-started/installation/)、Git 和 Python 3.11+ 安装仓库最新版。在新的私有论文目录里准备 `reviews.md`，用 `# R1`、`# R2` 等标题分隔评审。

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
