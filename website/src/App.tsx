import { useEffect, useState } from "react";
import { auditSection, LanguageContext, type Language } from "./data/i18n";
import { AuditCase } from "./components/AuditCase";
import { ProjectPage } from "./components/project/ProjectPage";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
const auditHash = "#" + auditSection;

export function App() {
  const [lang, change] = useState<Language>("en");
  const [hash, setHash] = useState(location.hash);
  const casePage = hash === auditHash;
  useEffect(() => {
    const navigate = () => setHash(location.hash);
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    if (casePage) {
      window.scrollTo(0, 0);
      document.getElementById("audit-heading")?.focus({ preventScroll: true });
    } else if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [casePage, hash]);
  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    document.title = casePage
      ? "Noise2Same | RebuttalFlow"
      : lang === "en"
        ? "RebuttalFlow | A local workspace for OpenReview rebuttals"
        : "RebuttalFlow | OpenReview 本地审稿回复工作台";
  }, [casePage, lang]);
  return (
    <LanguageContext.Provider value={lang}>
      <div id="top" />
      <Header {...{ lang, change, casePage, hash }} />
      <main id="main" className="wrap" tabIndex={-1}>
        {casePage ? <AuditCase /> : <ProjectPage />}
      </main>
      <Footer casePage={casePage} />
    </LanguageContext.Provider>
  );
}
