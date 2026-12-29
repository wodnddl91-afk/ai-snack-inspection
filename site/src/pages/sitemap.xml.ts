import type { APIRoute } from 'astro';
import { cats, questions, products, generated, u, pid } from '../lib/data';

export const GET: APIRoute = ({ site }) => {
  const paths = ['/', '/q/', '/about/', ...cats.map((c) => `/c/${c.key}/`), ...questions.map((q) => `/q/${q.slug}/`), ...Object.values(products).filter((p) => p.verdict).map((p) => `/p/${pid(p.slug)}/`)];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${new URL(u(p), site).href}</loc><lastmod>${generated}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
