import type { APIRoute } from 'astro';
import { cats, questions, products, generated, u, pid, makers } from '../lib/data';

export const GET: APIRoute = ({ site }) => {
  const paths = ['/', '/weekly/', '/q/', '/about/', ...cats.map((c) => `/c/${c.key}/`), ...makers.map((m) => `/b/${m.slug}/`), ...questions.map((q) => `/q/${q.slug}/`), ...Object.values(products).filter((p) => p.verdict).map((p) => `/p/${pid(p.slug)}/`)];
  // 질문·제품 페이지는 그 내용이 측정된 주를 수정일로 쓴다
  const mod: Record<string, string> = {};
  for (const q of questions) mod[`/q/${q.slug}/`] = q.week;
  for (const p of Object.values(products)) { const w = p.asked.map((a) => questions.find((q) => q.slug === a.q)?.week || '').sort().pop(); if (w) mod[`/p/${pid(p.slug)}/`] = w; }
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${new URL(u(p), site).href}</loc><lastmod>${mod[p] || generated}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
