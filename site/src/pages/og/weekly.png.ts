import type { APIRoute } from 'astro';
import { ogPng, png } from '../../lib/og';
import { questions, judged, week, weekLabel } from '../../lib/data';

const thisWeek = new Set(questions.filter((q) => q.week === week).flatMap((q) => q.answers.flatMap((a) => a.items)));
const fails = judged.filter((p) => p.verdict!.status === 'fail' && thisWeek.has(p.slug)).sort((a, b) => a.name.localeCompare(b.name, 'ko'));

export const GET: APIRoute = async () => png(await ogPng({
  title: `이번 주 반려 ${fails.length}종`,
  sub: `AI가 추천했지만 도장을 못 받은 간식: ${fails.slice(0, 3).map((p) => p.name).join(', ')}${fails.length > 3 ? ` 외 ${fails.length - 3}종` : ''}`,
  foot: `출처: GenRank.com (${weekLabel(week)} 측정) · 식약처 식품영양성분DB`,
}));
