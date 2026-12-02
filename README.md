# RebuttalFlow

**A shared local workspace for paper authors and coding agents. Connect each reviewer question to the evidence that supports, or limits, the answer.**

[中文](README.zh-CN.md) · [Try it locally](#try-it-locally) · [CLI guide](docs/cli-guide.md) · [Author guide](docs/author-response-guide.md)

When a rerun falls from 78.4% to 70.0%, below a 72.6% baseline, changing the numbers is not enough. Two replies cite the same experiment; both conclusions need another read. RebuttalFlow refreshes their values and tables and flags the affected drafts for the author. This [reproducible example](examples/lightweight_workspace_demo/README.md#replay-a-changed-experiment) uses synthetic data, not a paper result.

![Recorded workflow: restore a brief, triage evidence, sync a table, check a draft and import advisor feedback](docs/assets/review-walkthrough.gif)

**Three links connect the first review to the final reply:**

| Link | What the package preserves |
| --- | --- |
| **Review → next action** | A cross-session brief restores open questions and deadlines. Citation recon collects named papers for verification. A priority map groups overlapping concerns so authors can decide which comparison to run next. |
| **Result → qualified answer** | Bind CSV or JSON cells and tables across replies. Save the full comparison, including controls and exceptions, then check a shorter candidate against locked facts, anonymity, syntax, coverage and the individual posting limit without overwriting the full draft. |
| **Draft → independent review** | Inspect reviews and replies side by side. An advisor annotates passages in a standalone offline HTML file; the author imports the comments. A separate blind-review packet omits internal notes. The author submits the final local Markdown or TeX export. |

[Feature diagram](docs/assets/rebuttalflow-features.png) · [Editable source](docs/assets/rebuttalflow-features.excalidraw) · [Download the public advisor pack](website/public/review-demo.html) (illustrative replies, not the paper authors’ rebuttal)

## Try it locally

From the repository root, with Python 3.11+ and `uv`, run the following. No paper, OpenReview account or model key is needed. New checkout? Run `git clone https://github.com/Zhoujun-Ye/RebuttalFlow.git`, then `cd RebuttalFlow` first.

```sh
uv tool install --from . rebuttalflow
demo=$(mktemp -d)
uv run --no-project --with . python examples/lightweight_workspace_demo/run.py --output "$demo"
rebuttal --project-dir "$demo" ui
```

Open the printed localhost URL and select **R1** to inspect the reply and its bound table.

## Start your own rebuttal

In a fresh paper directory, put your reviews in `reviews.md` with headings such as `# R1` and `# R2`. Then run:

```sh
rebuttal init reviews.md --client codex
```

Open the paper directory in the client; the first brief should list your reviewers. For Claude Code, replace `codex` with `claude`. Trust the paper directory and approve the local MCP tools when prompted.

Reopen Codex there and ask: “Read the reviews, split their questions and link my results. Show R1's response plan, then draft a numbered reply with the matched baseline and measured result for each empirical question. Save the full evidence draft first; only then shorten it to the posting limit. Do not submit.” Inspect the same evidence with `rebuttal review plan R1`. For a private forum use a local export; append later questions with `rebuttal review add-followup R1 note.txt` without reinitializing.

RebuttalFlow runs locally as a CLI and review desk even without an agent. `setup` adds project-local MCP configuration and a Skill; it does not change global client settings. Set your venue's actual character limits, deadline, submission date, and forbidden terms in `.rebuttal/config.yaml`. Online recon sends citation queries to public services; use offline mode when needed.

**Next session:** ask for the brief. After an experiment, run `rebuttal metric sync` and reread the affected conclusions. During discussion, `rebuttal review thread R1 forum.json` reads the matching author and reviewer replies from an authorized local export. This does not post or import anything.

See [Contributing](CONTRIBUTING.md) for development and verification. The installed package needs no Node runtime, database or embedded model key.
