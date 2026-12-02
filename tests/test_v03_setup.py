import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from rebuttalflow.cli.onboarding import setup


def test_uvx_registry_install_gets_a_version_pinned_mcp_launcher(tmp_path, monkeypatch):
    uv = tmp_path / "uv"
    uv.touch()
    monkeypatch.setenv("UV", str(uv))
    dist = SimpleNamespace(version="0.3.0", read_text=lambda name: None)
    monkeypatch.setattr("rebuttalflow.cli.onboarding.distribution", lambda name: dist)
    info = setup(tmp_path, "claude", False)
    server = json.loads(info["snippet"])["mcpServers"]["rebuttalflow"]
    assert server == {
        "command": str(uv),
        "args": [
            "tool",
            "run",
            "rebuttalflow@0.3.0",
            "--project-dir",
            str(tmp_path),
            "mcp",
            "serve",
        ],
    }
    dist.read_text = lambda name: '{"url":"file:///local/development"}'
    local = setup(tmp_path, "claude", False)
    assert json.loads(local["snippet"])["mcpServers"]["rebuttalflow"]["command"] != str(
        uv
    )


@pytest.mark.parametrize("client", ["codex", "claude", "cursor"])
def test_project_local_setup(tmp_path, client):
    info = setup(tmp_path, client, False)
    assert not list(tmp_path.iterdir())
    setup(tmp_path, client, True)
    setup(tmp_path, client, True)
    assert "rebuttal_brief" in Path(info["skill"]).read_text()
    path = Path(info["config"])
    path.write_text("unrelated")
    with pytest.raises(ValueError):
        setup(tmp_path, client, True)
    assert path.read_text() == "unrelated"
