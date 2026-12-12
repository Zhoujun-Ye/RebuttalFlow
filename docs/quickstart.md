# From reviews to checked replies

Use a fresh private directory for each paper. Keep the submission PDF and experiment outputs inside it, outside `.rebuttal/`. These instructions describe the checkout. For the released CLI use `uvx rebuttalflow` instead of `rebuttal`; from a checkout use `uv run rebuttal --project-dir /path/to/paper`.

## Import once

Choose one input. A local file does not require OpenReview credentials.

```sh
rebuttal init reviews.md --pdf paper.pdf --client codex
rebuttal init notes.json
rebuttal init 'https://openreview.net/forum?id=FORUM_ID'
rebuttal init -
```

Replace the forum ID for a public paper. For restricted reviews prefer an authorized local API v2 export. Only explicit `--author-access` uses `OPENREVIEW_TOKEN` for a read-only request. For Markdown or pasted text use headings like these, ending pasted input with EOF:

```md
# R1
Did retrieval improve accuracy?
# R3
What was the matched baseline?
```

Set the actual limits with `--char-limit` and `--common-char-limit` or edit `.rebuttal/config.yaml`. A preset is not a verified posting rule. Check the current venue's form, deadline and AI policy.

## Start a reply

Run `rebuttal ui` and open the printed loopback URL. Select a reviewer and write a Markdown draft. Without an agent, you can edit, bind values, check and export; raw reviews do not automatically turn into structured issues.

For structured triage, reopen the paper folder in Codex, Claude Code or Cursor after project setup. For existing workspaces use `rebuttal setup codex --write` (or `claude` / `cursor`) instead of initializing again. Confirm client permissions normally. Only provide material permitted for that service.

> Record each concern with its original quote. Group shared comparisons, inspect the paper and list missing evidence. Show the plan before drafting. Do not run experiments or submit.

Use `rebuttal brief` to resume, `rebuttal review plan R1` for evidence pointers and `rebuttal map --coverage` to find unlinked concerns. Checkboxes record your judgment about which questions a draft addresses; a link is not proof.

## Recheck a rerun

Try this synthetic example with a local `retrieval.csv`:

```csv
condition,accuracy
baseline,72.6
retrieval,78.4
```

Run `rebuttal metric bind M1 retrieval.csv`. In both replies, use this Markdown:

```md
Retrieval scored {{metric:M1.retrieval_accuracy}}% versus {{metric:M1.baseline_accuracy}}% without retrieval.

{{table:M1}}
```

Change 78.4 to 70.0 in the CSV. Run `rebuttal metric sync`, then `rebuttal check`. The values change in both saved replies. A large shift triggers review; the software does not infer the scientific meaning of an arbitrary comparison. Inspect the source and compare saved versions. Review each affected conclusion, keep the bindings and save again. Sync is explicit, not a background watcher.

## Review and export

- Save a full comparison first. For a shorter template use `rebuttal review compress-check R1 --candidate short.md`. Compare the direction, baseline, units and limitations yourself.
- `rebuttal share --target R1` writes an offline HTML pack to `rebuttal-share/review-pack.html`. Share it only with authorized readers. Import their downloaded file with `rebuttal feedback import advisor-comments.json`. For another pack, choose a new private path with `--out`.
- `rebuttal review add-followup R1 note.txt` appends a new question without altering the original. Revisit the reply before exporting.
- Run `rebuttal check`, then `rebuttal export --format openreview` for local Markdown. Verify the actual posting form and submit personally. No command posts a reply.

New workspaces and the default pack directory ignore their contents in Git. This does not cover existing tracked files, source inputs, client configuration, received comments or final exports. Check `git status` before committing. The local desk does not start an agent by default; online citation lookups are separate (`rebuttal recon run --offline` avoids them).
