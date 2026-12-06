import { readBuildContent } from "@/lib/buildContent";

/**
 * /agem_homepage/llms.txt — 검색엔진·AI 크롤러용 연구실 요약 (화면 메뉴에는 노출하지 않음)
 * 빌드 시 content.json(professor) 에서 생성 → 월간 Scopus 자동 갱신과 수치·기준일이 항상 일치.
 * 문구는 교수 페이지 meta description 에 쓰인 승인 문구만 재사용한다.
 */
export const dynamic = "force-static";

const SITE = "https://agem.pknu.ac.kr/agem_homepage";

const fmt = (n: unknown, digits?: number) =>
  typeof n === "number" && Number.isFinite(n)
    ? digits === undefined
      ? n.toLocaleString("en-US")
      : n.toFixed(digits)
    : null;

function line(label: string, value: string | null, suffix = "") {
  return value === null ? null : `- ${label}: ${value}${suffix}`;
}

function build(): string {
  // fail-closed: 교수 데이터나 지표가 깨졌으면 조용히 빠뜨리지 않고 빌드를 실패시킨다 (배포 중단 → 기존 온라인 유지)
  const raw = readBuildContent(["professor"]).professor;
  const p: any = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!p || typeof p !== "object") throw new Error("[llms.txt] professor 데이터 없음");
  const g = p.scholarMetrics || {};
  const s = p.scopusMetrics || {};
  const v = p.scivalMetrics || {};
  const num = (o: any, k: string, where: string) => {
    if (typeof o[k] !== "number" || !Number.isFinite(o[k])) throw new Error(`[llms.txt] ${where}.${k} 값이 숫자가 아님`);
  };
  for (const k of ["documents", "citations", "hIndex"]) num(s, k, "scopusMetrics");
  for (const k of ["citations", "hIndex", "i10Index"]) num(g, k, "scholarMetrics");
  for (const k of ["outputs", "citations", "hIndex", "citationsPerPublication", "fwciMean", "fwciMedian", "top10CitationPct", "top10JournalPct", "intlCollabPct"])
    num(v, k, "scivalMetrics");
  const topics: any[] = Array.isArray(v.topTopics) ? v.topTopics : [];
  for (const t of topics) {
    if (!t || typeof t.topic !== "string" || !t.topic.trim() || typeof t.id !== "string") throw new Error("[llms.txt] topTopics 항목 오류");
    for (const k of ["outputs", "fwci", "prominence"]) num(t, k, `topTopics(${t.id})`);
  }
  for (const [o, w] of [[s, "scopusMetrics"], [g, "scholarMetrics"], [v, "scivalMetrics"]] as const)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String((o as any).asOf))) throw new Error(`[llms.txt] ${w}.asOf 형식 오류`);

  const out: (string | null)[] = [
    "# AI & Green Energy Material Lab. (AGEM), Pukyong National University",
    "",
    "> Research group led by Prof. Min Ho Seo (서민호) at the Department of Nanoconvergence Engineering, Pukyong National University, Busan, Republic of Korea.",
    "> An experiment-driven group that performs catalyst synthesis, electrochemical testing, DFT calculations, and machine learning to develop electrocatalysts and electrodes for fuel cells, water electrolysis, and metal-air batteries.",
    "> The group also contributes computation and AI expertise to collaborative studies with partner research groups.",
    "",
    "## Principal investigator",
    "- Name: Min Ho Seo (서민호; also published as Min-Ho Seo)",
    `- Position: ${p.position || "Associate Professor"}, Department of Nanoconvergence Engineering, Pukyong National University`,
    "- Ph.D. in Materials Science and Engineering, Gwangju Institute of Science and Technology (GIST)",
    `- Profile: ${SITE}/members/professor`,
    "",
    "## Researcher identifiers",
    "- ORCID: https://orcid.org/0000-0003-3910-4512",
    "- Scopus Author ID 57217609397: https://www.scopus.com/authid/detail.uri?authorId=57217609397",
    "- Google Scholar: https://scholar.google.com/citations?user=CzcGMQUAAAAJ",
    "- ResearchGate: https://www.researchgate.net/profile/Min-Ho-Seo-2",
    "",
    "## Research impact",
  ];

  if (g.asOf) {
    out.push(
      "",
      `### Google Scholar (as of ${g.asOf})`,
      line("Citations", fmt(g.citations)),
      line("h-index", fmt(g.hIndex)),
      line("i10-index", fmt(g.i10Index))
    );
  }
  if (s.asOf) {
    out.push(
      "",
      `### Scopus (as of ${s.asOf}; updated monthly)`,
      line("Documents", fmt(s.documents)),
      line("Citations", fmt(s.citations)),
      line("h-index", fmt(s.hIndex)),
      "- Note: some publications are not indexed in Scopus; see the full publication list below."
    );
  }
  if (v.asOf) {
    out.push(
      "",
      `### Elsevier SciVal (as of ${v.asOf}${v.period ? `; publication years ${v.period}` : ""})`,
      line("Scholarly Output", fmt(v.outputs)),
      line("Total Citations", fmt(v.citations)),
      line("h-index", fmt(v.hIndex)),
      line("Citations per Publication", fmt(v.citationsPerPublication, 1)),
      line("Field-Weighted Citation Impact (Mean)", fmt(v.fwciMean, 2), " (world average = 1.00)"),
      line("Field-Weighted Citation Impact (Median)", fmt(v.fwciMedian, 2)),
      line("Outputs in Top 10% Citation Percentiles (field-weighted)", fmt(v.top10CitationPct, 1), "%"),
      line("Publications in Top 10% Journal Percentiles (CiteScore)", fmt(v.top10JournalPct, 1), "%"),
      line("International Collaboration", fmt(v.intlCollabPct, 1), "%"),
      "- Source: Elsevier SciVal (https://www.scival.com/)"
    );
    if (topics.length) {
      out.push(
        "",
        `### Top research topics by scholarly output (Elsevier SciVal, as of ${v.asOf})`,
        "Topic prominence percentile is worldwide (higher = more prominent topic).",
        ...topics.map(
          (t) =>
            `- ${t.topic} (${t.id}): ${t.outputs} publications, FWCI ${Number(t.fwci).toFixed(2)}, ` +
            `topic prominence percentile ${t.prominence}`
        )
      );
    }
  }

  out.push(
    "",
    "## Key pages",
    `- [Professor profile](${SITE}/members/professor)`,
    `- [Full journal publication list](${SITE}/achievements/journals)`,
    `- [Research overview](${SITE}/research)`,
    `- [Green energy materials](${SITE}/research/green-energy-materials)`,
    `- [AI & computational chemistry](${SITE}/research/ai-computational-chemistry)`,
    `- [Members](${SITE}/members/current-members)`,
    `- [Contact](${SITE}/contact)`,
    ""
  );
  return out.filter((l) => l !== null).join("\n");
}

export function GET() {
  return new Response(build(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
