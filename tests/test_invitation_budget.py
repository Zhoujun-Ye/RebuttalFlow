import json

import pytest
from typer.testing import CliRunner

from rebuttalflow.cli.main import app
from rebuttalflow.outer_loop.ingestion.openreview import message_limit


def form(name, field, limit):
    return {
        "id": "venue/-/" + name,
        "edit": {
            "note": {
                "content": {
                    field: {"value": {"param": {"maxLength": limit}}},
                    "title": {"value": {"param": {"maxLength": 1}}},
                }
            }
        },
    }


def test_separate_message_budgets(tmp_path):
    initial = form("Rebuttal", "rebuttal", 12)
    followup = form("Official_Comment", "comment", 3)
    forms = {"invitations": [initial, followup, form("Public_Comment", "comment", 100)]}
    (tmp_path / "forms.json").write_text(json.dumps(forms))
    (tmp_path / "post.md").write_text("abc\n")
    cli = CliRunner()
    root = ["--project-dir", str(tmp_path)]
    result = cli.invoke(
        app,
        [
            *root,
            "init",
            "--initial-invitation",
            initial["id"],
            "--invitation-export",
            "forms.json",
        ],
    )
    assert result.exit_code == 0, result.output
    from rebuttalflow.controller.project import Project

    assert Project(tmp_path).config().char_limit == 12
    for record, field, code in [(initial, "rebuttal", 0), (followup, "comment", 1)]:
        result = cli.invoke(
            app,
            [
                *root,
                "review",
                "check-message",
                "post.md",
                record["id"],
                field,
                "--invitation-export",
                "forms.json",
            ],
        )
        assert result.exit_code == code and json.loads(result.stdout)["used"] == 4
    with pytest.raises(ValueError):
        message_limit("venue/-/Public_Comment", "comment", forms)
    with pytest.raises(ValueError):
        message_limit("other/-/Official_Comment", "comment", forms)
