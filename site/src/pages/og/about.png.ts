import type { APIRoute } from 'astro';
import { ogPng, png } from '../../lib/og';
import { week, weekLabel } from '../../lib/data';

export const GET: APIRoute = async () => png(await ogPng({
  title: '도장은 이렇게 찍습니다',
  sub: '식약처 고열량·저영양 식품 간식용 기준과 계산 방법',
  foot: `출처: GenRank.com (${weekLabel(week)} 측정) · 식약처 식품영양성분DB`,
}));
