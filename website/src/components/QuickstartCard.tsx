import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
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
    <section id="quickstart">
      <span className="band-kicker">{t("Quickstart", "快速开始")}</span>
      <h2>{t("Start with your reviews", "从手头的审稿意见开始")}</h2>
      <div className="setup-step">
        <div>
          <h3>
            <span>01</span>
            {t("Install RebuttalFlow", "安装 RebuttalFlow")}
          </h3>
          <p>
            {t("Use ", "需要 ")}
            <a href="https://docs.astral.sh/uv/getting-started/installation/">uv</a>
            {t(", Git and Python 3.11+.", "、Git 和 Python 3.11+。")}
          </p>
        </div>
        <Command command={"uv tool install git+" + site.repository + ".git"} />
      </div>
      <div className="setup-step">
        <div>
          <h3>
            <span>02</span>
            {t("Import reviews", "导入评审")}
          </h3>
          <p>
            {t(
              "Run in a new, private paper directory. Import preserves the original reviews without analyzing them.",
              "在新的私有论文目录中运行。导入只保留原话，不自动分析评审。",
            )}
          </p>
        </div>
        <div>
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
          {client && (
            <p>
              {t(
                "Reopen the directory in your client. Ask it to group questions by the evidence needed. Only share authorized material.",
                "在客户端重新打开目录，让它按所需证据归纳问题。只向客户端提供获准使用的材料。",
              )}
            </p>
          )}
        </div>
      </div>
      <div className="setup-step">
        <div>
          <h3>
            <span>03</span>
            {t("Open the response desk", "打开审阅台")}
          </h3>
          <p>
            {t(
              "Open the printed local URL and choose a reviewer.",
              "打开终端显示的本机地址，选择审稿人。",
            )}
          </p>
        </div>
        <Command command="rebuttal ui" />
      </div>
      <a className="audit-link" href={source(t("docs/quickstart.md", "docs/cli-guide.md"))}>
        {t("Author workflow and command guide", "作者工作流与命令指南")} <ArrowUpRight size={16} />
      </a>
    </section>
  );
}
