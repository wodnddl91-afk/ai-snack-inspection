import type { APIRoute } from 'astro';
import { ogPng, png } from '../../../lib/og';
import { questions, week, weekLabel } from '../../../lib/data';

export const GET: APIRoute = async () => png(await ogPng({
  title: 'AI에게 물어본 간식 질문',
  sub: `질문 ${questions.length}개마다 AI가 꺼낸 제품과 통과·반려 도장`,
  foot: `출처: GenRank.com (${weekLabel(week)} 측정) · 식약처 식품영양성분DB`,
}));
