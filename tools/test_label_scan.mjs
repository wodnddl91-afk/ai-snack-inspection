// 뒷면 찍기의 글자 풀이와 판정 시험. node tools/test_label_scan.mjs (Node 22.18 이상)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, judgeLabel, parseLabel, stitch } from '../site/src/lib/labelScan.ts';

// 1. 판정이 tools/build_data.py의 judge()와 같은지: 성분을 확인한 제품 전부를 뒷면 찍기 쪽 계산에 넣어 견준다
const site = JSON.parse(readFileSync(new URL('../site/src/data/site.json', import.meta.url), 'utf8'));
let n = 0;
for (const p of Object.values(site.products)) {
  const v = p.verdict; if (!v?.per || v.status === 'unknown') continue;
  const { kcal, sugar, satfat, protein } = v.per, j = judgeLabel({ kcal, sugar, satfat, protein }, v.serving, null, v.serving);
  assert.equal(j.status, v.status, p.name); assert.deepEqual(j.hits, v.hits, p.name); n++;
}
assert.ok(n > 100);

// 2. 표를 읽은 글에서 숫자 뽑기
const read = (t) => { const l = parseLabel(t), g = (k) => l.nums[k] && [l.nums[k].v, l.nums[k].how]; return { kcal: g('kcal'), sugar: g('sugar'), satfat: g('satfat'), protein: g('protein'), per: l.per, total: l.total }; };
const tail = ' 1일 영양성분 기준치에 대한 비율은 2,000kcal 기준이므로';
assert.deepEqual(read('총 내용량 90g 470kcal 총 내용량당 나트륨 230mg 12% 탄수화물 55g 17% 당류 33g 33% 지방 26g 48% 트랜스지방 0g 포화지방 17g 113% 콜레스테롤 5mg 2% 단백질 4g 7%' + tail), { kcal: [470, 'check'], sugar: [33, 'ok'], satfat: [17, 'ok'], protein: [4, 'ok'], per: 90, total: 90 });
// g를 9로 읽어도 %와 견주어 바로잡는다
assert.deepEqual(read('총 내용량 60g 30g당 150kcal 탄수화물 189 6% 당류 139 13% 지방 7.89 14% 포화지방 4.49 29% 단백질 29 4%' + tail), { kcal: [150, 'check'], sugar: [13, 'fixed'], satfat: [4.4, 'ok'], protein: [2, 'fixed'], per: 30, total: 60 });
// 숫자와 %가 한 덩어리로 붙은 것
assert.deepEqual(read('30g당 135kcal 당류 505% 포화지방 3.5923% 단백질 294%').sugar, [5, 'fixed']);
assert.deepEqual(read('30g당 135kcal 당류 505% 포화지방 3.5923% 단백질 294%').satfat, [3.5, 'fixed']);
// %와 맞지 않으면 맞다고 하지 않는다
assert.equal(read('당류 18g 81%').sugar[1], 'check');
assert.equal(read('포화지방 7.g 47%').satfat[1], 'check');
// 11g 11%가 1g 1%로 뭉개진 것일 수 있다
assert.equal(read('당류 1g 1% 지방 8.9g 16%').sugar[1], 'check');
// 안내문의 2,000kcal은 열량으로 읽지 않는다
assert.equal(read('당류 5g 5%' + tail).kcal, undefined);

// 3. 낱말 조각 합치기
assert.equal(join('19809', '198mg'), '198mg'); assert.equal(join('탄수화물', 'l312'), '탄수화물'); assert.equal(join('30g당', '30g5'), '30g 당');
assert.equal(stitch([{ s: '지방' }, { s: '1', near: true }, { s: '5.8g', near: true }, { s: '29%' }]), ' 지방 15.8g 29%');
console.log(`통과: 판정 ${n}종 일치, 글자 풀이·합치기 모두 맞음`);
