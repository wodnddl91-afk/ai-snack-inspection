// AI가 해 준 답을 통째로 붙여 넣으면, 그 글에서 간식 이름을 찾아 제품마다 판정을 돌려준다.
// 글은 브라우저 안에서만 읽는다(어디로도 보내지 않는다). 이름 목록은 /api/names.json — GenRank.com API 응답의 제품 이름이다.

/** [GenRank 제품 이름, slug, 판정, 식약처 등록명(없으면 빈칸), 추천한 AI 수] */
export type NameRow = [name: string, slug: string, v: 'pass' | 'fail' | 'unknown', alias?: string, by?: number];
export type Found = { name: string; slug: string; v: 'pass' | 'fail' | 'unknown'; at: number };

/** 띄어쓰기·기호·대소문자 차이를 없앤 비교용 글자열 */
export const norm = (s: string) => s.toLowerCase().replace(/[^0-9a-z가-힣]+/g, '');

/** 이름이 이보다 짧으면 다른 낱말 속에 우연히 들어갈 수 있어 찾지 않는다. 성분을 확인한 제품은 2자(몽쉘, 칙촉)까지 받되 낱말 첫머리일 때만. */
const MIN = { known: 2, unknown: 4 };

export function findProducts(text: string, rows: NameRow[]): Found[] {
  const flat = norm(text);
  const raw = text.toLowerCase();
  const cand: { row: NameRow; key: string }[] = [];
  for (const row of rows) {
    const min = row[2] === 'unknown' ? MIN.unknown : MIN.known;
    for (const k of [norm(row[0]), row[3] ? norm(row[3]) : '']) if (k.length >= min) cand.push({ row, key: k });
  }
  // 긴 이름부터 자리를 잡는다: "미쯔 황치즈"가 잡힌 자리에 "미쯔"가 또 잡히지 않게
  cand.sort((a, b) => b.key.length - a.key.length);
  const taken: [number, number][] = [];
  const seen = new Set<string>();
  const out: Found[] = [];
  for (const { row, key } of cand) {
    if (seen.has(row[1])) continue;
    // 세 글자 이하 이름은 원문에서 한글 낱말의 첫머리일 때만 인정한다("하다가나"의 "가나"는 아님)
    if (key.length <= 3 && !new RegExp(`(^|[^가-힣])${row[0].toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(raw)) continue;
    for (let i = flat.indexOf(key); i >= 0; i = flat.indexOf(key, i + 1)) {
      const end = i + key.length;
      if (taken.some(([a, b]) => i < b && end > a)) continue;
      taken.push([i, end]); seen.add(row[1]);
      out.push({ name: row[0], slug: row[1], v: row[2], at: i });
      break;
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

export const PASTE_MSG = {
  none: '붙여 넣은 글에서 아는 간식 이름을 찾지 못했습니다. 제품 이름이 들어 있는 답을 붙여 넣어 주세요.',
  failed: '간식 이름 목록을 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.',
};
