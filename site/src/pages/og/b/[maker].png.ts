import type { APIRoute } from 'astro';
import { ogPng, png } from '../../../lib/og';
import { makers, week, weekLabel } from '../../../lib/data';

export const getStaticPaths = () => makers.map((m) => ({ params: { maker: m.slug }, props: { m } }));
export const GET: APIRoute = async ({ props }) => {
  const m = props.m;
  return png(await ogPng({
    title: `AI가 추천한 ${m.name} 제품`,
    sub: `성분 확인 ${m.ps.length}종 중 반려 ${m.ps.filter((p: any) => p.verdict.status === 'fail').length}종`,
    foot: `출처: GenRank.com (${weekLabel(week)} 측정) · 식약처 식품영양성분DB`,
  }));
};
