// 사진 한 장 → 영양정보 숫자. 읽기 도구(tesseract.js)와 글자 자료는 이 사이트에서 받아 이 기기 안에서 돌린다. 사진은 어디로도 보내지 않는다.
import { type Gray, pgm, pieces, prepare } from './labelImage';
import { type Label, enough, join, parseLabel, stitch } from './labelScan';

type Reader = { recognize: (img: Blob) => Promise<{ data: { text: string } }>; setParameters: (p: Record<string, string>) => Promise<unknown> };
let readers: Promise<[Reader, Reader]> | null = null;

/** 한글용과 숫자용 읽기 도구를 하나씩 켠다. 처음 한 번만 받는다(약 9MB). */
function open(base: string): Promise<[Reader, Reader]> {
  readers ??= (async () => {
    const m = await import('tesseract.js/dist/tesseract.esm.min.js');
    const create = (m.createWorker ?? m.default.createWorker) as (lang: string, oem: number, o: object) => Promise<Reader>;
    const opt = { workerPath: `${base}worker.min.js`, corePath: `${base}core`, langPath: `${base}lang`, workerBlobURL: false, gzip: true };
    const [ko, en] = await Promise.all([create('kor', 1, opt), create('eng', 1, opt)]);
    await ko.setParameters({ tessedit_pageseg_mode: '7' });
    await en.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789.,%gmkcalL' });
    return [ko, en] as [Reader, Reader];
  })().catch((e) => { readers = null; throw e; });
  return readers;
}

async function toGray(file: Blob): Promise<Gray> {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1520 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, w, h); bmp.close();
  const p = g.getImageData(0, 0, w, h).data, d = new Uint8ClampedArray(w * h);
  for (let i = 0; i < d.length; i++) d[i] = p[i * 4] * 0.299 + p[i * 4 + 1] * 0.587 + p[i * 4 + 2] * 0.114;
  return { w, h, d };
}

const breathe = () => new Promise((r) => setTimeout(r, 30));

export async function readLabel(file: Blob, base: string, step: (msg: string, part: number) => void): Promise<Label> {
  step('읽기 도구를 준비하는 중', 0.05);
  const tools = open(base); tools.catch(() => {});
  const gray = await toGray(file);
  step('기울어진 사진을 펴고 그늘을 지우는 중', 0.15); await breathe();
  const sheet = prepare(gray), [ko, en] = await tools;
  let text = '', label = parseLabel('');
  // 검은 글씨를 먼저 읽고, 빠진 숫자가 있을 때만 흰 글씨를 읽는다
  for (const [n, look] of [() => sheet.dark, sheet.light].entries()) {
    const all = pieces(look()).slice(0, 170), got: { s: string; near?: boolean }[] = [];
    for (const [i, q] of all.entries()) {
      const img = new Blob([pgm(q.img)]), [a, b] = await Promise.all([ko.recognize(img), en.recognize(img)]);
      got.push({ s: join(a.data.text, b.data.text), near: q.near });
      if (i % 5 === 4 || i === all.length - 1) {
        step(`${n ? '흰' : '검은'} 글씨를 읽는 중`, 0.2 + n * 0.4 + (0.4 * (i + 1)) / all.length);
        label = parseLabel(`${text} ${stitch(got)}`); if (enough(label)) return label;
      }
    }
    text += ` ${stitch(got)}`;
  }
  return label;
}
