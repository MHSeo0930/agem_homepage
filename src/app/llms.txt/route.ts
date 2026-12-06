import { loadImpact, LAB_SUMMARY, IDENTIFIERS, KEY_PAGES, PROFILE_URL, IMPACT_URL, n0 } from "@/lib/researchImpact";

/**
 * /agem_homepage/llms.txt — 검색엔진·AI 크롤러용 연구실 요약 (사람이 보는 화면에는 링크 없음)
 * 같은 내용의 HTML 판: /agem_homepage/research-impact (AI 웹 도구가 .txt 를 못 여는 경우 대비)
 * 값은 src/lib/researchImpact.ts 에서 content.json 으로부터 읽고 검증(fail-closed).
 */
export const dynamic = "force-static";

function build(): string {
  const { position, scholar: g, scopus: s, scival: v } = loadImpact();
  const out: string[] = [
    "# AI & Green Energy Material Lab. (AGEM), Pukyong National University",
    "",
    ...LAB_SUMMARY.map((l) => `> ${l}`),
    "",
    "## Principal investigator",
    "- Name: Min Ho Seo (서민호; also published as Min-Ho Seo)",
    `- Position: ${position}, Department of Nanoconvergence Engineering, Pukyong National University`,
    "- Ph.D. in Materials Science and Engineering, Gwangju Institute of Science and Technology (GIST)",
    `- Profile: ${PROFILE_URL}`,
    `- Research impact page (HTML version of this file): ${IMPACT_URL}`,
    "",
    "## Researcher identifiers",
    ...IDENTIFIERS.map((i) => `- ${i.label}: ${i.url}`),
    "",
    "## Research impact",
    "",
    `### Google Scholar (as of ${g.asOf})`,
    `- Citations: ${n0(g.citations)}`,
    `- h-index: ${g.hIndex}`,
    `- i10-index: ${g.i10Index}`,
    "",
    `### Scopus (as of ${s.asOf}; updated monthly)`,
    `- Documents: ${n0(s.documents)}`,
    `- Citations: ${n0(s.citations)}`,
    `- h-index: ${s.hIndex}`,
    "- Note: some publications are not indexed in Scopus; see the full publication list below.",
    "",
    `### Elsevier SciVal (as of ${v.asOf}${v.period ? `; publication years ${v.period}` : ""})`,
    `- Scholarly Output: ${n0(v.outputs)}`,
    `- Total Citations: ${n0(v.citations)}`,
    `- h-index: ${v.hIndex}`,
    `- Citations per Publication: ${v.citationsPerPublication.toFixed(1)}`,
    `- Field-Weighted Citation Impact (Mean): ${v.fwciMean.toFixed(2)} (world average = 1.00)`,
    `- Field-Weighted Citation Impact (Median): ${v.fwciMedian.toFixed(2)}`,
    `- Outputs in Top 10% Citation Percentiles (field-weighted): ${v.top10CitationPct.toFixed(1)}%`,
    `- Publications in Top 10% Journal Percentiles (CiteScore): ${v.top10JournalPct.toFixed(1)}%`,
    `- International Collaboration: ${v.intlCollabPct.toFixed(1)}%`,
    "- Source: Elsevier SciVal (https://www.scival.com/)",
  ];
  if (v.topTopics.length) {
    out.push(
      "",
      `### Top research topics by scholarly output (Elsevier SciVal, as of ${v.asOf})`,
      "Topic prominence percentile is worldwide (higher = more prominent topic).",
      ...v.topTopics.map(
        (t) => `- ${t.topic} (${t.id}): ${t.outputs} publications, FWCI ${t.fwci.toFixed(2)}, topic prominence percentile ${t.prominence}`
      )
    );
  }
  out.push("", "## Key pages", ...KEY_PAGES.map((k) => `- [${k.label}](${k.url})`), "");
  return out.join("\n");
}

export function GET() {
  return new Response(build(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
