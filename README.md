<div align="center">

# <img src="https://raw.githubusercontent.com/Zhoujun-Ye/RebuttalFlow/main/website/public/mark.svg" alt="" width="34"> RebuttalFlow

**A local workspace for OpenReview rebuttals**

See what reviewers asked, which results support your answer and what your co-authors want to change.<br>
Write without an API key, or connect **Claude Code, Codex or Cursor** via MCP.

<p>
  <a href="https://pypi.org/project/rebuttalflow/"><img alt="RebuttalFlow on PyPI" src="https://img.shields.io/pypi/v/rebuttalflow?style=flat-square"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-24624f?style=flat-square">
  <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-24624f?style=flat-square"></a>
</p>

<a href="#quickstart"><strong>Quickstart</strong></a> · <a href="#author-workflow">Features</a> · <a href="https://zhoujun-ye.github.io/RebuttalFlow/">Project page</a> · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/quickstart.md">Author guide</a> · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/README.zh-CN.md">中文</a>

</div>

[![Response desk with the original review, an evidence-linked draft and a revision request on the selected passage](https://raw.githubusercontent.com/Zhoujun-Ye/RebuttalFlow/main/website/public/response-desk.png)](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/website/public/response-desk.png)

<p align="center">
  <sub>Response desk with synthetic data · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/website/public/review-desk.png">After a rerun</a> · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/website/public/version-history.png">Compare versions</a></sub>
</p>

## Author workflow

| Stage | What you can do |
| --- | --- |
| **Prioritize** | Keep the original quotes. Group requests that one experiment could answer, rank the work and spot questions with no linked reply. |
| **Find evidence** | Link passages in the submitted PDF. Look up papers named by reviewers, check publication dates and record how your work differs. |
| **Resume** | Start a new session with a brief covering deadlines, character budgets, open questions and unresolved comments. |
| **Draft** | Edit Markdown beside the review and feedback. Preview equations and compare versions saved by you or an agent. |
| **Sync results** | Bind numbers and tables to CSV or JSON. After a rerun, refresh linked replies in one command, inspect the source and revisit flagged claims. |
| **Shorten** | Keep the full draft. Check a shorter version for missing locked facts, removed bindings and excess characters before saving. |
| **Get feedback** | Collect passage-level comments in one offline HTML file. An optional agent can critique the replies as a reviewer or area chair without seeing internal notes. |
| **Follow up** | Add questions without replacing earlier rounds. Check coverage, anonymity cues, formatting and consistency across replies, then export Markdown or a one-page TeX skeleton. |

### Two examples you can check

- **[Which replies changed after a rerun?](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/examples/lightweight_workspace_demo/README.md)** In the synthetic example, accuracy drops from **78.4% to 70.0%**, below the **72.6%** baseline. Run `rebuttal metric sync` to update R1 and R3 together. This change blocks export until you review both replies.
- **[Does the claim hold on every dataset?](https://zhoujun-ye.github.io/RebuttalFlow/#evidence-audit)** Compare an illustrative reply with the published Noise2Same results and find the row that contradicts it. [Case materials](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/examples/public_evidence_audit/README.md)

## Quickstart

Install the current repository with [uv](https://docs.astral.sh/uv/getting-started/installation/), Git and Python 3.11+. In a fresh private paper directory, put each review under a heading like `# R1` or `# R2` in `reviews.md`.

```sh
uv tool install git+https://github.com/Zhoujun-Ye/RebuttalFlow.git
rebuttal init reviews.md
rebuttal ui
```

Open the printed local URL, choose a reviewer and select **Write response**. No agent or API key is required for this path. The [PyPI release](https://pypi.org/project/rebuttalflow/) may lag behind the repository.

**Already have an OpenReview export?** Use the authorized JSON file instead of `reviews.md`, a public forum URL in quotes, or `-` for pasted reviews. Add `--pdf paper.pdf` at initialization to register a read-only submission.

**Want help analyzing the reviews?** Import preserves the original text; it does not split it into concerns. Add `--client codex`, `--client claude` or `--client cursor` to `init`. For an existing workspace, use `rebuttal setup codex --write` with your client name instead of reinitializing. Reopen the project and ask:

> Use RebuttalFlow to group the reviewers’ questions by the evidence needed. Quote each concern, show which comparisons we already have and flag missing results. Do not run experiments or submit.

## From first review to final reply

<p align="center">
  <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/assets/rebuttalflow-features.png">
    <img src="https://raw.githubusercontent.com/Zhoujun-Ye/RebuttalFlow/main/docs/assets/rebuttalflow-features.png" alt="RebuttalFlow end-to-end feature map: cross-session brief, question triage, CSV sync, compression checks, three-pane review desk, and offline advisor annotations" width="100%">
  </a>
  <br>
  <sub>Full workflow from initial reviews to final local export · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/assets/rebuttalflow-features.excalidraw">Editable Excalidraw source</a></sub>
</p>

<details>
<summary>Commands for each stage</summary>

```sh
rebuttal brief                                      # Resume a session
rebuttal map --coverage                             # Find questions without linked replies
rebuttal review plan R1                             # See quotes and evidence for R1
rebuttal recon run --offline                        # Extract reference candidates locally
rebuttal metric sync                                # Refresh bound values and tables
rebuttal review compress-check R1 --candidate short.md
rebuttal share                                      # Create an offline advisor pack
rebuttal feedback import advisor-comments.json
rebuttal review add-followup R1 note.txt
rebuttal check                                      # Inspect findings before export
rebuttal export                                     # Write local Markdown, never post
```

</details>

[CSV walkthrough and CLI guide](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/quickstart.md) · [All documentation](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/README.md) · [Contributing](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/CONTRIBUTING.md)

## Privacy and limits

New `.rebuttal/` and default `rebuttal-share/` directories ignore their contents in Git. This does **not** protect source files, client configuration, custom outputs, final exports or already tracked files. Check `git status` before committing.

The desk runs on loopback. Optional agents may send material to their providers; use only authorized data. Use `rebuttal recon run --offline` to avoid online citation lookups. Verify the evidence and the actual posting limits yourself. **Only the author submits.**
