import type { APIRoute } from 'astro';
import { ogPng, png } from '../../../lib/og';
import { questions, tally, weekLabel } from '../../../lib/data';

export const getStaticPaths = () => questions.map((q) => ({ params: { slug: q.slug }, props: { q } }));
export const GET: APIRoute = async ({ props }) => {
  const q = props.q, t = tally(q);
  return png(await ogPng({
    title: `“${q.text}”`,
    sub: t.judged ? `AI 추천 ${t.all}개 · 확인 ${t.judged}개 중 반려 ${t.fail}개` : `AI 추천 ${t.all}개`,
    foot: `출처: GenRank.com (${weekLabel(q.week)} 측정) · 식약처 식품영양성분DB`,
  }));
};
