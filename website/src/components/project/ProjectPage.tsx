import { useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Download,
  FileSearch,
  FileCheck2,
  GitCompare,
  History,
  ListChecks,
  Maximize2,
  MessageSquareText,
  PanelsTopLeft,
  PenLine,
  RefreshCw,
  Rows3,
  Scissors,
  Terminal,
} from "lucide-react";
import { useText } from "../../data/i18n";
import { Panel, Tabs } from "../Controls";
import { QuickstartCard } from "../QuickstartCard";
import "../../styles/project.css";

const figure = new URL("../../../../docs/assets/rebuttalflow-features.png", import.meta.url).href;
const editable = new URL(
  "../../../../docs/assets/rebuttalflow-features.excalidraw",
  import.meta.url,
).href;

function DeskGallery() {
  const t = useText();
  const [selected, setSelected] = useState(0);
  const views = [
    {
      icon: PanelsTopLeft,
      name: t("Response desk", "写稿批注"),
      desktop: "response-desk.png",
      mobile: "response-note.png",
      size: [351, 434],
      caption: t(
        "An author selects a passage in the reply to R1 and asks for the accuracy gap in percentage points.",
        "作者选中给 R1 的回复，批注要求写清准确率相差多少个百分点。",
      ),
    },
    {
      icon: RefreshCw,
      name: t("Evidence sync", "证据同步"),
      desktop: "review-desk.png",
      mobile: "review-reply.png",
      size: [351, 621],
      caption: t(
        "A rerun drops accuracy from 78.4% to 70.0%, below the 72.6% baseline. After sync, R1 and R3 need review.",
        "补跑后准确率从 78.4% 降至 70.0%，低于 72.6% 的基线。同步后，R1 和 R3 都需复核。",
      ),
    },
    {
      icon: GitCompare,
      name: t("Version history", "版本对比"),
      desktop: "version-history.png",
      mobile: "version-diff.png",
      size: [339, 636],
      caption: t(
        "The saved versions show where the number changed. The author still needs to revise the conclusion.",
        "两个已保存版本标出了数字变化的位置。结论是否需要改写，仍由作者判断。",
      ),
    },
  ];
  const view = views[selected];
  const full = import.meta.env.BASE_URL + view.desktop;
  const expand = t("Open full screenshot", "查看完整截图");
  const sample = t("Synthetic example", "合成示例");
  return (
    <div className="desk-shot">
      <div className="gallery-bar">
        <Tabs
          id="desk"
          label={t("Response desk screenshots", "审阅台截图")}
          options={views.map(({ icon: Icon, name }) => (
            <>
              <Icon size={16} />
              {name}
            </>
          ))}
          selected={selected}
          onSelect={setSelected}
        />
        <span className="gallery-label">{sample}</span>
      </div>
      <Panel id="desk" selected={selected}>
        <figure>
          <a href={full} target="_blank" rel="noreferrer" aria-label={expand} title={expand}>
            <Maximize2 size={16} />
            <picture>
              <source
                media="(max-width: 599px)"
                srcSet={import.meta.env.BASE_URL + view.mobile}
                width={view.size[0]}
                height={view.size[1]}
              />
              <img src={full} width="1280" height="820" alt={view.name} />
            </picture>
          </a>
          <figcaption>
            <b>FIG. 01<span> / {sample}</span></b>
            {view.caption}
          </figcaption>
        </figure>
      </Panel>
    </div>
  );
}

function Workflow() {
  const t = useText();
  const steps = [
    [
      ListChecks,
      t("Prioritize shared questions", "梳理问题与优先级"),
      t(
        "Keep the original quotes. Group requests that one experiment could answer and spot questions with no linked reply.",
        "保留审稿原话，合并能用同一组实验回答的需求，找出还没关联回复的问题。",
      ),
    ],
    [
      FileSearch,
      t("Trace the evidence", "追溯论文与文献"),
      t(
        "Link a passage in the submitted PDF. Look up papers cited by reviewers and record how your work differs.",
        "定位投稿 PDF 中的对应段落，检索评审提到的文献，记录与本文的差异。",
      ),
    ],
    [
      History,
      t("Resume a session", "接续上次进度"),
      t(
        "Start a new session with the open questions, deadlines, character budgets and unresolved comments in one brief.",
        "换个会话，仍能用一份简报找回待答问题、截止日期、字符预算和未处理的批注。",
      ),
    ],
    [
      PenLine,
      t("Draft beside the review", "对照原话写稿"),
      t(
        "Edit Markdown alongside the review and feedback. Preview equations and compare your edits with previous versions.",
        "一边看原话和批注，一边编辑 Markdown，预览公式，对比自己或 Agent 保存的版本。",
      ),
    ],
    [
      Rows3,
      t("Update linked results", "同步多封回复"),
      t(
        "Bind numbers and tables to CSV or JSON. Run metric sync after a rerun and recheck claims against the new values.",
        "把数值和表格绑定到 CSV 或 JSON。补跑后手动同步，再对照新数据复核结论。",
      ),
    ],
    [
      Scissors,
      t("Check a shorter draft", "检查压缩稿"),
      t(
        "Keep the full answer. Check a shorter candidate for lost facts, removed bindings and character limits before saving.",
        "保留完整稿。保存短稿前，检查是否遗漏锁定事实、移除实验绑定或超过字数限制。",
      ),
    ],
    [
      MessageSquareText,
      t("Invite a second reading", "请人挑错"),
      t(
        "Collect comments on specific passages via offline HTML. An optional agent can critique replies without your internal notes.",
        "用离线 HTML 收回导师的划词批注。也可让 Agent 在不读取内部笔记的情况下模拟审稿。",
      ),
    ],
    [
      FileCheck2,
      t("Handle follow-ups and export", "处理追问并导出"),
      t(
        "Add follow-ups, check coverage and formatting, then export Markdown or a TeX skeleton locally. Only you submit.",
        "保留首轮原文，追加追问，检查覆盖和格式。本地导出 Markdown 或 TeX 骨架，由你本人提交。",
      ),
    ],
  ] as const;
  return (
    <section className="workflow-index" id="contributions">
      <span className="band-kicker">{t("Author workflow", "作者工作流")}</span>
      <h2>{t("From the first review to the final reply", "从收到评审到交付终稿")}</h2>
      <ol>
        {steps.map(([Icon, title, body]) => (
          <li className="workflow-line" key={title}>
            <Icon size={20} aria-hidden="true" />
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ProjectPage() {
  const t = useText();
  const [detail, setDetail] = useState(1);
  return (
    <div className="project-page">
      <section className="desk-hero" id="overview">
        <h1>
          Rebuttal<em>Flow</em>
        </h1>
        <p className="desk-lead">
          {t(
            "A local workspace for OpenReview rebuttals",
            "OpenReview 本地审稿回复工作台",
          )}
        </p>
        <p className="desk-sub">
          {t(
            "Organize reviewer questions, link replies to evidence and review edits together.",
            "梳理问题，对照证据写稿，和合作者审阅。",
          )}
          <br />
          {t(
            "Use it solo or with Claude Code, Codex or Cursor.",
            "可选接入 Claude Code、Codex 或 Cursor。",
          )}
        </p>
        <div className="hero-resources">
          <a className="desk-action" href="#quickstart">
            <Terminal size={17} />
            {t("Quickstart", "快速开始")}
          </a>
          <a className="desk-secondary" href="#evidence-audit">
            <BookOpen size={16} />
            {t("Read case study", "查看公开案例")}
          </a>
        </div>
      </section>
      <DeskGallery />
      <Workflow />
      <section className="case-intro" id="capabilities">
        <span className="band-kicker">{t("Public case study", "公开案例")} / Noise2Same</span>
        <h2>{t("Does the result hold on every dataset?", "每个数据集都支持这句结论吗？")}</h2>
        <p>
          {t(
            "Two reviewer questions, one draft and a counterexample in the published results. Check the draft against the paper, one row at a time.",
            "两条评审意见，一份示例草稿，论文表格中却有一个反例。逐行对照公开结果，看看哪句话需要改。",
          )}
        </p>
        <a href="#evidence-audit">
          {t("Compare the evidence", "对照原文核查")} <ArrowRight size={16} />
        </a>
      </section>
      <QuickstartCard />
      <figure id="architecture" className="feature-plate">
        <div className="plate-selector" role="group" aria-label={t("Figure detail", "功能图局部")}>
          {[
            t("01 Review", "01 评审"),
            t("02 Evidence", "02 证据"),
            t("03 Reply", "03 回复"),
            t("04 Handoff", "04 交付"),
          ].map((name, i) => (
            <button key={i} aria-pressed={detail === i} onClick={() => setDetail(i)}>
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
              fetchPriority="low"
              alt={t(
                "Review questions feed evidence-linked replies. When a CSV changes, both replies update; the author reviews, compresses and exports.",
                "审稿问题关联实验表；同一结果同时刷新两封回复，作者复核、压缩并导出。",
              )}
            />
            <svg
              className="plate-crop"
              aria-hidden="true"
              viewBox={
                ["5 105 365 429", "386 105 514 429", "916 105 399 429", "0 0 374 445"][detail]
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
                      <svg x="4" y={top} width={w} height={h} viewBox={`${x} ${y} ${w} ${h}`}>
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
                      {i < 3 && <path d={`M12 ${top + h + 2}h350`} stroke="#ded6bd" />}
                    </g>
                  ))}
                </>
              )}
            </svg>
          </a>
        </div>
        <figcaption>
          <span>
            <b>FIG. 02</b> {t("The rebuttal workspace", "审稿回复工作区")}
          </span>
          <a href={editable} download="rebuttalflow-features.excalidraw">
            <Download size={13} />
            {t("Editable figure", "可编辑源图")}
          </a>
        </figcaption>
      </figure>

      <a className="to-overview" href="#overview">
        <ArrowUp size={14} />
        {t("Back to overview", "返回概览")}
      </a>
    </div>
  );
}
