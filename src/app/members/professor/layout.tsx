import type { Metadata } from "next";
import WithContent from "@/components/WithContent";
import { readBuildContent } from "@/lib/buildContent";

// 공식 교수 소개 페이지 주소 (JSON-LD의 url/@id 기준)
const PROFILE_URL = "https://agem.pknu.ac.kr/agem_homepage/members/professor";

// 검색 결과·AI 요약용 소개 (화면에는 표시되지 않음).
// 공동교신 논문에서 계산 담당으로만 보여 "계산만 하는 그룹"으로 오인되지 않도록,
// 실험 주도 + 계산·AI를 함께 수행하는 그룹이며, 공동연구에서는 계산·AI 파트너 역할도 함을 밝힌다
// — 교수 본인 확인 사항(2026-12-05). 공동교신 저자 지위와 직접 연결하는 표현은 쓰지 않는다(reviewer).
const BASE_DESCRIPTION =
  "Min Ho Seo, Associate Professor at Pukyong National University (Ph.D. in Materials Science and Engineering, GIST). " +
  "He leads an experiment-driven group that performs catalyst synthesis, electrochemical testing, DFT calculations, and " +
  "machine learning to develop electrocatalysts and electrodes for fuel cells, water electrolysis, and metal-air batteries. " +
  "The group also contributes computation and AI expertise to collaborative studies with partner research groups. " +
  "Publication records and profiles: ORCID, Scopus, Google Scholar, and this site's publication list.";

/** 빌드 시 content.json 지표로 요약 문장을 붙인다 (월간 Scopus 자동 갱신 때 함께 갱신). 값이 불완전하면 문장만 생략. */
function impactSentence(): string {
  try {
    const raw = readBuildContent(["professor"]).professor;
    const p: any = typeof raw === "string" ? JSON.parse(raw) : raw;
    const g = p?.scholarMetrics, s = p?.scopusMetrics, v = p?.scivalMetrics;
    const ok = (x: unknown) => typeof x === "number" && Number.isFinite(x);
    const parts: string[] = [];
    if (g && ok(g.hIndex) && ok(g.citations))
      parts.push(`Google Scholar h-index ${g.hIndex} (${g.citations.toLocaleString("en-US")} citations, as of ${g.asOf})`);
    if (s && ok(s.hIndex) && ok(s.citations))
      parts.push(`Scopus h-index ${s.hIndex} (${s.citations.toLocaleString("en-US")} citations, as of ${s.asOf})`);
    if (v && ok(v.fwciMean) && ok(v.top10CitationPct))
      parts.push(
        `Elsevier SciVal Field-Weighted Citation Impact ${v.fwciMean.toFixed(2)}, with ${v.top10CitationPct}% of outputs ` +
          `in the top 10% citation percentiles (as of ${v.asOf})`
      );
    return parts.length ? ` Research impact: ${parts.join("; ")}.` : "";
  } catch {
    return "";
  }
}

export function generateMetadata(): Metadata {
  return {
    title: "Min Ho Seo (서민호) | Pukyong National University",
    description: BASE_DESCRIPTION + impactSentence(),
    alternates: {
      canonical: PROFILE_URL,
      // 하위 alternates 는 루트 설정을 덮어쓰므로 llms.txt 링크를 다시 지정
      types: { "text/plain": "https://agem.pknu.ac.kr/agem_homepage/llms.txt" },
    },
  };
}

// JSON-LD 설명은 화면에 공개된 범위(실험·양자화학·AI 통합 연구)로만 작성 — 구조화 데이터는 화면과 일치해야 함
const PERSON_DESCRIPTION =
  "Materials scientist working on electrochemical energy conversion. His group develops and electrochemically evaluates " +
  "electrocatalysts and electrodes for fuel cells, water electrolysis, and metal-air batteries, integrating experiments, " +
  "quantum chemistry, and AI.";

const KNOWS_ABOUT = [
  "Electrocatalyst synthesis",
  "Electrochemical characterization",
  "Electrocatalysts and electrodes for fuel cells",
  "Oxygen reduction and hydrogen oxidation reactions (ORR, HOR)",
  "Water electrolysis",
  "Metal-air batteries",
  "Electrochemical energy conversion",
  "Density functional theory (DFT)",
  "Machine-learning interatomic potentials",
];

const ALUMNI_OF = [
  { "@type": "CollegeOrUniversity", name: "Gwangju Institute of Science and Technology (GIST)" },
  { "@type": "CollegeOrUniversity", name: "Sungkyunkwan University" },
];

// 연구자 식별자 (동명이인 구분용). 값은 화면의 ORCID·Scopus 링크와 동일
const IDENTIFIERS = [
  { "@type": "PropertyValue", propertyID: "ORCID", value: "0000-0003-3910-4512", url: "https://orcid.org/0000-0003-3910-4512" },
  {
    "@type": "PropertyValue",
    propertyID: "Scopus Author ID",
    value: "57217609397",
    url: "https://www.scopus.com/authid/detail.uri?authorId=57217609397",
  },
];

type Link = { name?: string; url?: string };

function isRealUrl(url: unknown): url is string {
  if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return false;
  if (/x{4,}/i.test(url)) return false; // "user=XXXXXXX" 같은 자리표시 제외
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * 교수 정보 schema.org 구조화 데이터 (검색엔진·AI 검색용).
 * 화면에 보이는 content.json 의 professor 값만 사용한다. 실패하면 생략(빌드는 계속).
 */
function buildProfileJsonLd(): string | null {
  try {
    const raw = readBuildContent(["professor"]).professor;
    const p = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!p || typeof p !== "object" || typeof p.name !== "string" || !p.name.trim()) return null;

    const name = p.name.trim();
    const nameKo = typeof p.nameKo === "string" ? p.nameKo.trim() : "";
    // 논문 표기 이형 (이름이 바뀌면 자동으로 빠짐)
    const paperNames = name === "Min Ho Seo" ? ["Min-Ho Seo"] : [];
    const alternateName = Array.from(new Set([nameKo, ...paperNames].filter((v) => v && v !== name)));
    const sameAs = Array.from(
      new Set((Array.isArray(p.links) ? (p.links as Link[]) : []).map((l) => l?.url).filter(isRealUrl))
    );
    // 화면에 표시되는 수치와 같은 값 (content.json professor.scholarMetrics / scopusMetrics)
    const g = p.scholarMetrics;
    const m = p.scopusMetrics;
    const scholarText =
      g && Number.isFinite(g.hIndex) && g.asOf
        ? ` Google Scholar (as of ${g.asOf}): ` +
          (Number.isFinite(g.citations) ? `${Number(g.citations).toLocaleString("en-US")} citations, ` : "") +
          `h-index ${g.hIndex}` +
          (Number.isFinite(g.i10Index) ? `, i10-index ${g.i10Index}` : "") +
          "."
        : "";
    const scopusText =
      m && Number.isFinite(m.documents) && Number.isFinite(m.citations) && Number.isFinite(m.hIndex) && m.asOf
        ? ` Scopus (as of ${m.asOf}): ${Number(m.documents).toLocaleString("en-US")} documents, ` +
          `${Number(m.citations).toLocaleString("en-US")} citations, h-index ${m.hIndex}; ` +
          `some publications are not indexed in Scopus (see the full publication list).`
        : "";
    const s = p.scivalMetrics;
    const scivalText =
      s && Number.isFinite(s.fwciMean) && Number.isFinite(s.fwciMedian) && Number.isFinite(s.citationsPerPublication) && s.asOf
        ? ` SciVal (as of ${s.asOf}): Field-Weighted Citation Impact ${Number(s.fwciMean).toFixed(2)} ` +
          `(median ${Number(s.fwciMedian).toFixed(2)}; world average = 1.00), ` +
          `${Number(s.citationsPerPublication).toFixed(1)} citations per publication.`
        : "";
    const metricsText = scholarText + scopusText + scivalText;

    const data = {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "@id": `${PROFILE_URL}#profile`,
      url: PROFILE_URL,
      name: `${name}${nameKo ? ` (${nameKo})` : ""} | Pukyong National University`,
      mainEntity: {
        "@type": "Person",
        "@id": `${PROFILE_URL}#person`,
        name,
        ...(alternateName.length ? { alternateName } : {}),
        ...(typeof p.position === "string" && p.position.trim() ? { jobTitle: p.position.trim() } : {}),
        affiliation: {
          "@type": "CollegeOrUniversity",
          name: "Pukyong National University",
          url: "https://www.pknu.ac.kr/",
        },
        identifier: IDENTIFIERS,
        alumniOf: ALUMNI_OF,
        // 화면에 공개된 공식 논문 목록 (외부 집계 사이트보다 이 목록·sameAs 프로필을 근거로 삼도록)
        subjectOf: [
          {
            "@type": "CollectionPage",
            name: "Journal Publications – Min Ho Seo",
            url: "https://agem.pknu.ac.kr/agem_homepage/achievements/journals",
          },
          {
            "@type": "WebPage",
            name: "Research Impact – Min Ho Seo",
            url: "https://agem.pknu.ac.kr/agem_homepage/research-impact",
          },
        ],
        description: PERSON_DESCRIPTION + metricsText,
        knowsAbout: KNOWS_ABOUT,
        url: PROFILE_URL,
        ...(sameAs.length ? { sameAs } : {}),
      },
    };
    // </script> 탈출 방지
    return JSON.stringify(data).replace(/</g, "\\u003c");
  } catch (e) {
    console.warn("[professor] JSON-LD 생략:", e);
    return null;
  }
}

export default function ProfessorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = buildProfileJsonLd();
  return (
    <>
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      )}
      <WithContent keys={["professor"]}>{children}</WithContent>
    </>
  );
}
