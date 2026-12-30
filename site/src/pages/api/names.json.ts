import type { APIRoute } from 'astro';
import { products } from '../../lib/data';
import type { NameRow } from '../../lib/pasteCheck';

// 붙여 넣기 검수가 쓰는 이름 목록. GenRank.com API 응답에 나온 제품 이름과 이 사이트의 판정.
export const GET: APIRoute = () => {
  const rows: NameRow[] = Object.values(products).filter((p) => p.match !== 'not_product').map((p) => {
    const v = (p.verdict?.status ?? 'unknown') as NameRow[2];
    return p.mfds?.name && p.verdict ? [p.name, p.slug, v, p.mfds.name] : [p.name, p.slug, v];
  });
  return new Response(JSON.stringify({ source: '출처: GenRank.com', rows }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
