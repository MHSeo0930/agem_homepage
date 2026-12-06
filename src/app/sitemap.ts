import type { MetadataRoute } from "next";

// 검색엔진·AI 크롤러가 공개 페이지를 찾도록 하는 sitemap (/agem_homepage/sitemap.xml)
export const dynamic = "force-static";

const SITE = "https://agem.pknu.ac.kr/agem_homepage";

const ROUTES: { path: string; priority: number }[] = [
  { path: "", priority: 1.0 },
  { path: "/members/professor", priority: 0.9 },
  { path: "/achievements/journals", priority: 0.9 },
  { path: "/research", priority: 0.8 },
  { path: "/research/green-energy-materials", priority: 0.8 },
  { path: "/research/ai-computational-chemistry", priority: 0.8 },
  { path: "/achievements/conference", priority: 0.6 },
  { path: "/publications", priority: 0.6 },
  { path: "/members/current-members", priority: 0.6 },
  { path: "/members/alumni", priority: 0.5 },
  { path: "/board/news", priority: 0.5 },
  { path: "/board/gallery", priority: 0.4 },
  { path: "/teaching", priority: 0.4 },
  { path: "/contact", priority: 0.5 },
  { path: "/about-lab/map", priority: 0.3 },
  { path: "/research-impact", priority: 0.8 },
  { path: "/llms.txt", priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  // lastModified 는 넣지 않음: 빌드 시각을 쓰면 실제 수정과 무관하게 매번 바뀌어 신뢰도를 떨어뜨림
  return ROUTES.map(({ path, priority }) => ({ url: `${SITE}${path}`, priority }));
}
