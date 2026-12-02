import hashlib
from functools import cache
from typing import Any

from rebuttalflow.controller.battle_map import drafted_targets
from rebuttalflow.controller.project import Project, Projection
from rebuttalflow.outer_loop.drafting.render import TOKEN, render
from rebuttalflow.outer_loop.linters.anonymity import anonymity
from rebuttalflow.outer_loop.linters.consistency import conflicts
from rebuttalflow.outer_loop.linters.openreview_syntax import has_external_link, syntax
from rebuttalflow.outer_loop.linters.squeezer import squeeze


def check(
    p: Project,
    target: str | None = None,
    candidate: str | None = None,
    *,
    state: Projection | None = None,
    no_external_links: bool = False,
) -> dict[str, Any]:
    s, c = state or p.read(), p.config()
    if candidate is not None:
        if not target or target not in s.drafts:
            raise ValueError("Select an existing target for squeeze verification")
        base = s.drafts[target]
        report = squeeze(
            base,
            candidate,
            s.metrics,
            c.common_char_limit if target == "common" else c.char_limit,
        )
        text, ids, count = render(candidate, s.metrics)
        preview = base.model_copy(
            update={
                "template_text": candidate,
                "rendered_text": text,
                "bound_metric_ids": ids,
                "char_count": count,
            }
        )
        # Run the normal target checks against a tentative replacement, without saving it.
        s = s.model_copy(update={"drafts": {**s.drafts, target: preview}})
    else:
        report = None
    findings = []

    @cache
    def source_digest(path: str) -> str:
        try:
            with p.source(path).open("rb") as stream:
                return hashlib.file_digest(stream, "sha256").hexdigest()
        except (OSError, ValueError):
            return ""

    def flag(t: str, code: str, message: str) -> None:
        findings.append(
            {
                "target": t,
                "code": code,
                "message": message,
                "severity": "warning"
                if code in {"self_reference", "math_underscore", "inconsistent"}
                or (candidate is not None and code == "stale")
                else "error",
            }
        )

    if not s.drafts or target and target not in s.drafts:
        flag(target or "workspace", "missing_draft", "No saved response.")
    covered = drafted_targets(s)
    for note in s.followups.values():
        draft = s.drafts.get(note.reviewer_id)
        if target in {None, note.reviewer_id} and (
            not draft or note.note_id not in draft.reviewed_followups
        ):
            flag(
                note.reviewer_id,
                "new_followup",
                "Review follow-up before exporting: " + note.note_id,
            )
    for i in s.issues.values():
        if (
            i.status != "deferred"
            and i.id not in covered
            and target in {None, i.reviewer_id}
        ):
            flag(i.reviewer_id, "uncovered", i.id)
    for k, d in s.drafts.items():
        if target and k != target:
            continue
        if not d.rendered_text.strip():
            flag(k, "missing_draft", "Response is empty.")
        result = squeeze(
            d,
            d.template_text,
            s.metrics,
            c.common_char_limit if k == "common" else c.char_limit,
        )
        if result["delta"]:
            flag(k, "char_limit", f"Over by {result['delta']} UTF-16 units")
        for span in result["missing_locked_spans"]:
            flag(k, "locked_span", span)
        for reason in d.stale_reasons:
            flag(k, "stale", reason)
        if (
            d.bound_metric_ids
            and render(d.template_text, s.metrics)[0] != d.rendered_text
        ):
            flag(
                k,
                "binding_mismatch",
                "Saved reply does not match its current metric bindings.",
            )
        for code, msg in [*syntax(d.rendered_text), *anonymity(d.rendered_text, c)]:
            flag(k, code, msg)
        if no_external_links and has_external_link(d.rendered_text):
            flag(k, "external_link", "Replace the external link with a text citation.")
        for key in d.bound_metric_ids:
            m = s.metrics.get(key)
            if m and source_digest(m.source_path) != m.source_sha256:
                flag(k, "unsynced_metric", "Run metric sync: " + key)
    for owner, msg in conflicts(s):
        if target in {None, owner}:
            flag(owner, "inconsistent", msg)
    passed = not any(f["severity"] == "error" for f in findings)
    if report is not None and candidate is not None:
        return {
            **report,
            "passed": passed and report["passed"],
            "findings": findings,
            "base_version": base.version,
            "saved_chars": base.char_count,
            "chars_saved": base.char_count - report["current_chars"],
            "removed_bindings": [
                token
                for token in dict.fromkeys(
                    m[0] for m in TOKEN.finditer(base.template_text)
                )
                if token not in candidate
            ],
            "issues_to_recheck": base.issue_ids,
        }
    return {
        "passed": passed,
        "findings": findings,
    }
