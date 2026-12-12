import { createContext, useContext } from "react";

export type Language = "en" | "zh";
export const LanguageContext = createContext<Language>("en");
export type Pair = readonly [string, string];
export const useText = () => {
  const language = useContext(LanguageContext);
  return (en: string, zh: string) => (language === "en" ? en : zh);
};
export const auditSection = "evidence-audit";
export const sections = [
  ["overview", "Overview", "概览"],
  ["quickstart", "Quickstart", "快速开始"],
  ["contributions", "Workflow", "工作流"],
  [auditSection, "Case study", "公开案例"],
  ["architecture", "Feature map", "功能图"],
] as const;
