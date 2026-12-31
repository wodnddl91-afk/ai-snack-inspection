// 사진 → 글자 읽기 좋은 흑백 그림. 그늘과 번들거림을 지우고, 어두운 바탕의 흰 글씨는 뒤집고, 기울어진 줄을 바로 세운다.
// 화면 요소를 쓰지 않는 계산만 모아 두었다(시험: tools/test_label_scan.mjs).

export type Gray = { w: number; h: number; d: Uint8ClampedArray };

/** 네모 안 평균을 빠르게 내기 위한 누적합 */
function sums({ w, h, d }: Gray) {
  const s = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += d[y * w + x]; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + row; } }
  return (x0: number, y0: number, x1: number, y1: number) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); return (s[y1 * (w + 1) + x1] - s[y0 * (w + 1) + x1] - s[y1 * (w + 1) + x0] + s[y0 * (w + 1) + x0]) / Math.max(1, (x1 - x0) * (y1 - y0)); };
}

/** 둘레 밝기에 견주어 글자만 검게 남긴다. light면 어두운 바탕의 흰 글씨를 남긴다. */
export function flatten(g: Gray, light = false): Gray {
  const { w, h } = g, n = w * h, d = light ? g.d.map((v) => 255 - v) : g.d, mean = sums({ w, h, d });
  const out = new Uint8ClampedArray(n).fill(255), far = new Uint8ClampedArray(n);
  // 넓게 한 번, 좁게 한 번 본다. 넓게 보면 굵은 글씨가 살고, 좁게 보면 검은 띠 가장자리에 붙은 글씨가 깎이지 않는다.
  for (const r of [Math.max(12, Math.round(Math.max(w, h) / 50)), Math.max(7, Math.round(Math.max(w, h) / 105))]) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; far[i] = Math.min(255, Math.abs(d[i] - mean(x - r, y - r, x + r + 1, y + r + 1))); }
    const spread = sums({ w, h, d: far });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, m = mean(x - r, y - r, x + r + 1, y + r + 1), s = spread(x - r, y - r, x + r + 1, y + r + 1);
      // 글씨는 자리를 조금만 차지해 평균에서 멀고, 바탕은 가깝다. 평균 차이보다 뚜렷이 먼 것만 글씨로 본다(반대 색 글씨 둘레의 바탕은 여기서 걸러진다).
      const v = 255 - Math.max(0, Math.min(1, ((m - d[i]) / Math.max(12, s) - 0.95) / 0.6)) * 255;
      if (v < out[i]) out[i] = v;
    }
  }
  return { w, h, d: out };
}

/** 표의 가로줄·세로줄과 큰 검은 덩어리를 지운다. 줄이 글자에 붙으면 글자를 잘못 읽는다. */
export function unrule(g: Gray): Gray {
  const { w, h } = g, d = new Uint8ClampedArray(g.d), src = g.d;
  const wipe = (len: number, count: number, at: (i: number, k: number) => number, lines: number) => {
    for (let i = 0; i < lines; i++) { let from = -1, gap = 0; for (let k = 0; k <= count; k++) { const ink = k < count && src[at(i, k)] < 140; if (ink) { if (from < 0) from = k; gap = 0; } else if (from >= 0 && (++gap > 2 || k === count)) { if (k - gap - from >= len) for (let q = from; q < k; q++) d[at(i, q)] = 255; from = -1; gap = 0; } } }
  };
  wipe(Math.round(w / 14), w, (y, x) => y * w + x, h);
  wipe(Math.round(h / 9), h, (x, y) => y * w + x, w);
  return { w, h, d };
}

/** 세로로 자른 띠마다 줄의 높낮이를 견주어, 왼쪽에서 오른쪽으로 얼마나 기울었는지(기울기)를 잰다. 위와 아래를 따로 재면 비스듬히 찍은 것도 펴진다. */
function tilt(g: Gray, y0: number, y1: number): number {
  const { w, d } = g, n = 24, bw = Math.floor(w / n), H = y1 - y0;
  const col = Array.from({ length: n }, (_, b) => { const p = new Float32Array(H); for (let y = 0; y < H; y++) { let s = 0; for (let x = b * bw; x < (b + 1) * bw; x += 2) s += 255 - d[(y0 + y) * w + x]; p[y] = s; } return p; });
  let best = 0, top = -1;
  for (let k = -28; k <= 28; k++) {
    const m = k / 200; const acc = new Float32Array(H);
    for (let b = 0; b < n; b++) { const off = Math.round(m * (b - n / 2 + 0.5) * bw); for (let y = Math.max(0, -off); y < Math.min(H, H - off); y++) acc[y] += col[b][y + off]; }
    let e = 0; for (let y = 1; y < H; y++) e += (acc[y] - acc[y - 1]) ** 2;
    if (e > top) { top = e; best = m; }
  }
  return best;
}

const tilts = (g: Gray): [number, number, number] => { const { h } = g; return [tilt(g, 0, Math.round(h * 0.5)), tilt(g, Math.round(h * 0.25), Math.round(h * 0.75)), tilt(g, Math.round(h * 0.5), h)]; };

/** 기울어진 줄을 가로로 편다. */
export function level(g: Gray, [a, m, z]: [number, number, number]): Gray {
  const { w, h, d } = g;
  if (Math.max(Math.abs(a), Math.abs(m), Math.abs(z)) < 0.004) return g;
  const at = (y: number) => { const t = y / h; return t <= 0.25 ? a : t >= 0.75 ? z : t < 0.5 ? a + ((m - a) * (t - 0.25)) / 0.25 : m + ((z - m) * (t - 0.5)) / 0.25; };
  const out = new Uint8ClampedArray(w * h).fill(255);
  for (let y = 0; y < h; y++) { const s = at(y); for (let x = 0; x < w; x++) { const v = y + s * (x - w / 2), i = Math.floor(v), f = v - i; if (i >= 0 && i + 1 < h) out[y * w + x] = d[i * w + x] * (1 - f) + d[(i + 1) * w + x] * f; } }
  return { w, h, d: out };
}

type Box = { x0: number; y0: number; x1: number; y1: number };
/** near: 바로 앞 조각과 붙어 있다시피 하다(숫자가 갈라졌으면 이어 붙인다) */
export type Piece = Box & { img: Gray; near?: boolean };

/** 이어진 덩어리를 찾아, 글자로 보기엔 너무 크거나 작은 것(테두리 조각, 잡티, 그림자)을 버리고 상자만 돌려준다. */
function blobs(g: Gray): Box[] {
  const { w, h } = g, seen = new Uint8Array(w * h), stack: number[] = [], out: Box[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || g.d[i] > 150) continue;
    let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; seen[i] = 1; stack.push(i);
    while (stack.length) { const q = stack.pop()!, x = q % w, y = (q / w) | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) { const k = v * w + u; if (!seen[k] && g.d[k] <= 150) { seen[k] = 1; stack.push(k); } } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (n < 6 || bw > w / 7 || bh > h / 10 || bw > 11 * bh) continue;
    out.push({ x0, y0, x1, y1 });
  }
  return out;
}

/** 가까이 붙은 글자끼리 낱말로 묶어 조각 그림으로 잘라 낸다. 줄 나누기를 읽기 도구에 맡기면 표의 줄을 통째로 빼먹는 일이 있다. */
export function pieces(g: Gray): Piece[] {
  const { w, d } = g, all = blobs(g), hs = all.map((b) => b.y1 - b.y0 + 1).filter((t) => t >= 9).sort((a, b) => a - b);
  if (!hs.length) return [];
  const em = Math.max(12, hs[Math.floor(hs.length * 0.7)]);
  const b = all.filter((q) => { const bw = q.x1 - q.x0 + 1, bh = q.y1 - q.y0 + 1; return !(bh < em * 0.35 && bw > em * 1.15) && !(bh > em * 1.7 && bw < em * 0.5) && bh < em * 3; }).sort((p, q) => p.x0 - q.x0);
  const root = b.map((_, i) => i), top = (i: number): number => (root[i] === i ? i : (root[i] = top(root[i])));
  for (let i = 0; i < b.length; i++) for (let k = i + 1; k < b.length; k++) {
    const p = b[i], q = b[k], gx = q.x0 - p.x1; if (gx > em * 0.46) break;
    const lap = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0) + 1, low = Math.min(p.y1 - p.y0, q.y1 - q.y0) + 1;
    if (lap > low * 0.35 || (gx <= 0 && lap > -em * 0.2)) root[top(k)] = top(i);
  }
  const sets = new Map<number, Box>();
  b.forEach((q, i) => { const r = top(i), s = sets.get(r); sets.set(r, s ? { x0: Math.min(s.x0, q.x0), y0: Math.min(s.y0, q.y0), x1: Math.max(s.x1, q.x1), y1: Math.max(s.y1, q.y1) } : { ...q }); });
  // 한 글자의 획이 따로 묶여 남의 상자 안에 들어간 것은 합친다
  const boxes = [...sets.values()];
  for (let again = true; again; ) { again = false; for (let i = 0; i < boxes.length && !again; i++) for (let k = i + 1; k < boxes.length; k++) { const p = boxes[i], q = boxes[k], ox = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), oy = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); if (ox > Math.min(p.x1 - p.x0, q.x1 - q.x0) * 0.4 && oy > Math.min(p.y1 - p.y0, q.y1 - q.y0) * 0.4) { boxes[i] = { x0: Math.min(p.x0, q.x0), y0: Math.min(p.y0, q.y0), x1: Math.max(p.x1, q.x1), y1: Math.max(p.y1, q.y1) }; boxes.splice(k, 1); again = true; break; } } }
  const out: Piece[] = [];
  for (const s of boxes) {
    const bw = s.x1 - s.x0 + 1, bh = s.y1 - s.y0 + 1; if (bh < em * 0.62 || bh > em * 3.2 || bw < em * 0.35) continue;
    const m = Math.round(em * 0.35), W = bw + 2 * m, H = bh + 2 * m, o = new Uint8ClampedArray(W * H).fill(255);
    let ink = 0; for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) { const v = d[y * w + x]; if (v < 150) ink++; o[(y - s.y0 + m) * W + x - s.x0 + m] = v; }
    if (ink < bw * bh * 0.08 || ink > bw * bh * 0.75) continue;
    out.push({ ...s, img: { w: W, h: H, d: o } });
  }
  // 위에서 아래로, 같은 줄이면 왼쪽부터
  out.sort((p, q) => p.y0 + p.y1 - q.y0 - q.y1);
  const lines: Piece[][] = [];
  for (const q of out) { const l = lines.find((r) => { const z = r[r.length - 1]; return Math.abs(z.y0 + z.y1 - q.y0 - q.y1) / 2 < em * 0.55 && !r.some((t) => q.x0 < t.x1 && q.x1 > t.x0); }); l ? l.push(q) : lines.push([q]); }
  return lines.flatMap((l) => l.sort((p, q) => p.x0 - q.x0).map((q, i) => ({ ...q, near: i > 0 && q.x0 - l[i - 1].x1 < em * 0.85 })));
}

/** 기울기는 검은 글씨에서 한 번만 재서 두 그림에 똑같이 쓴다. */
export function prepare(g: Gray): { dark: Gray; light: () => Gray } {
  const dark = flatten(g), t = tilts(dark);
  return { dark: unrule(level(dark, t)), light: () => unrule(level(flatten(g, true), t)) };
}

/** 읽기 도구에 넘길 그림 파일(PGM) */
export function pgm({ w, h, d }: Gray): Uint8Array<ArrayBuffer> {
  const head = new TextEncoder().encode(`P5\n${w} ${h}\n255\n`), out = new Uint8Array(head.length + d.length);
  out.set(head); out.set(d, head.length); return out;
}
