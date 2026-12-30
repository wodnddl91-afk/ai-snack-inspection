const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
// 포장 그림: 실제 제품 디자인이 아니라 종류만 알려 주는 무늬 없는 포장.
const INK = ['#e5372a', '#ffb703', '#2f6fed', '#12a36b', '#ff7a3d', '#7c4dff', '#ef476f', '#0fa3b1'];
const hue = (s: string) => INK[[...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % INK.length];
export function kind(name: string, cat: string) {
  if (cat.includes('음료')) return /사이다|콜라|페퍼|스프라이트|밀키스|제로/.test(name) ? 'can' : 'bottle';
  if (cat.includes('아이스')) return /콘$|콘 |월드콘|구구콘/.test(name) ? 'cone' : /투게더|하겐다즈|벨지안|파인트|컵/.test(name) ? 'tub' : 'bar';
  if (cat.includes('초콜릿')) return 'choco';
  if (/프링글스/.test(name)) return 'tube';
  if (/빼빼로|포키|스틱|프레첼/.test(name)) return 'stick';
  if (/파이|오예스|몽쉘|카스타드|케이크|케익|후레쉬베리|빅파이/.test(name)) return 'pie';
  if (/에이스|크래커|비스킷|샌드|쿠크다스|다이제|웨하스|버터링/.test(name)) return 'sleeve';
  return /칩|깡|콘|링|스낵|킥|꽈배기|집$|땅콩|볼$|밥$/.test(name) ? 'bag' : 'box';
}
const SHAPE: Record<string, (c: string) => string> = {
  pie: (c) => `<rect x="6" y="30" width="88" height="54" rx="6" fill="${c}"/><path d="M6 30l8-8h88l-8 8z" fill="${c}" opacity=".7"/><circle cx="74" cy="57" r="15" fill="#fff" opacity=".92"/><circle cx="74" cy="57" r="10" fill="#7a4a2b"/><rect x="12" y="42" width="42" height="30" rx="5" fill="#fff"/>`,
  stick: (c) => `<rect x="30" y="6" width="40" height="88" rx="4" fill="${c}"/><path d="M30 20h40" stroke="#0002" stroke-width="2"/><rect x="35" y="28" width="30" height="32" rx="4" fill="#fff"/><path d="M40 68v20M48 68v20M56 68v20" stroke="#fff" stroke-width="3" opacity=".75" stroke-linecap="round"/>`,
  sleeve: (c) => `<path d="M3 36l10 5v20l-10 5zM97 36l-10 5v20l10 5z" fill="${c}" opacity=".75"/><rect x="12" y="30" width="76" height="44" rx="9" fill="${c}"/><rect x="24" y="38" width="52" height="28" rx="5" fill="#fff"/>`,
  tube: (c) => `<rect x="30" y="12" width="40" height="82" rx="6" fill="${c}"/><ellipse cx="50" cy="13" rx="20" ry="6" fill="#e8eced"/><rect x="34" y="36" width="32" height="34" rx="5" fill="#fff"/>`,
  bag: (c) => `<path d="M14 8h72l-4 6 4 6v72l-4 5 4 5H14l4-5-4-5V20l4-6z" fill="${c}"/><path d="M14 20h72M14 92h72" stroke="#0002" stroke-width="2"/><rect x="24" y="36" width="52" height="34" rx="6" fill="#fff"/>`,
  box: (c) => `<rect x="12" y="18" width="76" height="72" rx="5" fill="${c}"/><path d="M12 30h76" stroke="#0002" stroke-width="2"/><rect x="22" y="40" width="56" height="34" rx="5" fill="#fff"/><path d="M12 18l8-8h76l-8 8z" fill="${c}" opacity=".7"/>`,
  choco: (c) => `<rect x="10" y="26" width="80" height="54" rx="5" fill="#5b3a29"/><rect x="10" y="26" width="58" height="54" rx="5" fill="${c}"/><rect x="17" y="38" width="44" height="30" rx="4" fill="#fff"/>`,
  bar: (c) => `<rect x="43" y="66" width="14" height="30" rx="5" fill="#d9b88a"/><rect x="24" y="6" width="52" height="68" rx="16" fill="${c}"/><rect x="31" y="20" width="38" height="34" rx="6" fill="#fff"/>`,
  cone: (c) => `<path d="M30 44h40L50 98z" fill="#d9a55b"/><path d="M34 52l28 14M38 62l20 10M66 52L40 66" stroke="#0002" stroke-width="2"/><path d="M26 44a24 30 0 0 1 48 0z" fill="${c}"/><rect x="32" y="18" width="36" height="22" rx="5" fill="#fff"/>`,
  tub: (c) => `<path d="M16 34h68l-6 56H22z" fill="${c}"/><rect x="12" y="22" width="76" height="14" rx="5" fill="${c}"/><path d="M12 36h76" stroke="#0002" stroke-width="2"/><rect x="26" y="46" width="48" height="30" rx="5" fill="#fff"/>`,
  can: (c) => `<rect x="26" y="8" width="48" height="86" rx="10" fill="${c}"/><rect x="26" y="8" width="48" height="9" rx="4" fill="#cfd6d7"/><rect x="26" y="86" width="48" height="8" rx="4" fill="#cfd6d7"/><rect x="31" y="34" width="38" height="34" rx="5" fill="#fff"/>`,
  bottle: (c) => `<rect x="41" y="4" width="18" height="12" rx="3" fill="#3a506b"/><path d="M38 16h24l8 18v54a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8V34z" fill="#dff1f6" stroke="${c}" stroke-width="3"/><rect x="30" y="44" width="40" height="32" fill="${c}"/><rect x="34" y="48" width="32" height="24" rx="3" fill="#fff"/>`,
};
// 광택과 포장 주름: 종류마다 다른 자리
const GLOSS: Record<string, string> = {
  pie: '<path d="M11 36v42" stroke="#fff" stroke-width="4" opacity=".25" stroke-linecap="round"/>',
  stick: '<path d="M34 10v80" stroke="#fff" stroke-width="3" opacity=".3" stroke-linecap="round"/>',
  sleeve: '<path d="M18 36c14-3 50-3 64 0" stroke="#fff" stroke-width="4" opacity=".3" fill="none" stroke-linecap="round"/>',
  tube: '<path d="M35 22v66" stroke="#fff" stroke-width="4" opacity=".3" stroke-linecap="round"/>',
  bag: '<path d="M20 22c4 18 4 50 0 68" stroke="#fff" stroke-width="5" opacity=".28" fill="none" stroke-linecap="round"/><path d="M18 11v6M26 11v6M34 11v6M42 11v6M50 11v6M58 11v6M66 11v6M74 11v6M82 11v6M18 94v5M26 94v5M34 94v5M42 94v5M50 94v5M58 94v5M66 94v5M74 94v5M82 94v5" stroke="#0003" stroke-width="1.6"/><circle cx="68" cy="80" r="7" fill="#fff" opacity=".85"/>',
  box: '<path d="M18 34v52" stroke="#fff" stroke-width="5" opacity=".25" stroke-linecap="round"/><rect x="62" y="78" width="20" height="7" rx="2" fill="#fff" opacity=".8"/>',
  choco: '<path d="M72 30v46M80 30v46M68 44h22M68 60h22" stroke="#0004" stroke-width="1.6"/><path d="M15 32v42" stroke="#fff" stroke-width="4" opacity=".25" stroke-linecap="round"/>',
  bar: '<path d="M31 16c-2 14-2 34 0 48" stroke="#fff" stroke-width="5" opacity=".3" fill="none" stroke-linecap="round"/><path d="M60 66c4 0 6-3 6-7" stroke="#0002" stroke-width="3" fill="none"/>',
  cone: '<path d="M33 40c0-12 6-20 12-23" stroke="#fff" stroke-width="4" opacity=".35" fill="none" stroke-linecap="round"/>',
  tub: '<path d="M24 42l4 44" stroke="#fff" stroke-width="5" opacity=".25" stroke-linecap="round"/>',
  can: '<path d="M33 20v62" stroke="#fff" stroke-width="5" opacity=".3" stroke-linecap="round"/><ellipse cx="50" cy="10" rx="9" ry="2.5" fill="#9aa4a6"/>',
  bottle: '<path d="M37 38v46" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/>',
};
const LABEL_BOX: Record<string, string> = { pie: '42,12,30,42', stick: '28,35,32,30', sleeve: '38,24,28,52', tube: '36,34,34,32', bag: '36,24,34,52', box: '40,22,34,56', choco: '38,17,30,44', bar: '20,31,34,38', cone: '18,32,22,36', tub: '46,26,30,48', can: '34,31,34,38', bottle: '48,34,24,32' };
// 이름표 글자는 가장 긴 낱말이 한 줄에 들어가게 줄인다(낱말 중간에서 끊기지 않게)
function pkFit(n: string) { const m = Math.max(...n.split(/\s+/).map((w) => w.length)), rows = n.split(/\s+/).length; return Math.max(0.63, Math.min(1, 3.6 / m, 3.2 / rows)).toFixed(2); }
export function pack(it: { n: string }, cat: string) {
  const k = kind(it.n, cat), [t, l, h, w] = LABEL_BOX[k].split(',');
  return `<span class="pack" data-k="${k}" aria-hidden="true"><svg viewBox="0 0 100 100" aria-hidden="true">${SHAPE[k](hue(it.n))}${GLOSS[k]}</svg><span class="pk-name" style="top:${t}%;left:${l}%;height:${h}%;width:${w}%"><span style="font-size:${pkFit(it.n)}em">${esc(it.n)}</span></span></span>`;
}
