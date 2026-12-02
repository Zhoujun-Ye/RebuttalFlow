import json

from typer.testing import CliRunner

from rebuttalflow.cli.main import app
from rebuttalflow.controller.project import Project
from rebuttalflow.mcp.server import handle
from rebuttalflow.orchestrator.native import WorkspaceTools


def test_cli_and_mcp_show_the_same_scoped_evidence(tmp_path):
    (tmp_path / "reviews.md").write_text("# R1\nMatched cost?\n# R2\nOther concern.")
    runner = CliRunner()
    args = ["--project-dir", str(tmp_path)]
    assert runner.invoke(app, [*args, "init", "reviews.md"]).exit_code == 0
    p = Project(tmp_path)
    t = WorkspaceTools(p)
    t.upsert_issues(
        [
            {
                "id": "cost",
                "reviewer_id": "R1",
                "original_quote": "Matched cost?",
                "action_type": "experiment",
                "summary": "Compare at equal cost",
            }
        ]
    )

    def plan():
        result = runner.invoke(app, [*args, "review", "plan", "R1"])
        assert result.exit_code == 0, result.output
        return json.loads(result.stdout)

    assert not plan()["issues"][0]["metrics"]
    (tmp_path / "matched.csv").write_text("method,score\nbase,3\nnew,2\n")
    t.bind_metric("matched", "matched.csv", ["cost"], claim_direction="weakens")
    log = p.workspace.log.read_bytes()
    row = plan()["issues"][0]
    assert row["original_quote"] == "Matched cost?"
    assert row["metrics"] == [
        {"id": "matched", "source": "matched.csv", "direction": "weakens"}
    ]
    rpc = handle(
        p,
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {
                "name": "get_context",
                "arguments": {"kind": "response_plan", "id": "R1"},
            },
        },
    )
    assert json.loads(rpc["result"]["content"][0]["text"]) == plan()
    assert not t.get_context("response_plan", "R2")["issues"]
    assert runner.invoke(app, [*args, "review", "plan", "R9"]).exit_code == 2
    assert p.workspace.log.read_bytes() == log
