import json
import os
import sys
from datetime import date, datetime
from pathlib import Path
from typing import Annotated, Any, Literal

import typer
import yaml
from pydantic_core import to_jsonable_python
from typer._click.core import Context
from typer.core import TyperGroup

from rebuttalflow.cli.inspector import run as serve_ui
from rebuttalflow.cli.onboarding import FIRST_PROMPT, Client
from rebuttalflow.cli.onboarding import setup as install
from rebuttalflow.controller.metrics import binding_impact
from rebuttalflow.controller.project import Project, StateError
from rebuttalflow.mcp.server import serve
from rebuttalflow.models.metric import Direction
from rebuttalflow.models.workspace import PRESETS, ReviewScales, Venue, WorkspaceConfig
from rebuttalflow.orchestrator.blind import Agent, run_blind
from rebuttalflow.orchestrator.native import WorkspaceTools
from rebuttalflow.outer_loop.drafting.export import (
    Format,
    export_replies,
    export_selected_replies,
)
from rebuttalflow.outer_loop.drafting.render import (
    count_openreview_chars,
    rendered_diff,
)
from rebuttalflow.outer_loop.drafting.share_html import share as share_pack
from rebuttalflow.outer_loop.ingestion.openreview import (
    fetch_reviews,
    invitation_body_field,
    message_limit,
)
from rebuttalflow.outer_loop.ingestion.text import import_reviews
from rebuttalflow.outer_loop.recon.store import note_difference
from rebuttalflow.outer_loop.recon.store import recon as collect_refs


class CommandGroup(TyperGroup):
    def invoke(self, ctx: Context) -> Any:
        try:
            return super().invoke(ctx)
        except (OSError, ValueError, StateError) as exc:
            typer.echo(str(exc), err=True)
            raise typer.Exit(
                exc.exit_code if isinstance(exc, StateError) else 2
            ) from exc


app = typer.Typer(
    cls=CommandGroup, no_args_is_help=True, pretty_exceptions_enable=False
)
state = typer.Typer()
app.add_typer(state, name="state", hidden=True)


def _invitation_export(root: Path, file: Path | None) -> dict[str, Any] | None:
    if file is None:
        return None
    data = json.loads((root / file).read_bytes())
    if not isinstance(data, dict) or not data:
        raise ValueError("Expected an OpenReview invitation export object")
    return data


@app.callback()
def main(ctx: typer.Context, project_dir: Path = Path(".")) -> None:
    ctx.obj = Project(project_dir)


@app.command()
def init(
    ctx: typer.Context,
    reviews: Annotated[
        str | None,
        typer.Argument(
            help="Local file, OpenReview forum URL, or - for pasted reviews on stdin."
        ),
    ] = None,
    pdf: str | None = None,
    client: Annotated[
        Client | None,
        typer.Option(
            help="Also install the project-local MCP and Skill for this client."
        ),
    ] = None,
    venue: Venue = "custom",
    rating_scale: Annotated[
        int | None,
        typer.Option(min=2, help="Maximum for a 1-based rating scale (default 10)."),
    ] = None,
    confidence_scale: Annotated[
        int | None,
        typer.Option(min=2, help="Maximum for a 1-based confidence scale (default 5)."),
    ] = None,
    score_config: Annotated[
        Path | None,
        typer.Option(
            help="YAML rating_scale and confidence_scale definitions, instead of numeric flags."
        ),
    ] = None,
    author_access: Annotated[
        bool,
        typer.Option(help="Use OPENREVIEW_TOKEN for this read-only forum request."),
    ] = False,
    char_limit: Annotated[
        int | None, typer.Option(min=1, help="Per-reviewer UTF-16 budget.")
    ] = None,
    initial_invitation: str | None = None,
    invitation_export: Path | None = None,
    common_char_limit: Annotated[
        int | None, typer.Option(min=1, help="Common reply UTF-16 budget.")
    ] = None,
    deadline: Annotated[
        str | None, typer.Option(help="ISO 8601 date and time with a UTC offset.")
    ] = None,
) -> None:
    """Create a workspace from frozen local inputs."""
    p: Project = ctx.obj
    if p.workspace.root.exists():
        p.init()  # Return the normal refusal before reading external inputs.
    is_url = bool(reviews and "://" in reviews)
    if author_access and (
        not (is_url or (initial_invitation and not invitation_export))
        or not os.environ.get("OPENREVIEW_TOKEN")
    ):
        raise ValueError("--author-access requires a forum URL and OPENREVIEW_TOKEN")
    if invitation_export and not initial_invitation:
        raise ValueError("--invitation-export requires --initial-invitation")
    if initial_invitation:
        if char_limit is not None:
            raise ValueError("Use --initial-invitation or --char-limit, not both")
        char_limit = message_limit(
            initial_invitation,
            invitation_body_field(initial_invitation),
            _invitation_export(p.workspace.project_dir, invitation_export),
            os.environ.get("OPENREVIEW_TOKEN") if author_access else None,
        )
    if score_config is not None:
        if rating_scale is not None or confidence_scale is not None:
            raise ValueError("Use --score-config or numeric scale options, not both")
        try:
            scales = ReviewScales.model_validate(
                yaml.safe_load((p.workspace.project_dir / score_config).read_text())
            )
        except yaml.YAMLError as exc:
            raise ValueError("Invalid score-config YAML") from exc
    else:
        scales = ReviewScales(
            rating_scale=rating_scale or 10, confidence_scale=confidence_scale or 5
        )
    imported = None
    if reviews:
        imported = import_reviews(
            Path("openreview.json")
            if is_url
            else Path("paste.txt")
            if reviews == "-"
            else p.workspace.project_dir / reviews,
            scales.rating_scale if score_config or rating_scale else None,
            scales.confidence_scale,
            payload=fetch_reviews(
                reviews, os.environ.get("OPENREVIEW_TOKEN") if author_access else None
            )
            if is_url
            else None,
            pasted=sys.stdin.read() if reviews == "-" else None,
        )
    due = None
    if deadline is not None:
        message = "--deadline needs a date and time with a time zone, e.g. 2026-12-12T23:59:00-08:00"
        try:
            due = datetime.fromisoformat(deadline)
        except ValueError as exc:
            raise ValueError(message) from exc
        if due.tzinfo is None:
            raise ValueError(message)
    cfg = WorkspaceConfig.model_validate(
        {
            "project_name": p.workspace.project_dir.name,
            "venue": venue,
            "char_limit": char_limit if char_limit is not None else PRESETS[venue],
            "common_char_limit": common_char_limit
            if common_char_limit is not None
            else PRESETS[venue],
            "frozen_pdf_path": pdf,
            **(
                imported.scales if imported and imported.scales else scales
            ).model_dump(),
            "deadline": due,
        }
    )
    p.init(cfg, imported)
    typer.echo(str(p.workspace.root))
    if imported:
        ids = [r.reviewer_id for r in imported.reviewers]
        typer.echo(
            f"Imported {len(ids)} review{'s' if len(ids) != 1 else ''}: {', '.join(ids)}"
        )
        if not initial_invitation and char_limit is None:
            typer.echo(
                f"Reviewer budget: {cfg.char_limit} UTF-16 units (preset, not verified against the posting form)."
            )
    typer.echo(
        "Git ignores new .rebuttal/ contents. Check original inputs, client config and exports before committing."
    )
    if client:
        try:
            install(p.workspace.project_dir, client, True)
        except (ValueError, OSError) as exc:
            raise ValueError(
                f"Reviews imported. Client setup incomplete: {exc}. Run 'rebuttal setup {client}' for the snippet; do not reinitialize."
            ) from exc
        typer.echo(f"{client} configured. Reopen this directory in your client.")
        if imported:
            typer.echo(f"\nFirst prompt:\n{FIRST_PROMPT}")
    if imported:
        typer.echo("\nLocal response desk: rebuttal ui (or uvx rebuttalflow ui)")
    else:
        typer.echo(
            "No reviews imported. For reviewer replies, initialize a new directory with a forum URL, review file or - for stdin."
        )


review = typer.Typer(no_args_is_help=True)
app.add_typer(
    review,
    name="review",
    help="Plan replies, check message limits and review follow-ups.",
)


@review.command("plan")
def review_plan(ctx: typer.Context, reviewer: str) -> None:
    """List verbatim concerns and their evidence sources before drafting a reply."""
    emit(WorkspaceTools(ctx.obj).get_context("response_plan", reviewer))


@review.command("thread")
def thread(
    ctx: typer.Context, reviewer: str, source_export: str, through: str | None = None
) -> None:
    """Read one reviewer thread from an authorized local export; do not import comments."""
    emit(
        WorkspaceTools(ctx.obj).get_context(
            "thread", reviewer, source_export=source_export, through=through
        )
    )


@review.command("check-message")
def check_message(
    ctx: typer.Context,
    file: Path,
    invitation: str,
    field: Literal["rebuttal", "response", "comment"],
    invitation_export: Path | None = None,
    author_access: bool = False,
) -> None:
    """Check one rendered message against its exact OpenReview posting form (read-only)."""
    root = ctx.obj.workspace.project_dir
    token = os.environ.get("OPENREVIEW_TOKEN") if author_access else None
    if author_access and (not token or invitation_export is not None):
        raise ValueError("--author-access needs OPENREVIEW_TOKEN and a live invitation")
    payload = _invitation_export(root, invitation_export)
    limit = message_limit(invitation, field, payload, token)
    count = count_openreview_chars((root / file).read_text(encoding="utf-8"))
    typer.echo(
        json.dumps(
            {
                "invitation": invitation,
                "field": field,
                "limit": limit,
                "used": count,
                "remaining": limit - count,
                "passed": count <= limit,
            }
        )
    )
    if count > limit:
        raise typer.Exit(1)


@review.command("add-followup")
def add_followup(
    ctx: typer.Context, reviewer: str, file: str, note_id: str | None = None
) -> None:
    """Append verbatim text from a local file or stdin (-)."""
    p: Project = ctx.obj
    text = (
        sys.stdin.read()
        if file == "-"
        else (p.workspace.project_dir / file).read_bytes().decode("utf-8-sig")
    )
    note = p.add_followup(reviewer, text, note_id)
    typer.echo(f"{reviewer}: {note.note_id}")


@state.command()
def rebuild(ctx: typer.Context) -> None:
    """Restore projections from the append-only history."""
    typer.echo(f"Replayed {ctx.obj.rebuild().event_count} events")


def emit(value: object) -> None:
    typer.echo(
        value
        if isinstance(value, str)
        else json.dumps(to_jsonable_python(value), ensure_ascii=False, indent=2)
    )


@state.command("draft-diff")
def draft_diff(
    ctx: typer.Context,
    target: str,
    from_version: Annotated[int | None, typer.Option(min=0)] = None,
    to_version: Annotated[int | None, typer.Option(min=1)] = None,
    json_output: Annotated[bool, typer.Option("--json")] = False,
) -> None:
    """Compare two saved versions of one rendered reply."""
    p: Project = ctx.obj
    drafts = {draft.version: draft for draft in p.draft_history(target)}
    end = to_version if to_version is not None else max(drafts)
    start = (
        from_version
        if from_version is not None
        else max((version for version in drafts if version < end), default=0)
    )
    if end not in drafts:
        raise ValueError(f"Unknown draft version: {end}")
    if start and start not in drafts:
        raise ValueError(f"Unknown draft version: {start}")
    if start >= end:
        raise ValueError("--from-version must precede --to-version")
    before, after = drafts.get(start), drafts[end]
    old = before.rendered_text if before else ""
    new = after.rendered_text
    diff = "\n".join(
        rendered_diff(old, new, labels=(f"{target}@{start}", f"{target}@{end}"))
    )
    if json_output:
        emit(
            {
                "target": target,
                "from_version": start,
                "from_char_count": before.char_count if before else 0,
                "to_version": end,
                "to_char_count": after.char_count,
                "diff": diff,
            }
        )
    else:
        typer.echo(
            diff or f"No text changed in {target} from version {start} to {end}."
        )


@app.command()
def setup(
    ctx: typer.Context, client: Annotated[Client, typer.Argument()], write: bool = False
) -> None:
    """Preview or install a project-local MCP configuration and thin skill."""
    emit(install(ctx.obj.workspace.project_dir, client, write))


@app.command()
def brief(
    ctx: typer.Context,
    reviewer: str | None = None,
    json_output: Annotated[bool, typer.Option("--json")] = False,
) -> None:
    """Restore a compact snapshot of this rebuttal."""
    emit(
        WorkspaceTools(ctx.obj).rebuttal_brief(
            reviewer, "json" if json_output else "markdown"
        )
    )


@app.command("map")
def show_map(
    ctx: typer.Context,
    json_output: Annotated[bool, typer.Option("--json")] = False,
    coverage: Annotated[
        bool, typer.Option(help="Show linked replies and deferred concerns.")
    ] = False,
) -> None:
    """Rank shared experiments, PDF anchors, citations and limitations."""
    workspace = WorkspaceTools(ctx.obj)
    if coverage:
        entries = workspace.get_response_coverage()
        if json_output:
            emit(entries)
        elif not entries:
            typer.echo("No reviewer concerns recorded.")
        else:
            for entry in entries:
                replies = ", ".join(entry["reply_targets"]) or "no linked reply"
                typer.echo(
                    f"{entry['id']} [{entry['status']}] {entry['summary']} → {replies}"
                )
                if entry["stance_note"]:
                    typer.echo(f"  {entry['stance_note']}")
        return
    result = workspace.get_battle_map()
    if json_output:
        emit(result)
    else:
        for key, rows in result.items():
            typer.echo(
                key
                + ": "
                + (", ".join(f"{r['group']} ({r['roi_score']})" for r in rows) or "-")
            )


mcp = typer.Typer()
app.add_typer(mcp, name="mcp", hidden=True)


@mcp.command("serve")
def mcp_serve(ctx: typer.Context) -> None:
    serve(ctx.obj)


metric = typer.Typer(no_args_is_help=True)
app.add_typer(metric, name="metric", help="Bind and refresh local experiment outputs.")


@metric.command("bind")
def metric_bind(
    ctx: typer.Context,
    metric_id: str,
    file: Path,
    issue: Annotated[list[str] | None, typer.Option("--issue")] = None,
    direction: Direction = "supports",
    title: str | None = None,
) -> None:
    emit(
        WorkspaceTools(ctx.obj).bind_metric(
            metric_id, str(file), issue or [], title, direction
        )
    )


@metric.command("sync")
def metric_sync(ctx: typer.Context) -> None:
    emit(WorkspaceTools(ctx.obj).sync_metrics())


@metric.command("list")
def metric_list(ctx: typer.Context) -> None:
    emit(ctx.obj.read().metrics)


@metric.command("impact")
def metric_impact(ctx: typer.Context, metric_id: str) -> None:
    """List linked issues and saved drafts that depend on a metric."""
    emit(binding_impact(ctx.obj.read(), metric_id))


@app.command("check")
def preflight(
    ctx: typer.Context,
    target: str | None = None,
    json_output: Annotated[bool, typer.Option("--json")] = False,
    no_external_links: Annotated[
        bool,
        typer.Option(
            "--no-external-links", help="Require replies to use text citations."
        ),
    ] = False,
) -> None:
    """Check exact length, anonymity, syntax, drift and coverage."""
    result = WorkspaceTools(ctx.obj).check_preflight(
        target, no_external_links=no_external_links
    )
    if json_output:
        emit(result)
    else:
        typer.echo("PASS" if result["passed"] else "FAIL")
        for f in result["findings"]:
            typer.echo(f"{f['target']}: {f['code']}: {f['message']}")
    if not result["passed"]:
        raise typer.Exit(1)


@app.command("export")
def export(
    ctx: typer.Context,
    out: Path = Path("rebuttal-export"),
    format: Format = "openreview",
    target: Annotated[
        list[str] | None,
        typer.Option(
            "--target", help="Export this reply. Repeat for multiple targets."
        ),
    ] = None,
) -> None:
    """Export checked replies to a new directory; never submit online."""
    destination = ctx.obj.workspace.project_dir / out
    if target:
        emit(export_selected_replies(ctx.obj, destination, format, target))
    else:
        emit(export_replies(ctx.obj, destination, format))


@review.command("compress-check")
def squeeze_check(
    ctx: typer.Context,
    target: str,
    candidate: Path | None = None,
    no_external_links: bool = False,
) -> None:
    """Preview a shorter draft without replacing the complete answer."""
    t = WorkspaceTools(ctx.obj)
    result = t.check_preflight(
        target,
        (ctx.obj.workspace.project_dir / candidate).read_text(encoding="utf-8")
        if candidate
        else t.get_context("draft", target).template_text,
        no_external_links=no_external_links,
    )
    emit(result)
    if not result["passed"]:
        raise typer.Exit(1)


@app.command("squeeze-check", hidden=True)
def legacy_squeeze_check(
    ctx: typer.Context, target: str, candidate: Path | None = None
) -> None:
    """Compatibility alias; relative candidate paths use the caller's directory."""
    squeeze_check(ctx, target, candidate.resolve() if candidate else None)


recon = typer.Typer(no_args_is_help=True)
app.add_typer(recon, name="recon", help="Find public metadata for missing references.")


@recon.command("run")
def recon_run(
    ctx: typer.Context, offline: bool = False, submission_date: str | None = None
) -> None:
    emit(
        collect_refs(
            ctx.obj,
            None,
            {},
            not offline,
            date.fromisoformat(submission_date) if submission_date else None,
        )
    )


@recon.command("list")
def recon_list(ctx: typer.Context) -> None:
    emit(ctx.obj.read().refs)


@recon.command("note")
def recon_note(ctx: typer.Context, ref_id: str, text: str) -> None:
    """Record the author's comparison with a cited work."""
    emit(note_difference(ctx.obj, ref_id, text))


@recon.command("add")
def recon_add(
    ctx: typer.Context,
    title: str,
    issue: Annotated[list[str] | None, typer.Option("--issue")] = None,
) -> None:
    emit(collect_refs(ctx.obj, [title], {title: issue or []}, False))


@app.command("ui")
def ui(ctx: typer.Context, port: int = 0, enable_agent_bridge: bool = False) -> None:
    """Open the loopback review desk."""
    serve_ui(ctx.obj, port, enable_agent_bridge)


@app.command()
def share(
    ctx: typer.Context,
    out: Path | None = None,
    target: Annotated[
        list[str] | None,
        typer.Option(
            "--target", help="Share this review. Repeat for multiple targets."
        ),
    ] = None,
) -> None:
    """Export an offline advisor pack to rebuttal-share/review-pack.html by default."""
    root = ctx.obj.workspace.project_dir
    if out is None:
        ctx.obj.config()
        folder = root / "rebuttal-share"
        ignore = folder / ".gitignore"
        if not folder.exists():
            folder.mkdir(mode=0o700)
            with ignore.open("x", encoding="utf-8") as f:
                f.write("*\n")
        elif (
            ignore.resolve() != ignore
            or not ignore.is_file()
            or ignore.read_bytes() not in {b"*\n", b"*\r\n"}
        ):
            raise ValueError(
                "Unprotected rebuttal-share directory. Choose a private file with --out."
            )
        path = folder / "review-pack.html"
    else:
        path = root / out
    share_pack(ctx.obj, path, targets=target)
    typer.echo(str(path))


feedback = typer.Typer(no_args_is_help=True)
redteam = typer.Typer(no_args_is_help=True)
app.add_typer(feedback, name="feedback", hidden=True)
app.add_typer(redteam, name="redteam", hidden=True)


@feedback.command("import")
def import_feedback(ctx: typer.Context, file: Path) -> None:
    """Import advisor comments; relative paths are looked up in the selected project first."""
    path = ctx.obj.workspace.project_dir / file
    try:
        raw = path.read_bytes()
    except FileNotFoundError:
        if file.is_absolute() or not file.is_file():
            raise
        typer.echo(
            f"Using feedback file from current directory: {file.resolve()}", err=True
        )
        raw = file.read_bytes()
    data = json.loads(raw)
    emit(
        WorkspaceTools(ctx.obj).manage_feedback(
            "import", {"comments": data} if isinstance(data, list) else data
        )
    )


@feedback.command("list")
def feedback_list(
    ctx: typer.Context,
    check_anchors: Annotated[
        bool, typer.Option(help="Check open selections against the current draft.")
    ] = False,
) -> None:
    emit(
        WorkspaceTools(ctx.obj).manage_feedback(
            "list", {"check_anchors": check_anchors}
        )
    )


@feedback.command("resolve")
def feedback_resolve(
    ctx: typer.Context,
    comment_id: str,
    status: Literal["applied", "dismissed"] = "applied",
) -> None:
    emit(
        WorkspaceTools(ctx.obj).manage_feedback(
            "resolve", {"comment_id": comment_id, "status": status}
        )
    )


@redteam.command("prepare")
def prepare(ctx: typer.Context, persona: str = "ac", out: Path | None = None) -> None:
    p: Project = ctx.obj
    data = WorkspaceTools(p).manage_feedback("prepare_redteam", {"persona": persona})
    dest = out or Path("redteam-" + persona.replace(":", "-") + ".json")
    dest = p.workspace.project_dir / dest
    if dest.resolve().is_relative_to(p.workspace.root):
        raise ValueError("Choose a packet path outside .rebuttal")
    with dest.open("x", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    typer.echo(str(dest))


@redteam.command("run")
def redteam_run(
    ctx: typer.Context, agent: Annotated[Agent, typer.Option()], persona: str = "ac"
) -> None:
    emit(run_blind(ctx.obj, persona, agent))
