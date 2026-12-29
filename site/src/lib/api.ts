import { type Product, type Question, itemsOf, catOf, gr, tally } from './data';

export const SOURCE = { ai: '출처: GenRank.com', nutrition: '식품의약품안전처 식품영양성분 데이터베이스', rule: '식약처 고시 「고열량·저영양 식품 영양성분 기준」 간식용' };

export function productJson(p: Product) {
  return {
    slug: p.slug, name: p.name, genrank: gr.e(p.slug), recommendedBy: p.models,
    verdict: p.verdict?.status ?? 'unknown', reasons: p.verdict?.hits ?? [], note: p.verdict?.reason,
    serving: p.verdict?.serving ? { amount: p.verdict.serving, unit: p.verdict.unit, basis: p.verdict.basis } : null,
    perServing: p.verdict?.per ?? null,
    nutritionRow: p.mfds ? { name: p.mfds.name, maker: p.mfds.maker, asOf: p.mfds.asof } : null,
  };
}

/** 식판 화면이 쓰는 질문 1개의 응답. 판정된 제품은 모두, 미확인 제품은 여러 AI가 함께 추천한 것만 싣는다. */
export function questionJson(q: Question) {
  const items = itemsOf(q)
    .filter((x) => x.p.match !== 'not_product')
    .filter((x) => (x.p.verdict && x.p.verdict.status !== 'unknown') || x.by.length >= 2)
    .map((x) => ({ s: x.p.slug, n: x.p.name, by: x.by.length, v: x.p.verdict?.status ?? 'unknown', why: x.p.verdict?.hits ?? [], sv: x.p.verdict?.serving ?? null, un: x.p.verdict?.unit ?? 'g', per: x.p.verdict?.per ?? null, page: !!x.p.verdict, fl: /기본 맛\(([^)]+)\) 기준/.exec(x.p.why || '')?.[1] ?? null, w4: q.w4?.tag[x.p.slug] ?? null }));
  return { slug: q.slug, question: q.text, category: catOf(q.cat).name, week: q.week, genrank: gr.q(q.slug), source: SOURCE, tally: tally(q), items };
}
