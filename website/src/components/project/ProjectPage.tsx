import { useState } from "react";
import { ArrowDown, Github, Maximize2, Terminal } from "lucide-react";
import { useText } from "../../data/i18n";
import { site } from "../../data/site";
import { QuickstartCard } from "../QuickstartCard";
import "../../styles/project.css";

const figure = new URL("../../../../docs/assets/rebuttalflow-features.png", import.meta.url).href;
const editable = new URL(
  "../../../../docs/assets/rebuttalflow-features.excalidraw",
  import.meta.url,
).href;

export function ProjectPage() {
  const t = useText();
  const [detail, setDetail] = useState(1);
  return (
    <div className="project-page">
      <section className="desk-hero" id="overview">
        <h1>RebuttalFlow</h1>
        <p className="desk-lead">
          {t(
            "Your experiments changed. Did your rebuttal?",
            "实验结果变了，你的审稿回复改对了吗？",
          )}
        </p>
        <p className="desk-sub">
          {t(
            "Sync results across OpenReview replies, see what changed and recheck your claims before submitting. Work locally, with or without a coding agent.",
            "同步多封回复里的实验结果，逐处查看变化，在提交前复核结论。可独立在本机使用，也可搭配编程 Agent。",
          )}
        </p>
        <div className="hero-resources">
          <a className="desk-action" href="#quickstart">
            <Terminal size={16} />
            {t("Quickstart", "快速开始")}
          </a>
          <a className="desk-secondary" href={site.repository}>
            <Github size={16} />
            GitHub
          </a>
        </div>
      </section>
      <figure className="desk-shot">
        <figcaption>
          {t(
            "Synthetic rerun: 78.4% to 70.0%, below the 72.6% baseline. After sync, R1 and R3 both need review.",
            "合成示例：补跑后准确率从 78.4% 降至 70.0%，低于 72.6% 的基线。同步后，R1 和 R3 都需复核。",
          )}
        </figcaption>
        <a href={import.meta.env.BASE_URL + "review-desk.png"} target="_blank" rel="noreferrer">
          <picture>
            <source
              media="(max-width: 599px)"
              srcSet={import.meta.env.BASE_URL + "review-reply.png"}
            />
            <img
              src={import.meta.env.BASE_URL + "review-desk.png"}
              width="1280"
              height="820"
              alt={t(
                "Response desk showing the changed retrieval result and review warning",
                "审阅台中的检索结果变化与复核提示",
              )}
            />
          </picture>
        </a>
      </figure>

      <QuickstartCard />
      <section className="workflow-index" id="contributions">
        <span className="band-kicker">{t("Author workflow", "作者工作流")}</span>
        <h2>{t("From the first review to the last rerun", "从收到评审到最后一次补跑")}</h2>
        {[
          [
            "01",
            t("Find shared questions", "找到共性问题"),
            t(
              "Group related questions from different reviewers. Check the original quotes and decide which comparisons would answer both.",
              "把不同审稿人的相关问题放在一起，对照原话，判断哪些问题可以用同一组实验来回答。",
            ),
            "review plan R1",
          ],
          [
            "02",
            t("Recheck the claim", "复核结论"),
            t(
              "After a rerun, sync bound CSV or JSON values. Compare versions and revise any conclusion that no longer fits the evidence.",
              "补跑后同步绑定的 CSV 或 JSON，对比两个版本，修正不再符合证据的结论。",
            ),
            "metric sync",
          ],
          [
            "03",
            t("Get a second reading", "请合作者复核"),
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

      <section className="case-intro" id="capabilities">
        <h2>{t("Does the result hold on every dataset?", "所有数据集上的结果都支持这句话吗？")}</h2>
        <p>
          {t(
            "A public paper, two reviewer questions and one counterexample. Compare an illustrative draft with the published results. This is an evidence exercise, not an automatic verdict.",
            "一篇公开论文，两条评审意见，一个反例。对照论文表格复核示例草稿。这是证据核对练习，不是工具自动给出的科学结论。",
          )}
        </p>
        <a href="#evidence-audit">
          {t("Read the Noise2Same case study", "查看 Noise2Same 公开案例")}
        </a>
      </section>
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
            <Maximize2 size={13} />
            {t("Editable figure", "可编辑源图")}
          </a>
        </figcaption>
      </figure>

      <a className="to-overview" href="#overview">
        <ArrowDown size={14} />
        {t("Back to overview", "返回概览")}
      </a>
    </div>
  );
}
