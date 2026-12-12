<div align="center">

# RebuttalFlow

**Turn reviewer questions into a plan, then write replies you can back up.**

RebuttalFlow brings reviews, paper passages, experiment results and co-author feedback into one local workspace for OpenReview rebuttals.

Work independently or connect **Claude Code, Codex or Cursor** through MCP.

<p>
  <a href="https://pypi.org/project/rebuttalflow/"><img alt="RebuttalFlow on PyPI" src="https://img.shields.io/pypi/v/rebuttalflow?style=flat-square"></a>
  <img alt="Python 3.11+" src="https://img.shields.io/badge/Python-3.11%2B-24624f?style=flat-square">
  <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-24624f?style=flat-square"></a>
</p>

<a href="#quickstart"><strong>Quickstart</strong></a> · <a href="https://zhoujun-ye.github.io/RebuttalFlow/">Project page</a> · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/docs/quickstart.md">Author guide</a> · <a href="https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/README.zh-CN.md">中文</a>

</div>

## What can I do with RebuttalFlow?

| During rebuttal week | What you get |
| --- | --- |
| **Prioritize reviewer questions** | Keep each concern next to the original quote. Group overlapping requests, rank the work and see which questions still lack a linked answer. |
| **Find the evidence** | Point to a passage in the submitted PDF. Look up papers named by reviewers, inspect publication dates and record how the work compares. |
| **Resume in a new session** | Recover open questions, deadlines, character budgets and unresolved feedback without pasting yesterday’s chat. |
| **Write and compare drafts** | Read the review, edit Markdown and inspect feedback side by side. Preview equations and compare saved versions, including changes made by an agent. |
| **Update several replies at once** | Bind numbers and tables to CSV or JSON. After a rerun, sync linked drafts, inspect the source and revisit flagged claims. |
| **Shorten without losing the baseline** | Save the full answer first. Check a shorter version for missing locked facts, removed bindings and excess characters without overwriting the original. |
| **Get a second opinion** | Collect passage-level comments in one offline HTML file. An optional agent can critique the replies as a reviewer or area chair without seeing internal notes. |
| **Handle follow-ups and export** | Add new questions without replacing the first round. Check coverage, anonymity cues, formatting and cross-reply consistency, then export Markdown or a one-page TeX skeleton. |

## Inside the response desk

**Left:** the reviewer's words and linked paper passages. **Center:** your reply, evidence and character count. **Right:** comments on the exact text that needs work.

[![Response desk: retrieval fell below baseline and both R1 and R3 need review](https://raw.githubusercontent.com/Zhoujun-Ye/RebuttalFlow/main/website/public/review-desk.png)](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/website/public/review-desk.png)

*Synthetic example:* A rerun drops accuracy from **78.4% to 70.0%**, below the **72.6%** baseline. After `rebuttal metric sync`, R1 and R3 both show the new numbers. The large change blocks export until you review both replies. **You decide how the conclusion changes.**

[Reproduce this example](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/examples/lightweight_workspace_demo/README.md) · [Check a sample reply against published Noise2Same results](https://github.com/Zhoujun-Ye/RebuttalFlow/blob/main/examples/public_evidence_audit/README.md)

## Quickstart

For the editor and version history shown above, install the current repository with [uv](https://docs.astral.sh/uv/getting-started/installation/), Git and Python 3.11+. In a fresh private paper directory, put each review under a heading like `# R1` or `# R2` in `reviews.md`.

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
