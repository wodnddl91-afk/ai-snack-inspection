import type { APIRoute } from 'astro';
import { ogPng, png } from '../../../lib/og';
import { cats, products, questionsOf, weekLabel } from '../../../lib/data';

export const getStaticPaths = () => cats.map((c) => ({ params: { key: c.key }, props: { c } }));
export const GET: APIRoute = async ({ props }) => {
  const c = props.c;
  const ps = Object.values(products).filter((p) => p.cats.includes(c.key) && p.verdict && p.verdict.status !== 'unknown');
  const fail = ps.filter((p) => p.verdict!.status === 'fail').length;
  return png(await ogPng({
    title: `AI가 추천한 ${c.name}`,
    sub: `질문 ${questionsOf(c.key).length}개 · 확인 ${ps.length}종 중 반려 ${fail}종`,
    foot: `출처: GenRank.com (${weekLabel(c.week)} 측정) · 식약처 식품영양성분DB`,
  }));
};
