// 빈 결과 · 느린 응답 · 오류를 화면에서 알리는 곳 (심사 기준 "안정성")
//
// 화면은 GenRank.com API를 직접 부르지 않고, 매주 받아 저장해 둔 응답으로 만든
// 질문별 자료(/api/q/<질문>.json)를 읽는다. 그 자료를 읽다가 생기는 세 가지 경우를 여기서 다룬다.
//   1) 느린 응답: 2.5초가 지나면 onSlow()로 "응답이 느립니다"를 화면에 띄운다.
//   2) 오류: 8초 안에 안 오거나, 200이 아니거나, 200인데 제품 목록이 없는 깨진 응답이면 던진다.
//      부르는 쪽(index.astro의 load())이 "불러오지 못했습니다" + [다시 시도] 버튼을 띄우고 이전 질문을 그대로 둔다.
//   3) 빈 결과: 응답은 정상인데 확인된 제품이 0개면 isEmpty()가 참.
//      부르는 쪽(renderPicks())이 "영양성분을 확인한 제품이 아직 없습니다. 다른 질문을 골라 주세요."를 띄운다.
export const SLOW_MS = 2500;
export const TIMEOUT_MS = 8000;
export const MSG = {
  loading: 'AI 답변을 불러오는 중입니다.',
  slow: '응답이 느립니다. 조금만 기다려 주세요. 8초 안에 오지 않으면 이전 질문으로 돌아갑니다.',
  failed: '이 질문의 데이터를 불러오지 못했습니다. 이전 질문을 그대로 보여 줍니다.',
  retry: '다시 시도',
  empty: '이 질문에서는 영양성분을 확인한 제품이 아직 없습니다. 다른 질문을 골라 주세요.',
};

export async function fetchQuestion<T>(url: string, onSlow: () => void): Promise<T> {
  const slow = setTimeout(onSlow, SLOW_MS);
  let r: Response;
  try { r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) }); } finally { clearTimeout(slow); }
  if (!r.ok) throw new Error(String(r.status));
  const body = await r.json();
  if (!body || !Array.isArray(body.items) || !body.tally || typeof body.week !== 'string' || typeof body.category !== 'string' || typeof body.question !== 'string') throw new Error('bad');
  return body as T;
}

export const isEmpty = (q: { items: unknown[] }) => !q.items.length;
