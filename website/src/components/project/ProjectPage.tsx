import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Maximize2,
  Terminal,
} from "lucide-react";
import { useText } from "../../data/i18n";
import { source } from "../../data/site";
import { Panel, Tabs } from "../Controls";
import { QuickstartCard } from "../QuickstartCard";
const walkthrough = new URL("../../../../docs/assets/review-walkthrough.gif", import.meta.url).href;
import "../../styles/project.css";

const figure = new URL(
  "../../../../docs/assets/rebuttalflow-features.png",
  import.meta.url,
).href;
const editable = new URL(
  "../../../../docs/assets/rebuttalflow-features.excalidraw",
  import.meta.url,
).href;

function EvidenceReplay() {
  const t = useText();
  const [step, select] = useState(0);
  return (
    <section className="desk-band" id="mechanism">
      <div className="desk-title">
        <small>01 / {t("EVIDENCE", "证据")}</small>
        <h2>{t("One CSV. Two replies.", "一份 CSV，两封回复。")}</h2>
        <p>
          {t(
            "R1 and R3 cite the same retrieval experiment. A new run changes both answers, but the author must revisit the conclusion.",
            "R1 和 R3 引用同一组检索实验。新结果会同步到两封回复，但结论仍需作者复核。",
          )}
        </p>
        <a href={source("examples/lightweight_workspace_demo/README.md")}>
          {t("Reproduce this synthetic example", "复现这个合成示例")}{" "}
          <ArrowRight size={15} />
        </a>
      </div>
      <div className="replay-tool">
        <Tabs
          id="evidence-run"
          label={t("Experiment state", "实验状态")}
          selected={step}
          onSelect={select}
          options={[
            t("Original run", "初次实验"),
            t("After sync", "同步后"),
            t("Author revision", "作者修订"),
          ]}
        />
        <Panel id="evidence-run" selected={step}>
          <div className="replay-file">
            retrieval.csv <span>{t("Accuracy", "准确率")}</span>
          </div>
          <dl>
            <div>
              <dt>{t("Matched baseline", "匹配的基线")}</dt>
              <dd>72.6%</dd>
            </div>
            <div>
              <dt>{t("With retrieval", "启用检索")}</dt>
              <dd>{step ? "70.0%" : "78.4%"}</dd>
            </div>
          </dl>
          <div className={"replay-conclusion tone-" + step}>
            <small>R1 + R3</small>
            <p>
              {
                [
                  t(
                    "Retrieval improved accuracy on the matched split.",
                    "在匹配的划分上，检索提高了准确率。",
                  ),
                  t(
                    "The numbers changed. The earlier claim of improvement needs review.",
                    "数值已更新；原先“检索提高准确率”的结论需要复核。",
                  ),
                  t(
                    "With the same token budget, retrieval lowered accuracy on this split.",
                    "在相同 token 预算下，检索降低了这个划分上的准确率。",
                  ),
                ][step]
              }
            </p>
          </div>
        </Panel>
      </div>
    </section>
  );
}

export function ProjectPage() {
  const t = useText();
  const [detail, setDetail] = useState(1);
  return (
    <div className="project-page">
      <section className="desk-hero" id="overview">
        <div className="desk-edition">
          <span>{t("Research software", "科研软件")} / 0.3</span>
          <span>{t("Author workspace", "作者工作区")}</span>
        </div>
        <h1>RebuttalFlow</h1>
        <p className="desk-lead">
          {t(
            "Turn reviewer questions into replies backed by your results.",
            "用你的实验结果，逐条回答审稿问题。",
          )}
        </p>
        <p className="desk-sub">
          {t(
            "A local review desk for authors, Codex and Claude Code. Keep the comparison, the counterexample and the character limit in view.",
            "给作者、Codex 和 Claude Code 共用的本机审阅台。写全对照与反例，再压到本轮字符上限。",
          )}
        </p>
        <div className="hero-resources">
          <a className="desk-action" href="./review-demo.html">
            <BookOpen size={17} />
            {t("Open an advisor pack", "打开导师审阅页")}
          </a>
          <a href="#quickstart">
            <Terminal size={16} />
            {t("Local quickstart", "本机快速开始")}
          </a>
        </div>
      </section>
      <figure id="architecture" className="feature-plate">
        <div
          className="plate-selector"
          role="group"
          aria-label={t("Figure detail", "功能图局部")}
        >
          {[
            t("01 Review", "01 评审"),
            t("02 Evidence", "02 证据"),
            t("03 Reply", "03 回复"),
            t("04 Handoff", "04 交付"),
          ].map((name, i) => (
            <button
              key={i}
              aria-pressed={detail === i}
              onClick={() => setDetail(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <a
          className={"plate-view detail-" + detail}
          href={figure}
          target="_blank"
          rel="noreferrer"
          aria-label={t("Open the full feature diagram", "打开完整功能图")}
        >
          <img
            src={figure}
            width="2640"
            height="1624"
            fetchPriority="high"
            alt={t(
              "Review questions feed evidence-linked replies. When a CSV changes, both replies update; the author reviews, compresses and exports.",
              "审稿问题关联实验表；同一结果同时刷新两封回复，作者复核、压缩并导出。",
            )}
          />
          <svg
            className="plate-crop"
            aria-hidden="true"
            viewBox={
              [
                "5 105 365 429",
                "386 105 514 429",
                "916 105 399 429",
                "0 0 374 445",
              ][detail]
            }
          >
            {detail < 3 ? (
              <image href={figure} width="1320" height="812" />
            ) : (
              <>
                <rect width="374" height="445" fill="#fbf7e9" />
                {[
                  [18, 609, 282, 92, 0],
                  [306, 609, 280, 92, 97],
                  [592, 609, 280, 92, 194],
                  [934, 553, 370, 148, 293],
                ].map(([x, y, w, h, top], i) => (
                  <g key={x}>
                    <svg
                      x="4"
                      y={top}
                      width={w}
                      height={h}
                      viewBox={`${x} ${y} ${w} ${h}`}
                    >
                      <image href={figure} width="1320" height="812" />
                      {i < 2 && (
                        <rect
                          x={i === 0 ? 271 : 556}
                          y="637"
                          width="34"
                          height="18"
                          fill="#fbf7e9"
                        />
                      )}
                    </svg>
                    {i < 3 && (
                      <path d={`M12 ${top + h + 2}h350`} stroke="#ded6bd" />
                    )}
                  </g>
                ))}
              </>
            )}
          </svg>
        </a>
        <figcaption>
          <span>
            <b>FIG. 01</b> {t("The rebuttal workspace", "审稿回复工作区")}
          </span>
          <a href={editable} download="rebuttalflow-features.excalidraw">
            <Maximize2 size={13} />
            {t("Editable figure", "可编辑源图")}
          </a>
        </figcaption>
      </figure>
      <EvidenceReplay />
      <details className="walkthrough">
        <summary>{t("Watch the package in action", "观看实际操作录屏")}</summary>
        <img src={walkthrough} loading="lazy" alt={t("Recorded CLI, local review desk and advisor feedback", "实录：命令行、本地审阅台与导师批注回流")} />
      </details>
      <section className="workflow-index" id="contributions">
        <small>02 / {t("WORKFLOW", "工作流")}</small>
        <h2>{t("What the workspace preserves", "从审稿问题到可核验的回复")}</h2>
        {[
          [
            t("Continuity and triage", "跨会话记忆与问题分流"),
            t(
              "A brief restores unresolved questions and deadlines. The priority map groups shared concerns; citation recon finds candidate papers for the author to verify.",
              "简报恢复未决问题与截止时间；优先级地图合并跨评审的共性问题，文献侦察找出候选来源，由作者核实。",
            ),
            "review plan",
          ],
          [
            t("Evidence and length control", "实验证据与限额写作"),
            t(
              "CSV bindings update tables and values across drafts. Save the full comparison first; check locked facts, anonymity and the posting limit before adopting a shorter version.",
              "同一 CSV 驱动多封稿件中的数字和表格。先写全对照、结果与边界，再检查短稿是否保住事实、满足匿名和本条消息的限额。",
            ),
            "review compress-check",
          ],
          [
            t("Advisor review and independent critique", "导师批注与独立复读"),
            t(
              "Bring passage-level comments back from an offline HTML file, or prepare a blind critique without internal notes. Only the author submits the local Markdown or TeX export.",
              "三栏审阅台对照原话与草稿；离线 HTML 的划词批注可导回。隔离红队不读取内部笔记。Markdown 或 TeX 仅本地导出，由作者提交。",
            ),
            "share",
          ],
        ].map(([title, body, cmd]) => (
          <div className="workflow-line" key={cmd}>
            <h3>{title}</h3>
            <p>{body}</p>
            <code>{cmd}</code>
          </div>
        ))}
      </section>
      <QuickstartCard />

      <a className="to-overview" href="#overview">
        <ArrowDown size={14} />
        {t("Back to overview", "返回概览")}
      </a>
    </div>
  );
}
