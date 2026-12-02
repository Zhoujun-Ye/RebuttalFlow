"""Read official review notes only, from an export or the fixed API v2 endpoint."""

import json
import re
from collections import defaultdict, deque
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

_BODY_FIELDS = {
    "Rebuttal": "rebuttal",
    "Author_Response": "response",
    "Official_Comment": "comment",
}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args: Any, **kwargs: Any) -> None:
        return None


def review_thread(
    path: Path, forum: str, root_id: str, through: str | None = None
) -> list[dict[str, str]]:
    """Read one official review's author/reviewer exchange without importing state."""
    with path.open("rb") as stream:
        raw = stream.read(16 * 1024 * 1024 + 1)
    if len(raw) > 16 * 1024 * 1024:
        raise ValueError("Export exceeds the 16 MiB input limit")
    data = json.loads(raw)
    if not isinstance(data, dict) or not data:
        raise ValueError(
            "Expected an OpenReview export with notes or reviews and discussion"
        )
    batches = (
        [data["notes"]]
        if "notes" in data
        else [data.get("reviews"), data.get("discussion", [])]
    )
    if not all(isinstance(batch, list) for batch in batches):
        raise ValueError("Invalid OpenReview note list")
    notes = {
        n["id"]: n
        for batch in batches
        for n in batch
        if isinstance(n, dict)
        and isinstance(n.get("id"), str)
        and n.get("forum") == forum
        and not n.get("ddate")
    }
    sigs = notes.get(root_id, {}).get("signatures")
    if (
        not isinstance(sigs, list)
        or len(sigs) != 1
        or not isinstance(sigs[0], str)
        or "/" not in sigs[0]
    ):
        raise ValueError("Cannot identify this review in the supplied forum export")
    group, handle = sigs[0].rsplit("/", 1)
    if not re.fullmatch(r"Reviewer_[\w-]+|AnonReviewer[0-9]+", handle):
        raise ValueError("Cannot identify an anonymous reviewer signature")
    children: dict[str, list[dict[str, str]]] = defaultdict(list)
    for key, n in notes.items():
        parent = n.get("replyto")
        if key == root_id or not isinstance(parent, str):
            continue
        role = (
            "author"
            if n.get("signatures") == [group + "/Authors"]
            else "reviewer"
            if n.get("signatures") == sigs
            else None
        )
        invitations = n.get("invitations")
        if not role or not isinstance(invitations, list):
            continue
        for kind, field in _BODY_FIELDS.items():
            if kind != "Official_Comment" and role != "author":
                continue
            if not any(
                isinstance(i, str)
                and i.startswith(group + "/")
                and i.endswith("/-/" + kind)
                for i in invitations
            ):
                continue
            content = n.get("content")
            cell = content.get(field) if isinstance(content, dict) else None
            if isinstance(cell, dict) and isinstance(cell.get("value"), str):
                children[parent].append(
                    {
                        "id": key,
                        "replyto": parent,
                        "role": role,
                        "kind": kind,
                        "text": cell["value"],
                    }
                )
            break
    queue = deque([root_id])
    rows = []
    while queue:
        for child in children[queue.popleft()]:
            rows.append(child)
            queue.append(child["id"])
    if through is None:
        return rows
    by_id = {row["id"]: row for row in rows}
    lineage = []
    while through != root_id:
        if through not in by_id:
            raise ValueError("Selected note is not part of this reviewer thread")
        row = by_id[through]
        lineage.append(row)
        through = row["replyto"]
    return lineage[::-1]


def forum_id(url: str) -> str:
    parts = urlsplit(url)
    ids = parse_qs(parts.query).get("id", [])
    if (
        parts.scheme != "https"
        or parts.netloc != "openreview.net"
        or parts.path != "/forum"
        or len(ids) != 1
        or not re.fullmatch(r"[A-Za-z0-9_-]{1,80}", ids[0])
    ):
        raise ValueError("Expected https://openreview.net/forum?id=FORUM_ID")
    return ids[0]


def invitation_body_field(invitation: str) -> str:
    _, separator, kind = invitation.rpartition("/-/")
    if (
        not separator
        or not re.fullmatch(r"[A-Za-z0-9_./-]+", invitation)
        or kind not in _BODY_FIELDS
    ):
        raise ValueError("Select the exact response invitation for this phase")
    return _BODY_FIELDS[kind]


def message_limit(
    invitation: str,
    field: str,
    export: dict[str, Any] | None = None,
    token: str | None = None,
) -> int:
    """Use only the chosen posting form's body schema, never a title or public comment."""
    if field != invitation_body_field(invitation):
        raise ValueError("Select the exact response invitation for this phase")
    if export is None:
        headers = {"Accept": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        request = Request(
            "https://api2.openreview.net/invitations?" + urlencode({"id": invitation}),
            headers=headers,
        )
        try:
            with build_opener(NoRedirect()).open(request, timeout=15) as response:
                raw = response.read(2_000_001)
            if len(raw) > 2_000_000:
                raise ValueError("Invitation exceeds read limit")
            export = json.loads(raw)
        except OSError as exc:
            raise ValueError(
                "Cannot read invitation; supply an authorized local invitation export"
            ) from exc
    try:
        records = export.get("invitations", []) if "id" not in export else [export]
        (record,) = [
            r for r in records if isinstance(r, dict) and r.get("id") == invitation
        ]
        limit = record["edit"]["note"]["content"][field]["value"]["param"]["maxLength"]
    except (AttributeError, KeyError, ValueError, TypeError) as exc:
        raise ValueError(
            "Exact invitation body limit unavailable; do not infer a limit"
        ) from exc
    if type(limit) is not int or limit < 1:
        raise ValueError("Invalid invitation body maxLength")
    return limit


def fetch_reviews(url: str, token: str | None = None) -> dict[str, Any]:
    ident = forum_id(url)
    query = urlencode({"id": ident, "details": "directReplies"})
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    try:
        with build_opener(NoRedirect()).open(
            Request("https://api2.openreview.net/notes?" + query, headers=headers),
            timeout=15,
        ) as res:
            raw = res.read(16 * 1024 * 1024 + 1)
        if len(raw) > 16 * 1024 * 1024:
            raise ValueError("Forum exceeds import limit; use a local review export")
        result = json.loads(raw)
        (root,) = result["notes"]
        if root["id"] != ident:
            raise ValueError("Forum ID mismatch")
        return {"forum": {"id": ident}, "reviews": root["details"]["directReplies"]}
    except (
        HTTPError,
        URLError,
        TimeoutError,
        OSError,
        ValueError,
        KeyError,
        TypeError,
    ) as exc:
        status = getattr(exc, "code", None)
        raise ValueError(
            f"OpenReview read failed ({status or 'invalid or unavailable forum'}); use an authorized local JSON export or paste the official reviews"
        ) from None
