"""Serve the synthetic browser-test workspace with a deterministic editor."""

import json
import sys
from pathlib import Path
from typing import Any
from unittest.mock import patch

import yaml

from rebuttalflow.cli.main import app


def edit(
    _role: str, _prompt: str, context: dict[str, Any], *_args: Any, **_kwargs: Any
) -> str:
    source = context["selection"]
    return json.dumps(
        {"replacement": source.replace("The loss", "Our loss").replace("{2}", "{3}")}
    )


if __name__ == "__main__":
    root = Path(sys.argv[1])
    path = root / ".rebuttal/config.yaml"
    config = yaml.safe_load(path.read_text())
    config["default_agent"] = "claude"
    path.write_text(yaml.safe_dump(config))
    with patch("rebuttalflow.adapters.claude_json.request", edit):
        app(
            args=[
                "--project-dir",
                str(root),
                "ui",
                "--port",
                "0",
                "--enable-agent-bridge",
            ]
        )
