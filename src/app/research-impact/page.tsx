import type { Metadata } from "next";
import { loadImpact, LAB_SUMMARY, IDENTIFIERS, KEY_PAGES, PROFILE_URL, IMPACT_URL, SITE, n0 } from "@/lib/researchImpact";

/**
 * /agem_homepage/research-impact — llms.txt 의 HTML 판 (AI 웹 도구가 .txt 를 못 여는 경우 대비).
 * 사람이 보는 메뉴·화면에는 링크하지 않는다(사용자 요청). sitemap·JSON-LD·head 링크로만 발견.
 * 이 페이지에는 지표가 실제로 표시되므로, 같은 값을 이 페이지 JSON-LD 에 넣어도 화면 일치 원칙을 지킨다.
 */
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Research Impact – Min Ho Seo (서민호) | Pukyong National University",
  description:
    "Research impact of Prof. Min Ho Seo's experiment-driven electrocatalysis group at Pukyong National University: " +
    "Google Scholar, Scopus and Elsevier SciVal metrics with sources and dates, researcher identifiers, and top research topics.",
  alternates: {
    canonical: IMPACT_URL,
    types: { "text/plain": `${SITE}/llms.txt` },
  },
};

const th = "py-1.5 pr-4 text-left font-medium text-gray-600 align-top";
const td = "py-1.5 text-gray-900";

export default function ResearchImpactPage() {
  const { position, scholar: g, scopus: s, scival: v } = loadImpact();

  const summary =
    `Google Scholar (as of ${g.asOf}): ${n0(g.citations)} citations, h-index ${g.hIndex}, i10-index ${g.i10Index}. ` +
    `Scopus (as of ${s.asOf}): ${n0(s.documents)} documents, ${n0(s.citations)} citations, h-index ${s.hIndex}. ` +
    `Elsevier SciVal (as of ${v.asOf}): Field-Weighted Citation Impact ${v.fwciMean.toFixed(2)} (median ${v.fwciMedian.toFixed(2)}), ` +
    `${v.citationsPerPublication.toFixed(1)} citations per publication, ${v.top10CitationPct.toFixed(1)}% of outputs in the top 10% citation percentiles, ` +
    `${v.top10JournalPct.toFixed(1)}% of publications in top 10% journal percentiles (CiteScore), ${v.intlCollabPct.toFixed(1)}% international collaboration.`;

  const latest = [g.asOf, s.asOf, v.asOf].sort().pop();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${IMPACT_URL}#page`,
        url: IMPACT_URL,
        name: "Research Impact – Min Ho Seo",
        description: summary,
        about: { "@id": `${PROFILE_URL}#person` },
        isPartOf: { "@type": "WebSite", url: SITE },
        keywords: v.topTopics.map((t) => t.topic),
        dateModified: latest,
      },
      {
        "@type": "Person",
        "@id": `${PROFILE_URL}#person`,
        name: "Min Ho Seo",
        alternateName: ["서민호", "Min-Ho Seo"],
        jobTitle: position,
        url: PROFILE_URL,
        identifier: [
          { "@type": "PropertyValue", propertyID: "ORCID", value: "0000-0003-3910-4512" },
          { "@type": "PropertyValue", propertyID: "Scopus Author ID", value: "57217609397" },
        ],
        sameAs: IDENTIFIERS.map((i) => i.url),
      },
    ],
  };

  return (
    <article className="container mx-auto max-w-3xl px-4 py-12 text-sm leading-relaxed">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <h1 className="text-2xl font-bold text-gray-900">Research Impact – Min Ho Seo (서민호)</h1>
      <p className="mt-1 text-gray-600">
        AI &amp; Green Energy Material Lab. (AGEM), Department of Nanoconvergence Engineering, Pukyong National University
      </p>

      <section className="mt-6 space-y-2 text-gray-800">
        {LAB_SUMMARY.map((l) => (
          <p key={l}>{l}</p>
        ))}
      </section>

      <h2 className="mt-8 text-lg font-semibold text-gray-900">Principal investigator</h2>
      <ul className="mt-2 list-disc pl-5 text-gray-800">
        <li>Min Ho Seo (서민호; also published as Min-Ho Seo)</li>
        <li>{position}, Department of Nanoconvergence Engineering, Pukyong National University</li>
        <li>Ph.D. in Materials Science and Engineering, Gwangju Institute of Science and Technology (GIST)</li>
        <li>
          Profile: <a className="text-indigo-600 underline" href={PROFILE_URL}>{PROFILE_URL}</a>
        </li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold text-gray-900">Researcher identifiers</h2>
      <ul className="mt-2 list-disc pl-5">
        {IDENTIFIERS.map((i) => (
          <li key={i.url}>
            {i.label}:{" "}
            <a className="text-indigo-600 underline" href={i.url} target="_blank" rel="noopener noreferrer">
              {i.url}
            </a>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-lg font-semibold text-gray-900">Research impact</h2>

      <h3 className="mt-4 font-semibold text-gray-900">Google Scholar (as of {g.asOf})</h3>
      <table className="mt-1">
        <tbody>
          <tr><th className={th}>Citations</th><td className={td}>{n0(g.citations)}</td></tr>
          <tr><th className={th}>h-index</th><td className={td}>{g.hIndex}</td></tr>
          <tr><th className={th}>i10-index</th><td className={td}>{g.i10Index}</td></tr>
        </tbody>
      </table>

      <h3 className="mt-4 font-semibold text-gray-900">Scopus (as of {s.asOf}; updated monthly)</h3>
      <table className="mt-1">
        <tbody>
          <tr><th className={th}>Documents</th><td className={td}>{n0(s.documents)}</td></tr>
          <tr><th className={th}>Citations</th><td className={td}>{n0(s.citations)}</td></tr>
          <tr><th className={th}>h-index</th><td className={td}>{s.hIndex}</td></tr>
        </tbody>
      </table>
      <p className="mt-1 text-gray-600">Some publications are not indexed in Scopus; see the full publication list.</p>

      <h3 className="mt-4 font-semibold text-gray-900">
        Elsevier SciVal (as of {v.asOf}
        {v.period ? `; publication years ${v.period}` : ""})
      </h3>
      <table className="mt-1">
        <tbody>
          <tr><th className={th}>Scholarly Output</th><td className={td}>{n0(v.outputs)}</td></tr>
          <tr><th className={th}>Total Citations</th><td className={td}>{n0(v.citations)}</td></tr>
          <tr><th className={th}>h-index</th><td className={td}>{v.hIndex}</td></tr>
          <tr><th className={th}>Citations per Publication</th><td className={td}>{v.citationsPerPublication.toFixed(1)}</td></tr>
          <tr><th className={th}>Field-Weighted Citation Impact (Mean)</th><td className={td}>{v.fwciMean.toFixed(2)} (world average = 1.00)</td></tr>
          <tr><th className={th}>Field-Weighted Citation Impact (Median)</th><td className={td}>{v.fwciMedian.toFixed(2)}</td></tr>
          <tr><th className={th}>Outputs in Top 10% Citation Percentiles (field-weighted)</th><td className={td}>{v.top10CitationPct.toFixed(1)}%</td></tr>
          <tr><th className={th}>Publications in Top 10% Journal Percentiles (CiteScore)</th><td className={td}>{v.top10JournalPct.toFixed(1)}%</td></tr>
          <tr><th className={th}>International Collaboration</th><td className={td}>{v.intlCollabPct.toFixed(1)}%</td></tr>
        </tbody>
      </table>
      <p className="mt-1 text-gray-600">Source: Elsevier SciVal (https://www.scival.com/)</p>

      {v.topTopics.length > 0 && (
        <>
          <h3 className="mt-4 font-semibold text-gray-900">Top research topics by scholarly output (Elsevier SciVal, as of {v.asOf})</h3>
          <p className="text-gray-600">Topic prominence percentile is worldwide (higher = more prominent topic).</p>
          <table className="mt-1">
            <thead>
              <tr>
                <th className={th}>Topic</th>
                <th className={th}>Publications</th>
                <th className={th}>FWCI</th>
                <th className={th}>Prominence percentile</th>
              </tr>
            </thead>
            <tbody>
              {v.topTopics.map((t) => (
                <tr key={t.id}>
                  <td className={`${td} pr-4`}>{t.topic} ({t.id})</td>
                  <td className={td}>{t.outputs}</td>
                  <td className={td}>{t.fwci.toFixed(2)}</td>
                  <td className={td}>{t.prominence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2 className="mt-8 text-lg font-semibold text-gray-900">Key pages</h2>
      <ul className="mt-2 list-disc pl-5">
        {KEY_PAGES.map((k) => (
          <li key={k.url}>
            <a className="text-indigo-600 underline" href={k.url}>{k.label}</a>
          </li>
        ))}
      </ul>
    </article>
  );
}
