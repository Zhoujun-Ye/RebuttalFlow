const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  e.textContent = text ?? "";
  if (cls) e.className = cls;
  return e;
};
const quote = (html) => {
  const e = el("blockquote");
  e.innerHTML = html;
  return e;
};
let model,
  target = "",
  selected = "",
  editSource = "",
  job = null,
  signature = "";
function pdfLink(label, page = 1) {
  const a = el("a", label);
  a.href = "/api/frozen-pdf#page=" + page;
  a.onclick = (e) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    $("pdf-pane").hidden = false;
    $("pdf-frame").src = a.href;
    $("pdf-pane").scrollIntoView({ block: "nearest" });
  };
  return a;
}
$("close-pdf").onclick = () => {
  $("pdf-pane").hidden = true;
  $("pdf-frame").removeAttribute("src");
};
const notify = (msg) => {
  $("notice").textContent = msg;
};
async function api(path, body) {
  const r = await fetch(
    path,
    body === undefined
      ? {}
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
  );
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Request failed");
  return data;
}
function render() {
  const { state: s } = model,
    reviewers = s.review?.reviewers || [],
    targets = [...new Set([...reviewers.map((r) => r.reviewer_id), ...Object.keys(s.drafts), "common"])];
  if (!targets.includes(target)) target = targets[0];
  const d = s.drafts[target],
    r = reviewers.find((r) => r.reviewer_id === target);
  $("project").textContent = model.project_name;
  $("venue").textContent = model.venue.toUpperCase();
  $("tabs").replaceChildren(
    ...targets.map((k) => {
      const b = el("button", k);
      b.setAttribute("aria-pressed", k === target);
      b.title = k;
      b.onclick = () => {
        target = k;
        selected = "";
        job = null;
        $("instruction").value = "";
        $("preset").value = "";
        notify("");
        render();
      };
      return b;
    }),
  );
  $("issues").replaceChildren();
  if (r)
    $("issues").append(
      el(
        "p",
        `Rating ${model.scores[r.reviewer_id][0]} · Confidence ${model.scores[r.reviewer_id][1]} · ${r.flip_leverage} leverage`,
      ),
    );
  const groups = new Map();
  Object.values(s.issues)
    .filter((i) => i.reviewer_id === target)
    .forEach((i) => {
      const g = i.overlap_group || "Individual concerns";
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(i);
    });
  for (const [group, items] of groups) {
    $("issues").append(el("h3", group));
    for (const i of items) {
      const b = el("button", i.id + " · " + i.summary, "issue");
      b.onclick = () => {
        const block = $("response");
        block.scrollIntoView({ block: "nearest" });
        notify([i.id, i.stance_note, i.pdf_anchor].filter(Boolean).join(" · "));
      };
      $("issues").append(b, quote(model.quote_html[i.id]));
      if (i.pdf_anchor && model.has_pdf)
        $("issues").append(pdfLink(i.pdf_anchor, i.pdf_anchor.match(/p(?:age)?\.?\s*(\d+)/i)?.[1] || 1));
    }
  }
  if (r && !groups.size) $("issues").append(quote(model.review_html[r.reviewer_id]));
  for (const f of Object.values(s.followups || {}).filter((f) => f.reviewer_id === target))
    $("issues").append(el("h3", "Follow-up"), quote(model.followup_html[f.note_id]));
  typeset($("issues"));
  if (model.has_pdf) $("issues").append(el("p", ""), pdfLink("Frozen submission PDF"));
  $("target").textContent = target === "common" ? "Common response" : "Response to " + target;
  const limit = target === "common" ? model.limits.common : model.limits.review,
    n = d?.char_count || 0;
  $("count").textContent = `${n.toLocaleString()} / ${limit.toLocaleString()} characters`;
  $("budget").max = limit;
  $("budget").value = n;
  $("budget").classList.toggle("over", n > limit);
  $("response").innerHTML = model.html[target] || "";
  typeset($("response"), true);
  const findings = model.preflight.findings,
    local = findings.filter((f) => f.target === target || f.target === "workspace");
  drawStatus(s, targets, findings);
  drawSources(s, d);
  $("start").hidden = !!d;
  $("response").hidden = !d;
  $("history").disabled = !d;
  $("prompt").hidden = !reviewers.length;
  $("next").textContent =
    r && !groups.size
      ? "Review imported. No concerns recorded yet. Start a draft or ask your agent to group the questions."
      : "Start with the evidence, then check the posting limit.";
  $("findings").replaceChildren(
    ...local
      .filter((f) => d || f.code !== "missing_draft")
      .map((f) => el("li", findingLabel(f), f.severity)),
  );
  $("copy").disabled = !d || local.some((f) => f.severity === "error");
  $("suggest").hidden = !model.bridge;
  $("proposal").replaceChildren();
  drawSelection();
  $("comments").replaceChildren(
    ...Object.values(s.comments)
      .filter((a) => a.target === target && a.status === "open")
      .map((a) => el("p", a.author + ": " + a.instruction, "feedback-note")),
    ...Object.values(s.redteam)
      .filter((f) => !f.resolved && f.target === target)
      .map((f) => el("p", f.severity + ": " + f.critique, "feedback-note")),
  );
}
function drawSelection() {
  $("selection").textContent = selected || "No passage selected";
  $("queue").disabled = $("suggest").disabled = !selected || !$("instruction").value.trim();
}
async function refresh(force = false) {
  try {
    const next = await api("/api/workspace"),
      sig = JSON.stringify(next);
    if (force || sig !== signature) {
      signature = sig;
      model = next;
      render();
    }
    return true;
  } catch (e) {
    notify(e.message);
    return false;
  }
}
$("reload").onclick = () => refresh(true);
$("preset").onchange = (e) => {
  $("instruction").value = e.target.value;
  drawSelection();
};
$("instruction").oninput = drawSelection;
function captureSelection() {
  const root = $("response"),
    text = selectedSource(root);
  if (!text) return false;
  selected = text;
  editSource = selectedSource(root, true);
  drawSelection();
  return true;
}
document.addEventListener("selectionchange", captureSelection);
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "l" && captureSelection()) {
    e.preventDefault();
    $("instruction").focus();
  }
});
const payload = (text = selected) => ({
  target,
  selected_text: text,
  instruction: $("instruction").value,
});
$("queue").onclick = async () => {
  try {
    await api("/api/queue", payload());
    selected = "";
    $("instruction").value = "";
    notify("Feedback queued.");
    await refresh(true);
  } catch (e) {
    notify(e.message);
  }
};
$("copy").onclick = async () => {
  if (!(await refresh()) || $("copy").disabled) return;
  try {
    await navigator.clipboard.writeText(model.state.drafts[target].rendered_text);
    notify("Response copied.");
  } catch (e) {
    notify(e.message);
  }
};
$("suggest").onclick = async () => {
  try {
    job = (await api("/api/suggest", payload(editSource))).job_id;
    const id = job;
    notify("Preparing suggestion…");
    while (job === id) {
      const j = await api("/api/job/" + id);
      if (j.status === "ready") {
        const accept = el("button", "Accept edit");
        accept.onclick = async () => {
          try {
            await api("/api/accept", { job_id: id });
            job = null;
            selected = "";
            await refresh(true);
            notify("Edit accepted.");
          } catch (e) {
            notify(e.message);
          }
        };
        $("proposal").replaceChildren(
          el("blockquote", j.before, "removed"),
          el("blockquote", j.after, "added"),
          accept,
        );
        notify("");
        break;
      }
      await new Promise((r) => setTimeout(r, 700));
    }
  } catch (e) {
    notify(e.message);
  }
};
function findingLabel(f) {
  if (f.code === "stale" && f.message.startsWith("direction_changed:")) {
    return f.message.split(":")[1] + " changed. Recheck the comparison before copying or exporting.";
  }
  return f.code === "uncovered" ? "No linked answer: " + f.message : f.message;
}

function drawStatus(s, targets, findings) {
  const open = Object.values(s.comments).filter((a) => a.status === "open");
  const critiques = Object.values(s.redteam).filter((f) => !f.resolved);
  const errors = findings.filter((f) => f.severity === "error");
  const warnings = findings.filter((f) => f.severity === "warning");
  const labels = [
    [
      !Object.keys(s.drafts).length && errors.length === 1 && errors[0].code === "missing_draft"
        ? "No drafts yet"
        : errors.length + (errors.length === 1 ? " blocking check" : " blocking checks"),
      errors,
      "bad",
    ],
    [warnings.length + (warnings.length === 1 ? " warning" : " warnings"), warnings, "warning"],
    [
      open.length +
        critiques.length +
        (open.length + critiques.length === 1 ? " open note" : " open notes"),
      [...open, ...critiques],
      "",
    ],
  ];
  $("lights").replaceChildren(
    ...labels.map(([text, items, style]) => {
      const b = el("button", text, "signal " + (items.length ? style : ""));
      b.disabled = !items.length;
      b.onclick = () => {
        const rows = items.map((item) => {
          const message = item.code ? findingLabel(item) : item.instruction || item.critique;
          const link = el("button", item.target + " · " + message, "issue");
          link.onclick = () => {
            $("details").close();
            const i = targets.indexOf(item.target);
            if (i >= 0) $("tabs").children[i].click();
            else $("write").focus();
          };
          return link;
        });
        details(text, ...rows);
      };
      return b;
    }),
  );
  const active = model.coverage.filter((row) => row.status !== "deferred");
  const replies = targets.filter((k) => k !== "common");
  const drafted = replies.filter((k) => s.drafts[k]?.rendered_text.trim());
  const linked = active.filter((row) => row.reply_targets.length);
  const summary = [];
  if (replies.length) summary.push(drafted.length + " / " + replies.length + " reviewer drafts");
  summary.push(
    active.length
      ? linked.length + " / " + active.length + " concerns linked"
      : "No active concerns recorded",
  );
  $("summary").textContent = summary.join("    ·    ");
  targets.forEach((k, i) => {
    const b = $("tabs").children[i];
    const problems = errors.filter((f) => f.target === k);
    const rows = active.filter((row) => row.reviewer_id === k);
    const status = problems.length
      ? "Needs review"
      : s.drafts[k]?.rendered_text.trim()
        ? "Draft saved"
        : "Not drafted";
    b.className = problems.length ? "risk" : s.drafts[k]?.rendered_text.trim() ? "drafted" : "";
    b.title =
      status +
      (rows.length
        ? " · " + rows.filter((row) => row.reply_targets.length).length + "/" + rows.length + " linked"
        : "");
    b.setAttribute("aria-description", b.title);
  });
}

function details(title, ...nodes) {
  $("detail-title").textContent = title;
  $("detail-content").replaceChildren(...nodes);
  $("details").showModal();
}
$("close-detail").onclick = () => $("details").close();

function drawSources(s, d) {
  $("bindings").replaceChildren();
  for (const id of d?.bound_metric_ids || []) {
    const m = s.metrics[id];
    if (!m) continue;
    const changes = Object.entries(m.previous_scalars)
      .filter(([k, old]) => old !== m.scalars[k])
      .map(([k, old]) => k + ": " + old + " → " + (m.scalars[k] ?? "missing"));
    const show = () =>
      details(
        id + " · " + m.title,
        el("code", m.source_path),
        el("p", m.linked_issue_ids.join(", ")),
        el("pre", changes.join("\n")),
        el("pre", m.markdown_table),
        el("small", "Last sync: " + new Date(m.updated_at).toLocaleString()),
      );
    const b = el("button", id + " · " + m.source_path, "metric");
    b.title = "Inspect bound result: " + m.source_path;
    b.onclick = show;
    $("bindings").append(b);
    for (const change of changes.slice(0, 3)) $("bindings").append(el("span", change, "movement"));
    if (changes.length > 3) b.textContent += " · " + changes.length + " changes";
    for (const node of $("response").querySelectorAll("[data-metric]")) {
      if (node.dataset.metric === id) node.onclick = show;
    }
  }
}

function drawDiff(lines) {
  const pre = el("pre", "", "diff");
  if (!lines.length) pre.textContent = "No changes to rendered text.";
  for (const line of lines)
    pre.append(
      el("span", line + "\n", line.startsWith("+") ? "added" : line.startsWith("-") ? "removed" : ""),
    );
  return pre;
}
$("history").onclick = async () => {
  try {
    const key = target;
    const result = await api("/api/diff", { target: key });
    if (target === key)
      details(key + " · v" + result.before + " → v" + result.after, drawDiff(result.diff));
  } catch (e) {
    notify(e.message);
  }
};
$("prompt").onclick = async () => {
  try {
    await navigator.clipboard.writeText(model.first_prompt);
    notify("Agent prompt copied.");
  } catch {
    details("First prompt", el("p", model.first_prompt));
  }
};

let editing;
let dirty = false;
$("write").onclick = $("edit").onclick = () => {
  const s = model.state,
    d = s.drafts[target];
  editing = { target, revision: s.event_count };
  $("edit-title").textContent = "Edit " + target + (d ? " · v" + d.version : "");
  $("template").value = d?.template_text || "";
  $("links").replaceChildren(el("legend", "Questions answered"));
  for (const row of model.coverage) {
    if (target !== "common" && row.reviewer_id !== target) continue;
    const label = el("label"),
      box = document.createElement("input");
    box.type = "checkbox";
    box.value = row.id;
    box.checked = d?.issue_ids.includes(row.id) || false;
    label.append(box, " " + row.id + " · " + row.summary);
    $("links").append(label);
  }
  $("links").hidden = $("links").children.length === 1;
  $("confirm").hidden = !model.preflight.findings.some(
    (f) => f.target === target && ["new_followup", "stale"].includes(f.code),
  );
  $("reviewed").checked = false;
  $("preview").replaceChildren();
  $("edit-error").textContent = "";
  $("editor").showModal();
  $("template").focus();
};
$("editor").oninput = () => {
  dirty = true;
};
$("template").oninput = () => $("preview").replaceChildren();
function canDiscard() {
  return !dirty || window.confirm("Discard the unsaved changes to this response?");
}
window.addEventListener("beforeunload", (e) => {
  if (dirty) e.preventDefault();
});
$("cancel").onclick = () => {
  if (canDiscard()) $("editor").close();
};
$("editor").onclose = () => {
  dirty = false;
  editing = null;
  refresh(true);
};
async function submitEdit(commit) {
  const current = editing,
    template = $("template").value;
  const issue_ids = Array.from($("links").querySelectorAll(":checked"), (box) => box.value);
  $("save").disabled = $("compare").disabled = $("cancel").disabled = true;
  $("template").readOnly = $("links").disabled = true;
  $("edit-error").textContent = "";
  try {
    const result = await api(commit ? "/api/save" : "/api/preview", {
      ...current,
      template,
      issue_ids,
      reviewed: $("reviewed").checked,
    });
    if (current !== editing) return;
    if (commit) {
      $("editor").close();
      selected = "";
      job = null;
      notify("Draft saved · v" + result.version);
    } else {
      const limit = current.target === "common" ? model.limits.common : model.limits.review;
      $("preview").replaceChildren(
        el(
          "strong",
          result.chars + " / " + limit + " UTF-16 units",
          result.chars > limit ? "error" : "",
        ),
        drawDiff(result.diff),
      );
    }
  } catch (e) {
    $("edit-error").textContent = e.message;
  } finally {
    $("save").disabled = $("compare").disabled = $("cancel").disabled = false;
    $("template").readOnly = $("links").disabled = false;
  }
}
$("editor").oncancel = (e) => {
  if ($("save").disabled || !canDiscard()) e.preventDefault();
};
$("save").onclick = () => submitEdit(true);
$("compare").onclick = () => submitEdit(false);
await refresh(true);
setInterval(() => {
  if (!document.hidden && !editing && !job && !getSelection()?.toString()) refresh();
}, 5000);
