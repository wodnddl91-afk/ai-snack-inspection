import type { APIRoute } from 'astro';
import { ogPng, png } from '../../lib/og';
import { judged, week, weekLabel } from '../../lib/data';

export const GET: APIRoute = async () => png(await ogPng({
  title: 'AI가 추천한 간식, 식판에 올려 검수합니다',
  sub: `영양성분 확인 ${judged.length}종 중 ${judged.filter((p) => p.verdict!.status === 'fail').length}종 반려`,
  foot: `출처: GenRank.com (${weekLabel(week)} 측정) · 식약처 식품영양성분DB`,
}));
