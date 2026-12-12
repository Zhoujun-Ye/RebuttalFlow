import subprocess

from typer.testing import CliRunner

from rebuttalflow.cli.main import app
from rebuttalflow.controller.project import Project
from rebuttalflow.orchestrator.native import WorkspaceTools


def test_first_review_hand_off_and_private_defaults(tmp_path):
    cli = CliRunner()
    args = ["--project-dir", str(tmp_path)]
    reviews = tmp_path / "reviews.md"
    reviews.write_text("# R1\nUnique private review\n# R2\nSecond question")
    ignore = tmp_path / ".gitignore"
    ignore.write_text("*.local\n")
    result = cli.invoke(app, [*args, "init", reviews.name, "--client", "codex"])
    assert result.exit_code == 0, result.output
    assert "2 reviews" in result.stdout and "R1, R2" in result.stdout
    assert "Unique private" not in result.stdout
    assert "Use RebuttalFlow" in result.stdout and "not verified" in result.stdout
    brief = cli.invoke(app, [*args, "brief"]).stdout
    assert "triage" in brief and "next: preflight" not in brief
    assert "ready:0/0" not in brief
    assert "triage" in cli.invoke(app, [*args, "review", "plan", "R1"]).output
    WorkspaceTools(Project(tmp_path)).save_draft("common", "Private draft")
    shared = cli.invoke(app, [*args, "share"])
    assert shared.exit_code == 0, shared.output
    assert (tmp_path / "rebuttal-share/review-pack.html").is_file()
    assert ignore.read_text() == "*.local\n"
    subprocess.run(["git", "init", "-q", str(tmp_path)], check=True)
    files = subprocess.check_output(
        ["git", "ls-files", "--others", "--exclude-standard"], cwd=tmp_path, text=True
    ).splitlines()
    assert "reviews.md" in files
    assert not any(f.startswith((".rebuttal/", "rebuttal-share/")) for f in files)


def test_private_share_refuses_existing_unprotected_directory(project):
    root = project.workspace.project_dir
    folder = root / "rebuttal-share"
    folder.mkdir()
    (folder / ".gitignore").write_text("*.tmp\n")
    cli = CliRunner()
    args = ["--project-dir", str(root), "share"]
    assert cli.invoke(app, args).exit_code != 0
    assert not (folder / "review-pack.html").exists()
    assert (folder / ".gitignore").read_text() == "*.tmp\n"
    result = cli.invoke(app, [*args, "--out", "my-pack.html"])
    assert result.exit_code == 0 and (root / "my-pack.html").is_file()
