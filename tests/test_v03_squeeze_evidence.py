from rebuttalflow.models.response import LockedSpan
from rebuttalflow.orchestrator.native import WorkspaceTools


def test_full_draft_then_read_only_compression(project, tmp_path):
    from rebuttalflow.outer_loop.drafting.export import export_replies

    t = WorkspaceTools(project)
    (tmp_path / "acc.json").write_text('{"ours": 76, "baseline": 74}')
    t.bind_metric("acc", "acc.json", [])
    ours, base = "{{metric:acc.ours}}", "{{metric:acc.baseline}}"
    short = f"Matched budget: {ours}% vs {base}%. No short-input test."
    draft = t.save_draft(
        "common",
        "Extra background. " * 310 + short,
        locked_spans=[LockedSpan(id="scope", text="No short-input test.")],
    )["draft"]
    assert draft.char_count > 5000 and not t.check_preflight()["passed"]
    history = project.workspace.log.read_bytes()
    dropped = t.check_preflight("common", short.replace(base, "74"))
    assert dropped["removed_bindings"] == [base]
    leak = t.check_preflight("common", short + " See /Users/example/run.")
    assert not leak["passed"] and "local_path" in {f["code"] for f in leak["findings"]}
    assert not t.check_preflight("common", short.replace("No short-input test.", ""))[
        "passed"
    ]
    accepted = t.check_preflight("common", short)
    assert accepted["passed"] and accepted["saved_chars"] == draft.char_count
    assert accepted["chars_saved"] == draft.char_count - accepted["current_chars"]
    assert project.workspace.log.read_bytes() == history
    t.save_draft("common", short, expected_version=accepted["base_version"])
    export_replies(project, tmp_path / "export", "openreview")
    assert (
        tmp_path / "export/common.md"
    ).read_text() == "Matched budget: 76% vs 74%. No short-input test."


def test_squeeze_keeps_the_live_source_of_a_locked_number(project, tmp_path):
    tools = WorkspaceTools(project)
    (tmp_path / "scores.json").write_text('{"gain": 1.25}', encoding="utf-8")
    tools.bind_metric("M1", "scores.json", [])
    binding = "{{metric:M1.gain:.2f}}"
    tools.save_draft(
        "common",
        f"We measured a gain of {binding} on the matched split.",
        locked_spans=[
            LockedSpan(id="gain", text=binding),
            LockedSpan(id="scope", text="matched split"),
        ],
    )
    history = project.workspace.log.read_bytes()
    copied = tools.check_preflight("common", "Gain 1.25 on the matched split.")
    assert not copied["passed"] and copied["missing_locked_spans"] == [binding]
    shorter = tools.check_preflight("common", f"Gain {binding} on the matched split.")
    assert shorter["passed"] and shorter["missing_locked_spans"] == []
    assert project.workspace.log.read_bytes() == history


def test_squeeze_keeps_a_locked_table_binding_and_reports_unresolved_tokens(
    project, tmp_path
):
    tools = WorkspaceTools(project)
    (tmp_path / "scores.json").write_text('{"gain": 1.25}', encoding="utf-8")
    tools.bind_metric("M1", "scores.json", [])
    binding = "{{table:M1}}"
    draft = tools.save_draft(
        "common", binding, locked_spans=[LockedSpan(id="table", text=binding)]
    )
    assert not tools.check_preflight("common", draft["draft"].rendered_text)["passed"]
    candidate = binding + "\n\n{{metric:M1.unknown}} and {{table:M2}}"
    report = tools.check_preflight("common", candidate)
    assert not report["passed"]
    assert report["missing_locked_spans"] == []
    assert report["unresolved_bindings"] == ["{{metric:M1.unknown}}", "{{table:M2}}"]
    assert tools.check_preflight()["passed"]
