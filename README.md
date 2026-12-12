<div align="center">

# RebuttalFlow

**Your experiments changed. Did your rebuttal?**

A local workspace for OpenReview replies. Sync results across drafts, compare versions and collect advisor feedback. Use it on its own or via MCP with Codex, Claude Code or Cursor.

<p>
  <a href="https://pypi.org/project/rebuttalflow/"><img alt="RebuttalFlow on PyPI" src="https://img.shields.io/pypi/v/rebuttalflow?style=flat-square"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-24624f?style=flat-square">
  <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-24624f?style=flat-square"></a>
</p>

<a href="#quickstart"><strong>Quickstart</strong></a> · <a href="https://zhoujun-ye.github.io/RebuttalFlow/">Project page</a> · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/quickstart.md">Author guide</a> · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/README.zh-CN.md">中文</a>

</div>

**One rerun. Two replies to fix.** R1 asks whether retrieval helps. R3 asks for a matched baseline. Both replies say it helps, until a rerun drops accuracy from **78.4% to 70.0%** against a **72.6%** baseline.

Run `rebuttal metric sync`. Both replies pick up the new numbers from the same CSV. RebuttalFlow flags the large change and blocks export until you revisit both drafts. **It updates the numbers, not your conclusion.**

[![Response desk: retrieval fell below baseline and both R1 and R3 need review](https://raw.githubusercontent.com/Zhoujun-Ye/RebuttalFlow/main/website/public/review-desk.png)](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/website/public/review-desk.png)

*Local desk with synthetic data.* [Reproduce the rerun](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/examples/lightweight_workspace_demo/README.md) · [Check a sample reply against published Noise2Same results](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/examples/public_evidence_audit/README.md)

## Quickstart

For the editor and version history shown above, install the current repository with [uv](https://docs.astral.sh/uv/getting-started/installation/), Git and Python 3.11+. In a fresh private paper directory, put each review under a heading like `# R1` or `# R2` in `reviews.md`.

```sh
uv tool install git+https://github.com/Zhoujun-Ye/RebuttalFlow.git
rebuttal init reviews.md
rebuttal ui
```

Open the printed local URL, choose a reviewer and select **Write response**. No agent or API key is required for this path. The [PyPI release](https://pypi.org/project/rebuttalflow/) may lag behind the repository.

**Already have an OpenReview export?** Use the authorized JSON file instead of `reviews.md`, a public forum URL in quotes, or `-` for pasted reviews. Add `--pdf paper.pdf` at initialization to register a read-only submission.

**Using Codex, Claude Code or Cursor?** Add `--client codex`, `--client claude` or `--client cursor` to `init`. For an existing workspace, use `rebuttal setup codex --write` with your client name instead of reinitializing. Reopen the project and ask:

> Use RebuttalFlow to group the reviewers’ questions by the evidence needed. Quote each concern, show which comparisons we already have and flag missing results. Do not run experiments or submit.

## During rebuttal week

| When | What to do |
| --- | --- |
| A fresh session | Run `rebuttal brief` to recover open questions, deadlines and feedback. Importing reviews alone does not analyze them. |
| Results change | Bind CSV or JSON once. After each rerun, sync explicitly, inspect the source and compare versions. |
| Your advisor wants a draft | `rebuttal share` creates a single offline HTML file. Import their passage comments with `rebuttal feedback import advisor-comments.json`. |
| The reply is too long | Keep a full evidence draft. Try `rebuttal review compress-check R1 --candidate short.md` without overwriting it. |
| Before submission | Run `rebuttal check`, verify the evidence and actual form limits, then `rebuttal export`. Only the author submits. |

[CSV walkthrough and CLI guide](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/quickstart.md) · [All documentation](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/README.md) · [Contributing](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/CONTRIBUTING.md)

<details>
<summary>Full workflow and editable feature map</summary>

<p align="center">
  <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/assets/rebuttalflow-features.png">
    <img src="https://raw.githubusercontent.com/Zhoujun-Ye/RebuttalFlow/main/docs/assets/rebuttalflow-features.png" alt="RebuttalFlow end-to-end feature map: cross-session brief, question triage, CSV sync, compression checks, three-pane review desk, and offline advisor annotations" width="100%">
  </a>
  <br>
  <sub>Full workflow from initial reviews to final local export · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/assets/rebuttalflow-features.excalidraw">Editable Excalidraw source</a></sub>
</p>

</details>

## Privacy and limits

New `.rebuttal/` and default `rebuttal-share/` directories ignore their contents in Git. This does **not** protect source files, client configuration, custom outputs, final exports or already tracked files. Check `git status` before committing.

The desk runs on loopback. Optional agents may send material to their providers; use only authorized data. Use `rebuttal recon run --offline` to avoid online citation lookups. Passing checks cannot establish scientific validity.
