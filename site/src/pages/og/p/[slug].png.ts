import type { APIRoute } from 'astro';
import { ogPng, png } from '../../../lib/og';
import { products, week, weekLabel } from '../../../lib/data';

export const getStaticPaths = () => Object.values(products).filter((p) => p.verdict).map((p) => ({ params: { slug: p.slug }, props: { p } }));
export const GET: APIRoute = async ({ props }) => {
  const p = props.p, v = p.verdict;
  return png(await ogPng({
    title: p.name, status: v.status,
    sub: v.per ? `${v.serving}${v.unit}에 ${v.per.kcal}kcal · 당류 ${v.per.sugar}g · 포화지방 ${v.per.satfat}g` : '영양성분 미확인',
    foot: `AI ${p.models.length}곳 추천 · 출처: GenRank.com (${weekLabel(week)} 측정)`,
  }));
};
