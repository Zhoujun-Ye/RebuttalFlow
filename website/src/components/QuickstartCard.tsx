import { useState } from "react";
import { Terminal } from "lucide-react";
import { useText } from "../data/i18n";
import { site, source } from "../data/site";
import { Command, Tabs, Panel } from "./Controls";

export function QuickstartCard() {
  const t = useText();
  const [tab, set] = useState(0);
  const [client, choose] = useState("");
  const inputs = ["reviews.md", "'https://openreview.net/forum?id=FORUM_ID'", "-"];
  const suffix = client ? " --client " + client : "";
  const hints = [
    t(
      "Use # R1, # R2 as headings in reviews.md, or replace the filename with an OpenReview JSON export.",
      "reviews.md 用 # R1、# R2 分隔评审，也可以把文件名换成 OpenReview 导出的 JSON。",
    ),
    t(
      "Replace FORUM_ID with the public forum ID. For private reviews use an authorized local export.",
      "把 FORUM_ID 换成公开论坛 ID。私有评审请使用已获授权的本地导出文件。",
    ),
    t(
      "Paste reviews with # R1 and # R2 headings, then end input on a new line (Ctrl+D on macOS/Linux).",
      "粘贴以 # R1、# R2 分隔的评审。另起一行结束输入（macOS / Linux 按 Ctrl+D）。",
    ),
  ];
  return (
    <section id="quickstart" className="lower">
      <div className="section-title">
        <Terminal />
        <h2>{t("Start with your reviews", "从手头的审稿意见开始")}</h2>
      </div>
      <p>
        {t("Install the latest desk with ", "安装最新版审阅台，需要 ")}
        <a href="https://docs.astral.sh/uv/getting-started/installation/">uv</a>
        {t(", Git and Python 3.11+. Then import your reviews in a new paper directory.", "、Git 和 Python 3.11+。然后在新论文目录中导入评审。")}
      </p>
      <Command command={"uv tool install git+" + site.repository + ".git"} />
      <div className="quick-window">
        <div className="input-row">
          <Tabs
            id="modes"
            options={[t("Local file", "本地文件"), "OpenReview", t("Paste", "粘贴")]}
            selected={tab}
            onSelect={set}
            label={t("Review source", "评审来源")}
          />
          <select
            value={client}
            onChange={(e) => choose(e.target.value)}
            aria-label={t("Client", "客户端")}
          >
            <option value="">{t("No agent", "不用 Agent")}</option>
            <option value="codex">Codex</option>
            <option value="claude">Claude Code</option>
            <option value="cursor">Cursor</option>
          </select>
        </div>
        <Panel id="modes" selected={tab}>
          <p>{hints[tab]}</p>
          <Command command={"rebuttal init " + inputs[tab] + suffix} />
        </Panel>
      </div>
      <p>
        {client
          ? t(
              "Reopen the directory in your client. Ask it to group reviewer questions, quote each concern and flag missing evidence. Only share material approved for that client.",
              "在客户端重新打开目录，让它按原话拆解问题、合并共性需求、列出缺失证据。只向客户端提供获准使用的材料。",
            )
          : t(
              "No agent is configured. Importing reviews does not analyze them.",
              "不配置 Agent。导入仅保存评审原文，不自动分析。",
            )}
      </p>
      <p>
        {t("Open the local desk: ", "打开本机审阅台：")}
        <code>rebuttal ui</code>
      </p>
      <a className="audit-link" href={source(t("docs/quickstart.md", "docs/cli-guide.md"))}>
        {t("Author workflow and command guide", "作者工作流与命令指南")}
      </a>
    </section>
  );
}
