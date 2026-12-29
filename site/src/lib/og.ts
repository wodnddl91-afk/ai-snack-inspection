import sharp from 'sharp';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const FONT = "'Pretendard','Noto Sans CJK KR','Noto Sans KR','Malgun Gothic',sans-serif";

/** 글자 수로 줄을 나눈다(한글 기준 폭). */
function wrap(text: string, max: number, lines = 3) {
  const out: string[] = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].slice(0, max - 1) + '…'; }
  return out;
}

export async function ogPng(opts: { title: string; sub: string; status?: 'pass' | 'fail' | 'unknown' | null; foot: string }) {
  const { title, sub, status, foot } = opts;
  const color = status === 'fail' ? '#c2331f' : status === 'pass' ? '#1c5aa6' : '#9aa5a7';
  const label = status === 'fail' ? '반려' : status === 'pass' ? '통과' : status === 'unknown' ? '미확인' : '';
  const lines = wrap(title, status ? 13 : 17);
  const size = lines.length > 2 ? 68 : 82;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#e8ede9"/>
  <g stroke="#dfe6e1" stroke-width="2">${[150, 300, 450, 600, 750, 900, 1050].map((x) => `<path d="M${x} 0V630"/>`).join('')}${[157, 315, 472].map((y) => `<path d="M0 ${y}H1200"/>`).join('')}</g>
  <rect x="50" y="50" width="1100" height="530" rx="18" fill="#fbfcfa" stroke="#c3cdc7" stroke-width="2"/>
  <g transform="translate(100 108) rotate(-12)"><circle r="17" fill="none" stroke="#c2331f" stroke-width="5"/><circle r="8" fill="#c2331f"/></g>
  <text x="132" y="120" font-family="${FONT}" font-size="32" font-weight="800" fill="#17231f">AI 간식 검수일지</text>
  ${lines.map((l, i) => `<text x="96" y="${250 + i * (size + 14)}" font-family="${FONT}" font-size="${size}" font-weight="800" fill="#17231f" letter-spacing="-2">${esc(l)}</text>`).join('')}
  <text x="96" y="${270 + lines.length * (size + 14)}" font-family="${FONT}" font-size="34" fill="#51605a">${esc(sub)}</text>
  <text x="96" y="540" font-family="${FONT}" font-size="26" fill="#51605a">${esc(foot)}</text>
  ${label ? `<g transform="translate(960 300) rotate(${status === 'fail' ? 7 : -9})"><circle r="150" fill="none" stroke="${color}" stroke-width="16"/><circle r="126" fill="none" stroke="${color}" stroke-width="3"/><text y="${status === 'unknown' ? 26 : 38}" text-anchor="middle" font-family="'Noto Serif CJK KR','Batang',${FONT}" font-size="${status === 'unknown' ? 72 : 108}" font-weight="900" fill="${color}">${label}</text></g>` : ''}
</svg>`;
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer();
}
export const png = (buf: Buffer) => new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/png' } });
