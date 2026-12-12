import difflib
import re

from rebuttalflow.models.metric import MetricCard

TOKEN = re.compile(
    r"\{\{(?:(?:table:(?P<table>[\w-]+))|(?:metric:(?P<metric>[\w-]+)\.(?P<key>[\w.-]+)(?::(?P<fmt>\.\d{1,2}[fge%]))?))\}\}"
)


def count_openreview_chars(text: str) -> int:
    return len(text.replace("\r\n", "\n").replace("\r", "\n").encode("utf-16-le")) // 2


def rendered_diff(
    before: str, after: str, *, labels: tuple[str, str] | None = None
) -> list[str]:
    """Preserve final newlines; the desk supplies its own version heading."""
    lines = list(
        difflib.unified_diff(
            before.split("\n") if before else [],
            after.split("\n") if after else [],
            *(labels or ("", "")),
            lineterm="",
        )
    )
    return lines if labels else lines[2:]


def render(template: str, metrics: dict[str, MetricCard]) -> tuple[str, list[str], int]:
    ids = set()

    def replace(match: re.Match[str]) -> str:
        key = match["table"] or match["metric"]
        ids.add(key)
        if key not in metrics:
            return match[0]
        m = metrics[key]
        if match["table"]:
            return m.markdown_table
        value = m.scalars.get(match["key"])
        if value is None:
            return match[0]
        try:
            return format(float(value), match["fmt"]) if match["fmt"] else str(value)
        except ValueError:
            return match[0]

    text = TOKEN.sub(replace, template).replace("\r\n", "\n").replace("\r", "\n")
    return text, sorted(ids), count_openreview_chars(text)
