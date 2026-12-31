// 포장 뒷면 영양정보 표를 찍은 사진에서 읽은 글자 → 열량·당류·포화지방·단백질 숫자 → 식약처 간식 기준 판정.
// 사진과 글자는 이 기기 안에서만 다룬다. 사진에서 글자를 읽는 일은 readLabel.ts가 하고, 이 파일은 글자와 숫자만 다룬다(시험: tools/test_label_scan.mjs).

export type Key = 'kcal' | 'sugar' | 'satfat' | 'protein';
export type Nums = Record<Key, number>;
/** ok: 표에 함께 적힌 %와 맞아떨어진 숫자, fixed: %에 맞춰 바로잡은 숫자, check: 눈으로 확인할 숫자 */
export type Read = { v: number; how: 'ok' | 'fixed' | 'check' };
export type Label = { nums: Partial<Record<Key, Read>>; per: number | null; total: number | null; unit: 'g' | 'ml' };

/** 1일 영양성분 기준치(식품 등의 표시기준). 표의 %는 이 값으로 나눈 것이라, 읽은 숫자가 맞는지 되짚어 볼 수 있다. */
const DAILY = { sugar: 100, satfat: 15, protein: 55, carb: 324, fat: 54 };
type Part = keyof typeof DAILY;

const num = (s: string) => parseFloat(s.replace(',', '.'));

/** 숫자 칸 하나를 읽는 법들. 글자 읽기는 단위 g를 9로 붙여 읽거나 소수점을 빠뜨리는 일이 잦다. 앞에 있을수록 그대로 읽은 것이다. */
function readings(raw: string, unit: boolean, tenth: boolean): number[] {
  const t = raw.replace(',', '.').replace(/\.$/, '');
  const forms: string[] = [];
  const cut = !unit && t.length > 1 && /[98]$/.test(t) ? t.slice(0, -1).replace(/\.$/, '') : '';
  // 영양정보 표는 소수 첫째 자리까지만 적는다. 둘째 자리가 9면 g를 잘못 읽은 것이다.
  if (/\.\d\d$/.test(t)) forms.push(t.slice(0, -1));
  else forms.push(t);
  if (cut) forms.push(cut);
  // 당류·단백질은 1g 단위로만 적으므로 소수점을 끼워 넣지 않는다
  if (tenth) for (const x of [...forms]) if (!x.includes('.') && x.length > 1) forms.push(`${x.slice(0, -1)}.${x.slice(-1)}`);
  return [...new Set(forms.map(num))].filter((x) => Number.isFinite(x) && x < 200);
}

/** 숫자와 그 옆 %를 견주어 맞는 읽기를 고른다. */
function settle(raw: string, unit: boolean, pcts: number[], daily: number): Read | null {
  const c = readings(raw, unit, daily < 55);
  if (!c.length) return null;
  // 표의 숫자와 %는 각각 반올림한 값이라 그만큼의 차이는 같은 값으로 본다
  const near = (x: number) => pcts.some((p) => Math.abs((x / daily) * 100 - p) <= 0.6 + (Number.isInteger(x) ? 50 : 5) / daily);
  const i = c.findIndex(near);
  if (i === 0) return { v: c[0], how: 'ok' };
  if (i > 0) return { v: c[i], how: 'fixed' };
  return { v: !unit && c.length > 1 && /9$/.test(raw) ? c[1] : c[0], how: 'check' };
}

/** 낱말 조각 하나에서 한글 읽기(ko)와 숫자 전용 읽기(en)를 합친다. 한글 읽기는 g·kcal을 숫자로 잘못 읽고, 숫자 읽기는 한글을 못 읽는다. */
export function join(ko: string, en: string): string {
  const han = ko.match(/[가-힣]+/g)?.join('') ?? '', solid = ko.replace(/[\s.,'"`|_~-]/g, '');
  const n = en.replace(/\s/g, '').match(/\d[\d.,]*(?:kca[l1]?|mg|m[lL]|g|%)?/i)?.[0] ?? '';
  if (!han) return n;
  if (!/\d/.test(ko)) return han;
  if (han.length < 2 && han.length < solid.length * 0.3 && !/당$/.test(solid)) return n;
  // "30g당"처럼 숫자와 한글이 한 낱말이면: 숫자 읽기는 한글 획까지 숫자로 볼 때가 있어, 자릿수가 더 많으면 한글 읽기의 숫자를 쓴다
  const kn = ko.replace(/\s/g, '').match(/\d[\d.,]*(?:g|%)?/)![0];
  const v = n && n.replace(/\D/g, '').length <= kn.replace(/\D/g, '').length ? n : kn;
  return /^[^가-힣]*\d/.test(solid) ? `${v} ${han}` : `${han} ${v}`;
}

/** 조각마다 읽은 글을 차례대로 잇는다. 숫자가 둘로 갈라진 것("1" + "5.8g")은 붙인다. */
export const stitch = (parts: { s: string; near?: boolean }[]): string => parts.filter((p) => p.s).reduce((t, p) => t + (p.near && /\d[.,]?$/.test(t) && /^[\d.,]/.test(p.s) ? '' : ' ') + p.s, '');

const NAMES: [Part | 'other', RegExp][] = [
  ['other', /트\s?[랜렌랸]\s?스\s?지\s?방|나\s?트\s?[륨름룸]|콜\s?레\s?스\s?테\s?[롤를률]|1\s?일\s?영\s?양/g],
  ['satfat', /[포프표]\s?[가-힣]?\s?[지시]\s?[방빙밤]/g],
  ['sugar', /[당딩덩]\s?[류루큐뮤규]/g],
  ['protein', /[단딘탄]\s?[백벡빽]\s?[질실칠짐]/g],
  ['carb', /탄\s?수\s?화\s?[물뮬룰]/g],
  ['fat', /[지시]\s?방/g],
];

export function parseLabel(text: string): Label {
  const flat = text.normalize('NFKC').replace(/[‚،]/g, ',').replace(/[·•]/g, '.').replace(/(\d)[oO](?=[\s.\dgq])/g, '$10').replace(/\s+/g, ' ');
  const out: Label = { nums: {}, per: null, total: null, unit: 'g' };
  // 성분 이름이 나온 자리에서 글을 끊어, 이름마다 그 뒤의 숫자만 본다(표로 적힌 것도, 한 줄로 이어 적은 것도 같은 방법)
  const cuts: { at: number; end: number; key: Part | 'other' }[] = [];
  for (const [key, re] of NAMES) for (const m of flat.matchAll(re)) if (!cuts.some((c) => m.index < c.end && m.index + m[0].length > c.at)) cuts.push({ at: m.index, end: m.index + m[0].length, key });
  cuts.sort((x, y) => x.at - y.at);
  const got: Partial<Record<Part, Read>> = {};
  cuts.forEach((c, i) => {
    if (c.key === 'other' || got[c.key]) return;
    const seg = flat.slice(c.end, cuts[i + 1]?.at ?? c.end + 40).replace(/(\d)\s?([.,])\s?(?=\d)/g, '$1$2');
    // "5g 5%"가 한 덩어리로 붙어 "505%"로 읽힌 것: g 자리에 온 숫자 하나를 빼고 둘로 갈라, 숫자와 %가 맞아떨어질 때만 받는다
    const glued = /^\D{0,8}?(\d[\d.,]*)\s?%/.exec(seg)?.[1].replace(',', '.');
    if (glued) for (let k = 1; k < glued.length - 1; k++) {
      const v = glued.slice(0, k), p = glued.slice(k + 1);
      if (!/[0-9]/.test(glued[k]) || !/^\d+(\.\d)?$/.test(v) || !/^\d{1,3}$/.test(p) || (p.length > 1 && p[0] === '0')) continue;
      const r = settle(v, true, [+p], DAILY[c.key]);
      if (r?.how === 'ok' && r.v > 0) { got[c.key] = { v: r.v, how: 'fixed' }; return; }
    }
    const n = /(\d+(?:[.,]\d+)?)\s?(g|q|그램)?/i.exec(seg);
    if (!n || n.index > 8) return;
    const rest = seg.slice(n.index + n[0].length);
    // "%"는 9나 96으로도 읽힌다
    const p = /(\d{1,4})\s?(%|x|\b)/i.exec(rest);
    // % 표시를 못 읽었으면 끝의 9·96을 떼어 본 값만 쓴다. 그것도 없으면 견줄 수 없다.
    const pcts = !p ? [] : p[2] === '%' ? [+p[1]] : [/9$/.test(p[1]) ? +p[1].slice(0, -1) : 0, /9\d$/.test(p[1]) ? +p[1].slice(0, -2) : 0].filter((x) => x > 0);
    // "7.g"처럼 소수점 뒤가 비었으면 한 자리를 놓친 것이라 확인 칸으로 둔다
    const lost = /^\s?\./.test(seg.slice(n.index + n[1].length));
    const r = settle(n[1], !!n[2], lost ? [] : pcts, DAILY[c.key]);
    // 11g 11%는 획이 뭉개져 1g 1%로 읽히기도 한다. 둘이 맞아떨어져도 믿지 않는다.
    if (r && r.v === 1 && c.key === 'sugar') r.how = 'check';
    if (r) got[c.key] = r;
  });
  for (const k of ['sugar', 'satfat', 'protein'] as const) if (got[k]) out.nums[k] = got[k];
  // 열량 옆에는 %가 없다. 대신 탄수화물 4·단백질 4·지방 9kcal로 어림한 값과 견준다. 안내문의 2,000kcal은 뺀다.
  const ks = [...flat.matchAll(/(\d[\d,.]*)\s?k?ca[l1I|]/gi)].map((m) => num(m[1].replace(/[,.](?=\d{3})/g, ''))).filter((x) => Number.isFinite(x) && x >= 1 && x < 1999);
  const guess = got.carb && got.fat && got.protein ? got.carb.v * 4 + got.protein.v * 4 + got.fat.v * 9 : null;
  const fits = (x: number) => guess !== null && guess > 20 && Math.abs(x - guess) <= Math.max(12, guess * 0.12);
  const good = ks.find(fits);
  // 어림값이라 끝자리까지 맞는지는 알 수 없다. 늘 확인 칸으로 둔다.
  if (good !== undefined || ks.length) out.nums.kcal = { v: good ?? ks[0], how: 'check' };
  const D = '(\\d+(?:[.,]\\d+)?)', g = '\\s?(g|ml|mL|㎖|q|9)';
  const tot = new RegExp(`내\\s?용\\s?[량랑]\\s?[^\\d당]{0,3}${D}${g}?`).exec(flat);
  if (tot) { let v = tot[1]; if (!tot[2] && /9$/.test(v) && v.length > 2) v = v.slice(0, -1); out.total = num(v); if (tot[2] && /m/i.test(tot[2])) out.unit = 'ml'; }
  // 총 내용량은 탄수화물·단백질·지방을 더한 것보다 터무니없이 클 수 없다. 어긋나면 g가 9로 붙은 끝자리를 떼어 본다.
  const solid = (got.carb?.v ?? 0) + (got.protein?.v ?? 0) + (got.fat?.v ?? 0);
  if (out.total !== null && out.total > 99 && solid > 5 && out.total > solid * 5 && Math.floor(out.total / 10) >= solid * 0.9) out.total = Math.floor(out.total / 10);
  // 기준량 후보를 모은다. "30g당"은 "300당"·"300%당"으로도 읽히므로 끝자리를 뗀 값도 후보다.
  // 흔히 쓰는 기준량이거나 총 내용량과 같고, 성분을 더한 것보다 작지 않은 첫 후보를 쓴다.
  const cand: number[] = [];
  const add = (raw: string) => { const v = num(raw); cand.push(v, Math.floor(v / 10)); };
  for (const m of flat.matchAll(/(\d{2,4})\s?(g|ml|㎖|q|%|9)?\s?[당딩낭](?!\s?[류루큐])/gi)) { if (/m/i.test(m[2] ?? '')) out.unit = 'ml'; add(m[1]); }
  if (/내\s?용\s?[량랑]\s?[당딩]/.test(flat) && out.total) cand.push(out.total);
  for (const m of flat.matchAll(/(\d{2,4})\s?(?:g|%)?\s\D{0,3}(?:1?\s?%?\s?일\s?[영엉엄]\s?[양앙]|\d{2,3}\s?kca)/gi)) add(m[1]);
  out.per = cand.find((v) => ([20, 25, 30, 40, 50, 100].includes(v) || v === out.total) && v >= solid * 0.85) ?? null;
  return out;
}

/** 더 읽지 않아도 되는지: 네 숫자와 기준량이 모두 나왔고, %로 견줄 수 있는 숫자는 맞아떨어졌다. */
export const enough = (l: Label): boolean => !!l.nums.kcal && l.per !== null && (['sugar', 'satfat', 'protein'] as const).every((k) => l.nums[k] && l.nums[k]!.how !== 'check');

/** 분류별 1회 섭취참고량(g 또는 ml). 식약처 자료에서 이 사이트의 제품에 붙은 값과 같다. */
export const KINDS = [
  { key: 'snack', name: '과자·초콜릿', serving: 30, unit: 'g' },
  { key: 'ice', name: '아이스크림', serving: 100, unit: 'ml' },
  { key: 'drink', name: '음료', serving: 200, unit: 'ml' },
] as const;

const r1 = (x: number) => Math.round(x * 10) / 10;

/** 표의 숫자(per g당)를 한 번 먹는 양으로 바꾸고 tools/build_data.py의 judge()와 같은 기준으로 판정한다. */
export function judgeLabel(n: Nums, per: number, total: number | null, reference: number) {
  const serving = total !== null && total < reference && reference > 30 ? total : reference;
  const p = Object.fromEntries((Object.keys(n) as Key[]).map((k) => [k, r1((n[k] * serving) / per)])) as Nums;
  const low = p.protein < 2;
  const hits: string[] = [];
  if (p.kcal > 250 && low) hits.push('열량 250kcal 초과 + 단백질 2g 미만');
  if (p.satfat > 4 && low) hits.push('포화지방 4g 초과 + 단백질 2g 미만');
  if (p.sugar > 17 && low) hits.push('당류 17g 초과 + 단백질 2g 미만');
  if (p.kcal > 500) hits.push('열량 500kcal 초과');
  if (p.satfat > 8) hits.push('포화지방 8g 초과');
  if (p.sugar > 34) hits.push('당류 34g 초과');
  return { status: hits.length ? ('fail' as const) : ('pass' as const), hits, serving, per: p };
}
