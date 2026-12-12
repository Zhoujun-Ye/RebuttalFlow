"""Trusted local browser companion. No arbitrary file, command, approval or publish API."""

import json
from collections import Counter
from concurrent.futures import Future, ThreadPoolExecutor
from datetime import UTC, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib.resources import files
from pathlib import Path
from threading import Lock
from typing import Any, cast
from uuid import uuid4

from pydantic import BaseModel, Field
from pydantic_core import to_jsonable_python

from rebuttalflow.cli.onboarding import FIRST_PROMPT
from rebuttalflow.controller.battle_map import coverage_rows
from rebuttalflow.controller.metrics import save
from rebuttalflow.controller.project import Project, Projection, StateError
from rebuttalflow.models.workspace import scale_spec
from rebuttalflow.orchestrator.blind import suggest
from rebuttalflow.orchestrator.native import WorkspaceTools
from rebuttalflow.outer_loop.drafting.render import TOKEN, render, rendered_diff
from rebuttalflow.outer_loop.drafting.share_html import metric_preview, preview
from rebuttalflow.outer_loop.linters import check
from rebuttalflow.outer_loop.linters.squeezer import missing_locked_spans

ASSETS = {
    "": ("index.html", "text/html; charset=utf-8"),
    "inspector.css": ("inspector.css", "text/css"),
    "inspector.js": ("inspector.js", "text/javascript"),
    "mark.svg": ("mark.svg", "image/svg+xml"),
    "icons.svg": ("icons.svg", "image/svg+xml"),
}
CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"


class Selection(BaseModel, extra="forbid"):
    target: str
    selected_text: str = Field(min_length=1, max_length=32000)
    instruction: str = Field(min_length=1, max_length=4000)


class AuthorEdit(BaseModel, extra="forbid", strict=True):
    target: str
    template: str
    revision: int
    issue_ids: list[str] | None = None
    reviewed: bool = False


def _edit(
    p: Project, state: Projection, edit: AuthorEdit, *, commit: bool
) -> dict[str, Any]:
    if state.event_count != edit.revision:
        raise ValueError("Workspace changed. Refresh and compare before saving.")
    target, text = edit.target, edit.template
    draft = state.drafts.get(target)
    if target != "common" and not (
        state.review and any(r.reviewer_id == target for r in state.review.reviewers)
    ):
        raise ValueError("Unknown draft target")
    rendered, _, chars = render(text, state.metrics)
    if not rendered.strip():
        raise ValueError("Enter a response before saving.")
    if TOKEN.search(rendered):
        raise ValueError(
            "Found an unresolved metric binding. Check the metric ID and field."
        )
    if draft:
        if missing_locked_spans(draft, text, rendered, state.metrics):
            raise ValueError("Keep the locked facts in your response.")

        def tokens(template: str) -> Counter[str]:
            return Counter(m[0] for m in TOKEN.finditer(template))

        if tokens(draft.template_text) - tokens(text):
            raise ValueError("Keep all bound metric and table placeholders.")
    pending = any(
        note.reviewer_id == target
        and (not draft or note.note_id not in draft.reviewed_followups)
        for note in state.followups.values()
    )
    if commit:
        if (pending or (draft and draft.stale_reasons)) and not edit.reviewed:
            raise ValueError("Review changed evidence and follow-ups before saving.")
        saved = save(
            p,
            render,
            target,
            text,
            edit.issue_ids,
            None,
            expected_revision=edit.revision,
        )
        return {"version": saved.version}
    return {
        "chars": chars,
        "diff": rendered_diff(draft.rendered_text if draft else "", rendered),
    }


class Inspector(ThreadingHTTPServer):
    def __init__(self, project: Project, port: int, enable_agent_bridge: bool = False):
        self.project = project
        self.bridge = enable_agent_bridge
        self.jobs: dict[str, tuple[Selection, int, Future[str]]] = {}
        self.mutex = Lock()
        self.pool = ThreadPoolExecutor(max_workers=1)
        project.config()
        super().__init__(("127.0.0.1", port), Handler)
        self.authority = f"127.0.0.1:{self.server_port}"
        self.origin = "http://" + self.authority

    def server_close(self) -> None:
        super().server_close()
        self.pool.shutdown(wait=True, cancel_futures=True)


class Handler(BaseHTTPRequestHandler):
    @property
    def host(self) -> Inspector:
        return cast(Inspector, self.server)

    def log_message(self, format: str, *args: Any) -> None:
        pass  # Do not log private paper data.

    def reply(self, code: int, data: Any, kind: str = "application/json") -> None:
        body = (
            data
            if isinstance(data, bytes)
            else json.dumps(to_jsonable_python(data), ensure_ascii=False).encode()
        )
        self.send_response(code)
        for k, v in {
            "Content-Type": kind,
            "Content-Length": str(len(body)),
            "Cache-Control": "no-store",
            "Content-Security-Policy": CSP,
            "Referrer-Policy": "no-referrer",
            "X-Frame-Options": "DENY",
            "X-Content-Type-Options": "nosniff",
        }.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def allowed(self, write: bool) -> bool:
        origins = self.headers.get_all("Origin")
        if (
            self.headers.get_all("Host") != [self.host.authority]
            or (origins != [self.host.origin] and (write or origins is not None))
            or self.headers.get("Sec-Fetch-Site") == "cross-site"
            and (write or self.path != "/")
        ):
            self.reply(403, {"error": "Expected same-origin loopback request"})
            return False
        return True

    def do_GET(self) -> None:
        if not self.allowed(False):
            return
        if self.path == "/api/workspace":
            try:
                p = self.host.project
                state = p.read()
                cfg = p.config()
                scales = (
                    state.review.scales if state.review and state.review.scales else cfg
                )
                self.reply(
                    200,
                    {
                        "project_name": cfg.project_name,
                        "venue": cfg.venue,
                        "bridge": self.host.bridge,
                        "has_pdf": bool(cfg.frozen_pdf_path),
                        "limits": {
                            "review": cfg.char_limit,
                            "common": cfg.common_char_limit,
                        },
                        "state": state,
                        "coverage": coverage_rows(state),
                        "first_prompt": FIRST_PROMPT,
                        "scores": {
                            r.reviewer_id: [
                                scale_spec(scales.rating_scale).display(
                                    r.rating, r.raw_rating
                                ),
                                scale_spec(scales.confidence_scale).display(
                                    r.confidence, r.raw_confidence
                                ),
                            ]
                            for r in state.review.reviewers
                        }
                        if state.review
                        else {},
                        "html": {
                            k: metric_preview(d, state.metrics)
                            for k, d in state.drafts.items()
                        },
                        "review_html": {
                            r.reviewer_id: preview(r.raw_text)
                            for r in (state.review.reviewers if state.review else ())
                        },
                        "quote_html": {
                            k: preview(i.original_quote)
                            for k, i in state.issues.items()
                        },
                        "followup_html": {
                            k: preview(f.raw_text) for k, f in state.followups.items()
                        },
                        "preflight": check(p, state=state),
                    },
                )
            except (StateError, OSError, ValueError):
                self.reply(
                    409, {"error": "Check the workspace using rebuttal state rebuild"}
                )
        elif self.path == "/api/frozen-pdf":
            p = self.host.project
            name = p.config().frozen_pdf_path
            try:
                if not name or Path(name).suffix.lower() != ".pdf":
                    raise ValueError("No PDF")
                with p.source(name).open("rb") as pdf:
                    if pdf.read(5) != b"%PDF-":
                        raise ValueError("Not PDF")
                    pdf.seek(0)
                    self.send_response(200)
                    for k, v in {
                        "Content-Type": "application/pdf",
                        "Cache-Control": "no-store",
                        "X-Content-Type-Options": "nosniff",
                        "Content-Security-Policy": "default-src 'none'; frame-ancestors 'self'; base-uri 'none'",
                        "X-Frame-Options": "SAMEORIGIN",
                    }.items():
                        self.send_header(k, v)
                    self.end_headers()
                    while chunk := pdf.read(65536):
                        self.wfile.write(chunk)
            except (OSError, ValueError):
                self.reply(404, {"error": "Frozen PDF unavailable"})
        elif self.path.startswith("/api/job/"):
            job = self.host.jobs.get(self.path.removeprefix("/api/job/"))
            if not self.host.bridge or job is None:
                self.reply(404, {"error": "Unknown suggestion"})
            elif not job[2].done():
                self.reply(200, {"status": "pending"})
            else:
                try:
                    self.reply(
                        200,
                        {
                            "status": "ready",
                            "before": job[0].selected_text,
                            "after": job[2].result(),
                        },
                    )
                except (ValueError, OSError, RuntimeError):
                    self.reply(
                        409, {"error": "Agent unavailable or returned invalid output"}
                    )
        elif self.path in {"/katex.min.js", "/math.js"}:
            asset = files("rebuttalflow.outer_loop.drafting").joinpath(
                "assets", self.path[1:]
            )
            self.reply(200, asset.read_bytes(), "text/javascript")
        elif self.path.startswith("/") and self.path[1:] in ASSETS:
            name, kind = ASSETS[self.path[1:]]
            self.reply(
                200,
                files("rebuttalflow.cli")
                .joinpath("inspector_assets", name)
                .read_bytes(),
                kind,
            )
        else:
            self.reply(404, {"error": "Unknown resource"})

    def do_POST(self) -> None:
        if not self.allowed(True):
            return
        agent_routes = {"/api/suggest", "/api/accept"}
        if self.path not in {
            "/api/queue",
            "/api/preview",
            "/api/save",
            "/api/diff",
            *agent_routes,
        }:
            self.reply(404, {"error": "Unknown resource"})
            return
        if self.path in agent_routes and not self.host.bridge:
            self.reply(403, {"error": "Agent bridge disabled"})
            return
        if self.headers.get_content_type() != "application/json" or self.headers.get(
            "Transfer-Encoding"
        ):
            self.reply(415, {"error": "Expected JSON"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 65536:
                raise ValueError("Invalid request size")
            body = json.loads(self.rfile.read(length))
            p = self.host.project
            if self.path in {"/api/preview", "/api/save"}:
                self.reply(
                    200,
                    _edit(
                        p,
                        p.read(),
                        AuthorEdit.model_validate(body),
                        commit=self.path == "/api/save",
                    ),
                )
            elif self.path == "/api/diff":
                history = p.draft_history(body["target"])
                last = history[-1]
                previous = history[-2] if len(history) > 1 else None
                self.reply(
                    200,
                    {
                        "before": previous.version if previous else 0,
                        "after": last.version,
                        "diff": rendered_diff(
                            previous.rendered_text if previous else "",
                            last.rendered_text,
                        ),
                    },
                )
            elif self.path == "/api/accept":
                job = self.host.jobs.get(body["job_id"])
                if not job or not job[2].done():
                    raise ValueError("Suggestion not ready")
                selection, version, future = job
                state = p.read()
                d = state.drafts[selection.target]
                if d.version != version:
                    raise ValueError("Draft changed")
                edit = d.template_text.replace(
                    selection.selected_text, future.result(), 1
                )
                _edit(
                    p,
                    state,
                    AuthorEdit(
                        target=d.target, template=edit, revision=state.event_count
                    ),
                    commit=True,
                )
                self.host.jobs.pop(body["job_id"], None)
                self.reply(200, {"accepted": True})
            else:
                selection = Selection.model_validate(body)
                d = p.read().drafts[selection.target]
                if self.path == "/api/queue":
                    WorkspaceTools(p).manage_feedback(
                        "queue",
                        {
                            "comments": [
                                {
                                    **selection.model_dump(),
                                    "author": "Author",
                                    "comment_id": "Q" + uuid4().hex,
                                    "created_at": datetime.now(UTC),
                                }
                            ]
                        },
                    )
                    self.reply(200, {"queued": True})
                    return
                agent = p.config().default_agent
                if agent == "none":
                    raise ValueError("Set default_agent in config.yaml first")
                if any(
                    text.count(selection.selected_text) != 1
                    for text in (d.rendered_text, d.template_text)
                ):
                    raise ValueError(
                        "Select a unique passage matching the current Markdown outside metric bindings, or queue feedback"
                    )
                with self.host.mutex:
                    if any(not j[2].done() for j in self.host.jobs.values()):
                        raise ValueError("Another suggestion is running")
                    if len(self.host.jobs) >= 16:
                        self.host.jobs.pop(next(iter(self.host.jobs)))
                    key = uuid4().hex
                    self.host.jobs[key] = (
                        selection,
                        d.version,
                        self.host.pool.submit(
                            suggest,
                            agent,
                            selection.selected_text,
                            selection.instruction,
                        ),
                    )
                self.reply(202, {"job_id": key})
        except (KeyError, ValueError, OSError, TypeError, StateError) as exc:
            self.reply(400, {"error": str(exc)[:300]})


def run(project: Project, port: int, enable_agent_bridge: bool = False) -> None:
    with Inspector(project, port, enable_agent_bridge) as server:
        print("RebuttalFlow: " + server.origin, flush=True)
        server.serve_forever()
