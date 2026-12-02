import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Compass,
  FileSearch,
  GitCompareArrows,
  Layers,
  Maximize2,
  PlayCircle,
  Scale,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useText } from "../../data/i18n";
import { source } from "../../data/site";
import { Panel, Tabs } from "../Controls";
import { QuickstartCard } from "../QuickstartCard";
import "../../styles/project.css";

const walkthrough = new URL(
  "../../../../docs/assets/review-walkthrough.gif",
  import.meta.url,
).href;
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
  const deltaText = step
    ? t("−2.6% vs baseline", "低于基线 2.6%")
    : t("+5.8% vs baseline", "高于基线 5.8%");
  return (
    <section className="desk-band" id="mechanism">
      <div className="desk-title">
        <span className="band-kicker">{t("Live metric binding", "活数据联动")}</span>
        <h2>{t("One CSV. Two replies.", "一份 CSV，两封回复。")}</h2>
        <p>
          {t(
            "R1 and R3 cite the same retrieval experiment. When a rerun finishes, RebuttalFlow refreshes both drafts and tables together—and flags the conclusion for the author to revisit.",
            "R1 和 R3 引用同一组检索实验。重跑结束后，RebuttalFlow 同步刷新两封回复里的数字和表格，并提醒作者重新审视结论。",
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
            <span>retrieval.csv</span>
            <span className={"replay-delta tone-" + step}>{deltaText}</span>
          </div>
          <dl>
            <div>
              <dt>{t("Matched baseline", "匹配的基线")}</dt>
              <dd>72.6%</dd>
            </div>
            <div>
              <dt>{t("With retrieval", "启用检索")}</dt>
              <dd className={step ? "shifted" : ""}>
                {step ? "70.0%" : "78.4%"}
              </dd>
            </div>
          </dl>
          <div className={"replay-conclusion tone-" + step}>
            <div className="replay-targets">
              <small>R1 + R3</small>
              <span className="replay-badge">
                {
                  [
                    t("Synced", "已同步"),
                    t("Drift flagged", "已标漂移"),
                    t("Qualified", "已修订"),
                  ][step]
                }
              </span>
            </div>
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

function CapabilityShowcase() {
  const t = useText();
  const items = [
    {
      tone: "lilac",
      icon: Layers,
      title: t("Cross-session memory", "跨会话零失忆简报"),
      body: t(
        "Restore unresolved concerns, reviewer stances, deadlines, char budgets, and drift alerts in one compact brief whenever you open a fresh Codex or Claude Code session.",
        "新开 Codex 或 Claude Code 会话时，一键恢复未决问题、各审稿人口径、截止时间、剩余字符预算与漂移提醒，告别翻找旧聊天记录。",
      ),
      cmd: "rebuttal brief",
    },
    {
      tone: "sky",
      icon: Compass,
      title: t("Citation recon & priority map", "缺失文献侦察与 ROI 地图"),
      body: t(
        "Extract named missing works with arXiv, Semantic Scholar, and GitHub repo probes (offline mode supported), and group overlapping reviewer asks so one experiment covers multiple letters.",
        "自动提取评审点名的论文并查证 arXiv、Semantic Scholar 与开源代码仓（支持离线模式），按跨审稿人重叠度排序，用一组实验回应多位审稿人。",
      ),
      cmd: "rebuttal recon · map",
    },
    {
      tone: "mint",
      icon: GitCompareArrows,
      title: t("Live CSV / JSON metrics", "实验活数字与表格绑定"),
      body: t(
        "Bind local CSV or JSON outputs once via template tokens. Late seeds and reruns update every linked table and value together while flagging reversals or large shifts.",
        "通过模板占位符绑定本地 CSV / JSON 实验产出。补跑 Seed 或重跑后一键联动刷新所有关联表格与数字，结论反转时主动标红提醒。",
      ),
      cmd: "rebuttal metric sync",
    },
    {
      tone: "peach",
      icon: Scale,
      title: t("Write full, compress safely", "先写全证据，再精准压字"),
      body: t(
        "Save the complete comparison first, then test shorter candidates against exact UTF-16 OpenReview limits, locked facts, LaTeX macro leaks, anonymity cues, and full coverage.",
        "先保存含对照与例外的完整稿，再按精确 UTF-16 OpenReview 限额核验短稿候选，确保锁定事实不丢、无 LaTeX 宏残留且不泄露匿名信息。",
      ),
      cmd: "rebuttal check",
    },
    {
      tone: "straw",
      icon: FileSearch,
      title: t("Three-pane desk & advisor HTML", "三栏审阅台与离线导师页"),
      body: t(
        "Read reviews, frozen PDF anchors, live metrics, and drafts side by side locally. Export a single offline HTML file for advisor passage comments and import the JSON back to your agent.",
        "本机三栏对照审稿原话、冻结 PDF、活数据与回复；一键导出零外链单文件 HTML 给导师划词批注，导回 JSON 后交给 Agent 精准修改。",
      ),
      cmd: "rebuttal ui · share",
    },
    {
      tone: "sage",
      icon: ShieldCheck,
      title: t("Blinded critique & follow-ups", "隔离红队盲测与多轮追问"),
      body: t(
        "Build a clean reviewer or AC critique packet with zero internal notes to counter sycophancy, append round-two discussion questions in place, and export local Markdown or TeX.",
        "按白名单生成不含内部笔记的审稿人/AC 盲测包；进入二轮讨论时无痛追加追问；最终仅本地导出 Markdown 或 TeX，由作者亲自提交。",
      ),
      cmd: "redteam · review",
    },
  ];
  return (
    <section className="capability-section" id="capabilities">
      <div className="capability-head">
        <span className="band-kicker">
          {t("Built for coding agents", "专为 Coding Agent 打造")}
        </span>
        <h2>
          {t(
            "Six tools that remove rebuttal friction",
            "六项核心能力，打通 7 天 Rebuttal 断点",
          )}
        </h2>
        <p>
          {t(
            "Keep your own editor, cluster scripts, and coding agent. RebuttalFlow sits quietly in .rebuttal/ as a local workspace and 10-tool MCP server.",
            "继续用你习惯的编辑器、集群脚本和 Coding Agent。RebuttalFlow 以本地 .rebuttal/ 目录与 10 个 MCP 工具静默协同，零锁定、零内置模型密钥。",
          )}
        </p>
      </div>
      <div className="capability-grid">
        {items.map(({ tone, icon: Icon, title, body, cmd }) => (
          <article className={"cap-card cap-" + tone} key={cmd}>
            <div className="cap-top">
              <span className="cap-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <code>{cmd}</code>
            </div>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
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
          <span>{t("Local-first workspace · v0.3", "本地优先工作区 · v0.3")}</span>
          <span>{t("Claude Code · Codex · Cursor", "Claude Code · Codex · Cursor")}</span>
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
            "A local review desk and MCP workspace for authors, Codex, and Claude Code. Keep cross-session memory, live experiment tables, counterexamples, and OpenReview limits in sync.",
            "给作者、Codex 与 Claude Code 共用的本机审阅台与 MCP 工作区。让跨会话记忆、实验活表格、反例边界与 OpenReview 字符上限始终同步。",
          )}
        </p>
        <div className="hero-resources">
          <a className="desk-action" href="./review-demo.html">
            <BookOpen size={17} />
            {t("Open an advisor pack", "打开导师审阅页")}
          </a>
          <a className="desk-secondary" href="#quickstart">
            <Terminal size={16} />
            {t("Local quickstart", "本机快速开始")}
          </a>
        </div>
        <ul className="hero-facts" aria-label={t("Workspace highlights", "工作区特性")}>
          <li>{t("10 MCP tools + CLI", "10 个 MCP 工具 + CLI")}</li>
          <li>{t("Frozen PDF read-only", "冻结 PDF 只读参考")}</li>
          <li>{t("Offline HTML advisor review", "离线单文件导师批注")}</li>
          <li>{t("Local export only", "仅本地导出，作者亲自提交")}</li>
        </ul>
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
        <div className="plate-frame">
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
        </div>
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
        <summary>
          <PlayCircle size={17} aria-hidden="true" />
          <span>{t("Watch the package in action", "观看实际操作录屏")}</span>
          <small>
            {t(
              "Brief → CSV sync → compression check → advisor feedback",
              "简报恢复 → 实验同步 → 压字核验 → 导师批注回流",
            )}
          </small>
        </summary>
        <div className="walkthrough-body">
          <img
            src={walkthrough}
            loading="lazy"
            alt={t(
              "Recorded CLI, local review desk and advisor feedback",
              "实录：命令行、本地审阅台与导师批注回流",
            )}
          />
        </div>
      </details>

      <CapabilityShowcase />

      <section className="workflow-index" id="contributions">
        <span className="band-kicker">{t("End-to-end flow", "端到端闭环")}</span>
        <h2>{t("What the workspace preserves", "从审稿问题到可核验的回复")}</h2>
        {[
          [
            "01",
            t("Continuity and triage", "跨会话记忆与问题分流"),
            t(
              "A brief restores unresolved questions and deadlines. The priority map groups shared concerns; citation recon finds candidate papers for the author to verify.",
              "简报恢复未决问题与截止时间；优先级地图合并跨评审的共性问题，文献侦察找出候选来源，由作者核实。",
            ),
            "review plan",
          ],
          [
            "02",
            t("Evidence and length control", "实验证据与限额写作"),
            t(
              "CSV bindings update tables and values across drafts. Save the full comparison first; check locked facts, anonymity and the posting limit before adopting a shorter version.",
              "同一 CSV 驱动多封稿件中的数字和表格。先写全对照、结果与边界，再检查短稿是否保住事实、满足匿名和本条消息的限额。",
            ),
            "review compress-check",
          ],
          [
            "03",
            t("Advisor review and independent critique", "导师批注与独立复读"),
            t(
              "Bring passage-level comments back from an offline HTML file, or prepare a blind critique without internal notes. Only the author submits the local Markdown or TeX export.",
              "三栏审阅台对照原话与草稿；离线 HTML 的划词批注可导回。隔离红队不读取内部笔记。Markdown 或 TeX 仅本地导出，由作者提交。",
            ),
            "share",
          ],
        ].map(([num, title, body, cmd]) => (
          <div className="workflow-line" key={cmd}>
            <div className="workflow-step">
              <span className="step-num">{num}</span>
              <h3>{title}</h3>
            </div>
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
