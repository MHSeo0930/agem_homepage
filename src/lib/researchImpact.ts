/**
 * 연구 지표 공통 로더 (서버 전용) — /llms.txt 와 /research-impact 가 같은 값을 쓰도록 한 곳에서 읽고 검증한다.
 * 원본: data/content.json professor.{scholarMetrics, scopusMetrics, scivalMetrics}
 * fail-closed: 필수 값이 깨졌으면 throw → 빌드 실패 → 배포 중단(온라인은 기존 상태 유지).
 */
import { readBuildContent } from "@/lib/buildContent";

export const SITE = "https://agem.pknu.ac.kr/agem_homepage";
export const PROFILE_URL = `${SITE}/members/professor`;
export const IMPACT_URL = `${SITE}/research-impact`;

export const LAB_SUMMARY = [
  "Research group led by Prof. Min Ho Seo (서민호) at the Department of Nanoconvergence Engineering, Pukyong National University, Busan, Republic of Korea.",
  "An experiment-driven group that performs catalyst synthesis, electrochemical testing, DFT calculations, and machine learning to develop electrocatalysts and electrodes for fuel cells, water electrolysis, and metal-air batteries.",
  "The group also contributes computation and AI expertise to collaborative studies with partner research groups.",
];

export const IDENTIFIERS = [
  { label: "ORCID", url: "https://orcid.org/0000-0003-3910-4512" },
  { label: "Scopus Author ID 57217609397", url: "https://www.scopus.com/authid/detail.uri?authorId=57217609397" },
  { label: "Google Scholar", url: "https://scholar.google.com/citations?user=CzcGMQUAAAAJ" },
  { label: "ResearchGate", url: "https://www.researchgate.net/profile/Min-Ho-Seo-2" },
];

export const KEY_PAGES = [
  { label: "Professor profile", url: PROFILE_URL },
  { label: "Full journal publication list", url: `${SITE}/achievements/journals` },
  { label: "Research overview", url: `${SITE}/research` },
  { label: "Green energy materials", url: `${SITE}/research/green-energy-materials` },
  { label: "AI & computational chemistry", url: `${SITE}/research/ai-computational-chemistry` },
  { label: "Members", url: `${SITE}/members/current-members` },
  { label: "Contact", url: `${SITE}/contact` },
];

export type Topic = { topic: string; id: string; outputs: number; fwci: number; prominence: number };
export type Impact = {
  position: string;
  scholar: { citations: number; hIndex: number; i10Index: number; asOf: string };
  scopus: { documents: number; citations: number; hIndex: number; asOf: string };
  scival: {
    outputs: number;
    citations: number;
    hIndex: number;
    citationsPerPublication: number;
    fwciMean: number;
    fwciMedian: number;
    top10CitationPct: number;
    top10JournalPct: number;
    intlCollabPct: number;
    period?: string;
    asOf: string;
    topTopics: Topic[];
  };
};

function num(o: any, k: string, where: string) {
  if (!o || typeof o[k] !== "number" || !Number.isFinite(o[k])) throw new Error(`[research-impact] ${where}.${k} 값이 숫자가 아님`);
}
function date(o: any, where: string) {
  if (!o || !/^\d{4}-\d{2}-\d{2}$/.test(String(o.asOf))) throw new Error(`[research-impact] ${where}.asOf 형식 오류`);
}

export function loadImpact(): Impact {
  const raw = readBuildContent(["professor"]).professor;
  const p: any = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!p || typeof p !== "object") throw new Error("[research-impact] professor 데이터 없음");
  const g = p.scholarMetrics, s = p.scopusMetrics, v = p.scivalMetrics;
  for (const k of ["citations", "hIndex", "i10Index"]) num(g, k, "scholarMetrics");
  for (const k of ["documents", "citations", "hIndex"]) num(s, k, "scopusMetrics");
  for (const k of ["outputs", "citations", "hIndex", "citationsPerPublication", "fwciMean", "fwciMedian", "top10CitationPct", "top10JournalPct", "intlCollabPct"])
    num(v, k, "scivalMetrics");
  date(g, "scholarMetrics");
  date(s, "scopusMetrics");
  date(v, "scivalMetrics");
  const topics: Topic[] = Array.isArray(v.topTopics) ? v.topTopics : [];
  for (const t of topics) {
    if (!t || typeof t.topic !== "string" || !t.topic.trim() || typeof t.id !== "string") throw new Error("[research-impact] topTopics 항목 오류");
    for (const k of ["outputs", "fwci", "prominence"]) num(t, k, `topTopics(${t.id})`);
  }
  return {
    position: typeof p.position === "string" && p.position.trim() ? p.position.trim() : "Associate Professor",
    scholar: g,
    scopus: s,
    scival: { ...v, topTopics: topics },
  };
}

export const n0 = (n: number) => n.toLocaleString("en-US");
