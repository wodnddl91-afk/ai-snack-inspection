import raw from '../data/site.json';

export type Verdict = {
  status: 'pass' | 'fail' | 'unknown';
  hits?: string[];
  reason?: string;
  serving?: number;
  unit?: string;
  basis?: string;
  per?: Record<'kcal' | 'protein' | 'sugar' | 'satfat' | 'sodium', number | null>;
};
export type Product = {
  slug: string; name: string; cats: string[]; rank: number | null;
  asked: { q: string; m: string }[]; named: number; models: string[];
  match: 'matched' | 'not_product' | 'not_found';
  mfds?: Record<string, string>; why?: string; verdict?: Verdict;
};
export type Answer = { model: string; name: string; measured: string; items: string[] };
export type Question = { slug: string; text: string; cat: string; week: string; active: boolean; answers: Answer[]; w4?: { from: string; to: string; tag: Record<string, 'steady' | 'new' | 'some'>; gone: string[] } | null };
export type Cat = { key: string; name: string; week: string };

const data = raw as unknown as { generated: string; cats: Cat[]; questions: Question[]; products: Record<string, Product> };

export const generated = data.generated;
export const cats = data.cats;
export const questions = data.questions;
export const products = data.products;
export const judged = Object.values(products).filter((p) => p.verdict && p.verdict.status !== 'unknown');
export const week = cats.map((c) => c.week).filter(Boolean).sort().pop() || '';

export const catOf = (key: string) => cats.find((c) => c.key === key)!;
export const questionsOf = (key: string) => questions.filter((q) => q.cat === key);

/** 한 질문에서 추천된 제품을 중복 없이, 추천한 AI 이름과 함께. */
export function itemsOf(q: Question) {
  const m = new Map<string, { p: Product; by: string[] }>();
  for (const a of q.answers) for (const s of a.items) {
    const p = products[s];
    if (!p || p.match === 'not_product') continue;
    const x = m.get(s) || { p, by: [] };
    if (!x.by.includes(a.name)) x.by.push(a.name);
    m.set(s, x);
  }
  return [...m.values()].sort((a, b) => b.by.length - a.by.length);
}

export function tally(q: Question) {
  const it = itemsOf(q);
  const j = it.filter((x) => x.p.verdict && x.p.verdict.status !== 'unknown');
  return { all: it.length, judged: j.length, fail: j.filter((x) => x.p.verdict!.status === 'fail').length, pass: j.filter((x) => x.p.verdict!.status === 'pass').length };
}

/** 같은 질문에서 AI가 추천했고 기준을 통과한 다른 제품. */
export function swaps(p: Product, limit = 4) {
  const qs = new Set(p.asked.map((a) => a.q));
  const out = new Map<string, Product>();
  for (const q of questions) {
    if (!qs.has(q.slug)) continue;
    for (const x of itemsOf(q)) if (x.p.slug !== p.slug && x.p.verdict?.status === 'pass') out.set(x.p.slug, x.p);
  }
  return [...out.values()].sort((a, b) => b.named - a.named).slice(0, limit);
}

export const weekLabel = (w: string) => (w ? `${w.slice(0, 4)}년 ${+w.slice(5, 7)}월 ${+w.slice(8, 10)}일 주` : '');
export const gr = {
  e: (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`,
  q: (slug: string) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`,
  c: (key: string) => `https://www.genrank.com/ko-kr/c/${key}`,
};
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const u = (path: string) => `${base}${path}`;
export const pid = (slug: string) => encodeURIComponent(slug);

import historyJson from '../data/history.json';
const history = historyJson as Record<string, Record<string, { fail: string[]; pass: number }>>;
// 직전 측정 주와 견주어 달라진 반려 제품. 기록이 한 주뿐이면 since만 돌려준다.
export function changeOf(q: Question) {
  const weeks = Object.keys(history[q.slug] || {}).sort();
  const cur = history[q.slug]?.[q.week];
  const prevWeek = weeks.filter((w) => w < q.week).pop();
  if (!cur || !prevWeek) return { since: weeks[0] || q.week, prevWeek: '', added: [] as string[], removed: [] as string[] };
  const prev = history[q.slug][prevWeek];
  return { since: weeks[0], prevWeek, added: cur.fail.filter((s) => !prev.fail.includes(s)), removed: prev.fail.filter((s) => !cur.fail.includes(s)) };
}

/** 식약처 등록 제조사 이름에서 회사 이름만 남긴다(주식회사 표기와 공장 이름을 뗀다). */
const MAKER_ALIAS: Record<string, string> = { '롯데제과': '롯데웰푸드', '롯데푸드': '롯데웰푸드', '해태제과식품': '해태제과' };
export function makerOf(p: Product): string {
  const raw = (p.mfds?.maker || '').replace(/\(주\)|㈜|주식회사/g, ' ').replace(/\s+/g, ' ').trim();
  if (!raw) return '';
  const foreign = /^(FERRERO|KELLOGG|WANT WANT)/i.exec(raw)?.[1];
  if (foreign) return foreign.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const cut = raw.replace(/\s*(제\s*\d+\s*)?[가-힣]*공장.*$/, '').trim() || raw.replace(/(제\s*\d+\s*)?[가-힣]{2}공장$/, '').trim() || raw;
  return MAKER_ALIAS[cut] ?? cut;
}
export const makerSlug = (name: string) => name.toLowerCase().replace(/[^0-9a-z가-힣]+/g, '-').replace(/^-|-$/g, '');
export const makers = (() => {
  const m = new Map<string, Product[]>();
  for (const p of judged) { const k = makerOf(p); if (k) m.set(k, [...(m.get(k) || []), p]); }
  return [...m.entries()].map(([name, ps]) => ({ name, slug: makerSlug(name), ps: ps.sort((a, b) => Number(b.verdict!.status === 'fail') - Number(a.verdict!.status === 'fail') || a.name.localeCompare(b.name, 'ko')) })).sort((a, b) => b.ps.length - a.ps.length || a.name.localeCompare(b.name, 'ko'));
})();

// AI별: 그 AI가 한 번이라도 추천한 간식 가운데 성분을 확인한 수와 반려 수 (질문마다 마지막 측정, 같은 이름의 모델은 합침)
export const byAI = (() => {
  const m = new Map<string, { name: string; rec: Set<string>; judged: Set<string>; fail: Set<string>; qn: Record<string, number> }>();
  for (const q of questions) for (const a of q.answers) {
    const s = m.get(a.name) ?? { name: a.name, rec: new Set<string>(), judged: new Set<string>(), fail: new Set<string>(), qn: {} };
    m.set(a.name, s);
    for (const it of a.items) {
      const p = products[it];
      if (!p || p.match === 'not_product') continue;
      s.rec.add(it);
      const v = p.verdict?.status;
      if (v === 'pass' || v === 'fail') s.judged.add(it);
      if (v === 'fail') { s.fail.add(it); s.qn[q.slug] = (s.qn[q.slug] || 0) + 1; }
    }
  }
  return [...m.values()].filter((s) => s.judged.size >= 10)
    .map((s) => ({ name: s.name, rec: s.rec.size, judged: s.judged.size, fail: s.fail.size, fails: [...s.fail].map((x) => products[x]), topQ: questions.find((q) => q.slug === Object.entries(s.qn).sort((a, z) => z[1] - a[1])[0]?.[0]) }))
    .sort((a, z) => z.judged - a.judged);
})();
