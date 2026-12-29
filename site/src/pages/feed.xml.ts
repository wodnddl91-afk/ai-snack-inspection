import type { APIRoute } from 'astro';
import { questions, itemsOf, tally, u, weekLabel } from '../lib/data';

// 매주 갱신 소식: 질문마다 이번 측정에서 반려된 제품을 한 항목으로 낸다.
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const GET: APIRoute = ({ site }) => {
  const abs = (p: string) => new URL(u(p), site).href;
  const rows = questions.map((q) => ({ q, t: tally(q) })).filter((x) => x.t.judged > 0).sort((a, b) => b.q.week.localeCompare(a.q.week) || b.t.fail - a.t.fail);
  const updated = rows[0]?.q.week ?? '';
  const entries = rows.map(({ q, t }) => {
    const fails = itemsOf(q).filter((x) => x.p.verdict?.status === 'fail').map((x) => x.p.name);
    const sum = fails.length ? `반려 ${t.fail}개: ${fails.join(', ')}. 통과 ${t.pass}개.` : `확인한 ${t.judged}개 모두 통과.`;
    return `<entry><id>${abs(`/q/${q.slug}/`)}#${q.week}</id><title>${esc(`“${q.text}” ${weekLabel(q.week)} 검수 결과`)}</title><link href="${abs(`/q/${q.slug}/`)}"/><updated>${q.week}T00:00:00+09:00</updated><summary>${esc(`${sum} 출처: GenRank.com`)}</summary></entry>`;
  }).join('');
  const xml = `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>AI 간식 검수일지</title><subtitle>AI가 추천한 간식을 식약처 기준으로 검수한 주간 결과</subtitle><id>${abs('/')}</id><link href="${abs('/')}"/><link rel="self" href="${abs('/feed.xml')}"/><updated>${updated}T00:00:00+09:00</updated><author><name>AI 간식 검수일지</name></author>${entries}</feed>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
