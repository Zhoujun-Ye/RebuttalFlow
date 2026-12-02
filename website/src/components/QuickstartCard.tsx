import { useState } from "react";
import { Terminal } from "lucide-react";
import { useText } from "../data/i18n";
import { site, source } from "../data/site";
import { Command, Tabs, Panel } from "./Controls";
export function QuickstartCard() {
  const t = useText(),
    [tab, set] = useState(1);
  const modes = [
    t("Advisor pack", "导师审阅页"),
    t("Connect Codex", "接入 Codex"),
    t("Local review desk", "本机审阅台"),
  ];
  return (
    <section id="quickstart" className="lower">
      <div className="section-title">
        <Terminal />
        <h2>{t("Quickstart", "快速开始")}</h2>
      </div>
      <div className="quick-window">
        <div className="term-title">
          <i />
          <i />
          <i />
          <code>rebuttalflow / shell</code>
        </div>
        <Tabs
          id="modes"
          options={modes}
          selected={tab}
          onSelect={set}
          label={t("Quickstart mode", "快速开始模式")}
        />
        <Panel id="modes" selected={tab}>
          <p>
            {
              [
                t("Export an offline HTML file from your initialized paper directory.", "在已初始化的论文目录中导出离线 HTML 审阅页。"),
                t(
                  "In a new paper directory with reviews.md, import the reviews and configure Codex. For Claude Code, replace codex with claude.",
                  "在含 reviews.md 的新论文目录中导入评审并配置 Codex。Claude Code 用户把 codex 换成 claude。",
                ),
                t(
                  "From an initialized paper directory, open the loopback response desk.",
                  "从已初始化的论文目录打开本机审阅台。",
                ),
              ][tab]
            }
          </p>
          <Command
            command={
              [
                "uvx rebuttalflow share",
                site.codex,
                "uvx rebuttalflow ui --port 8765",
              ][tab]
            }
          />
        </Panel>
      </div>
      <a
        className="audit-link"
        href={source("docs/cli-guide.md")}
      >
        {t("OpenReview author CLI guide", "OpenReview 作者 CLI 指南")}
      </a>
    </section>
  );
}
