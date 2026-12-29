import type { APIRoute } from 'astro';
import { questions, cats, week, generated, judged, catOf, tally, u } from '../../lib/data';
import { SOURCE } from '../../lib/api';

// 전체 목차: 어떤 질문과 판정이 있는지, 각 응답 주소가 어디인지.
export const GET: APIRoute = () => new Response(JSON.stringify({
  source: SOURCE, measuredWeek: week, builtAt: generated, categories: cats,
  judgedProducts: judged.length,
  questions: questions.map((q) => ({ slug: q.slug, question: q.text, category: catOf(q.cat).name, week: q.week, tally: tally(q), url: u(`/api/q/${q.slug}.json`) })),
  verdictUrl: u('/api/verdict/{제품 slug}.json'),
}), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
