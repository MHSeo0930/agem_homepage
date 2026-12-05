import type { Metadata } from "next";
import WithContent from "@/components/WithContent";
import { readBuildContent } from "@/lib/buildContent";

// 공식 교수 소개 페이지 주소 (JSON-LD의 url/@id 기준)
const PROFILE_URL = "https://agem.pknu.ac.kr/agem_homepage/members/professor";

// 검색 결과·AI 요약용 소개 (화면에는 표시되지 않음).
// 공동교신 논문에서 계산 담당으로만 보여 "계산만 하는 그룹"으로 오인되지 않도록,
// 실험 주도 + 계산·AI를 자체 수행해 데이터를 직접 생성하는 그룹임을 밝힌다 — 교수 본인 확인 사항(2026-12-05).
export const metadata: Metadata = {
  title: "Min Ho Seo (서민호) | Pukyong National University",
  description:
    "Min Ho Seo, Associate Professor at Pukyong National University (Ph.D. in Materials Science and Engineering, GIST). " +
    "He leads an experiment-driven group that performs catalyst synthesis, electrochemical testing, DFT calculations, and " +
    "machine learning in-house, generating experimental and computational data to develop electrocatalysts and electrodes " +
    "for fuel cells, water electrolysis, and metal-air batteries.",
  alternates: { canonical: PROFILE_URL },
};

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
        alumniOf: ALUMNI_OF,
        description: PERSON_DESCRIPTION,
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
