import type { MetadataRoute } from "next";

// 모든 크롤러(검색엔진·AI 검색) 허용 + sitemap 안내. 관리용 API는 제외.
// 도메인 루트 /robots.txt 는 vercel.json rewrite 로 이 파일(/agem_homepage/robots.txt)을 가리킨다.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/agem_homepage/api/"] }],
    sitemap: "https://agem.pknu.ac.kr/agem_homepage/sitemap.xml",
  };
}
