// 글자 읽기 도구와 글자 자료를 꾸러미에서 사이트로 옮긴다. 남의 서버를 거치지 않고 이 사이트에서 바로 받게 하려는 것이다. npm run build·dev 앞에 돈다.
import { copyFileSync, mkdirSync } from 'node:fs';
const from = new URL('../node_modules/', import.meta.url), to = new URL('../public/ocr/', import.meta.url);
for (const d of ['core/', 'lang/']) mkdirSync(new URL(d, to), { recursive: true });
copyFileSync(new URL('tesseract.js/dist/worker.min.js', from), new URL('worker.min.js', to));
for (const k of ['', '-simd', '-relaxedsimd']) copyFileSync(new URL(`tesseract.js-core/tesseract-core${k}-lstm.wasm.js`, from), new URL(`core/tesseract-core${k}-lstm.wasm.js`, to));
for (const l of ['kor', 'eng']) copyFileSync(new URL(`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, from), new URL(`lang/${l}.traineddata.gz`, to));
