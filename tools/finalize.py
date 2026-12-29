# Assemble data/matches.json and data/matches_summary.txt from strict matches (match2.py) + not_product rules.
# Usage: python3 -I finalize.py   (run match2.py and build_index.py first)
import json, re, os, sys
from collections import Counter, defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
import match2 as M
OVR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'overrides.json'), encoding='utf-8')) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'overrides.json')) else {}
# not_product: exact entity names (brands, stores, fresh/generic foods, categories)
NP_NAMES = set(['오리온','농심','해태','롯데','노브랜드','GS25','Costco','세븐일레븐','CU','닥터유 (Doctor You) 브랜드','닥터유 브랜드','올가홀푸드','선명농수산','산과들에',
 '바나나','사과','아몬드','호두','캐슈넛','블루베리','오이','당근 (채소)','파프리카 (채소)','방울토마토','삶은 달걀','그릭요거트','베리류','구운 병아리콩',
 '에다마메 (삶은 콩)','무염 견과류','하루 견과','후무스','감자칩','콘칩','육포','아이스크림','초콜릿','탄산음료','콜라','요거트','빵','쿠키','케이크','사탕'])
def np_check(name, slug_over=None):
    if name in NP_NAMES: return True
    if re.search(r'브랜드$', name): return True
    return False
FIELDS = ['code','name','cat','rep','base','kcal','protein','fat','carb','sugar','sodium','satfat','serving','weight','maker','asof']
out = {}
summary = defaultdict(Counter)
matched_lines = defaultdict(list)
for slug, v in M.__dict__.get('_m2', {}).items(): pass
m2 = json.load(open(ROOT + '/data_raw/mfds/match2.json', encoding='utf-8'))
for slug, v in m2.items():
    name = v['name']; cat = v['cat']
    if slug in OVR:
        o = OVR[slug]
        st = o['status']; why = o['why']; mfds = None
        if st == 'matched':
            # override: pick exact row by code or name
            mfds = o.get('mfds')
        out[slug] = {'name': name, 'status': st, 'why': why, **({'mfds': mfds} if st == 'matched' else {})}
        summary[cat][st] += 1
        if st == 'matched': matched_lines[cat].append((name, mfds))
        continue
    if np_check(name):
        out[slug] = {'name': name, 'status': 'not_product', 'why': '제품 한 개가 아닌 브랜드·매장·생식품·범주명'}
        summary[cat]['not_product'] += 1; continue
    hit = v['hit']
    if hit:
        mfds = {k: hit.get(k, '') for k in FIELDS}
        why = ('기본 맛(오리지널) 기준; ' if v['hit_from'] == 'family' else '') + '제품명·제조사 일치(식약처 행 최신 자료 ' + (hit.get('asof') or '') + ')'
        out[slug] = {'name': name, 'status': 'matched', 'mfds': mfds, 'why': why}
        summary[cat]['matched'] += 1
        matched_lines[cat].append((name, mfds))
    else:
        if v['exact_n'] == 0 and v['fam_n'] == 0:
            why = '식약처 가공식품 표준데이터에 같은 제품명 행 없음(검색 확인)'
        else:
            why = '같은 이름 행은 있으나 브랜드 소유사·제조사 불일치 또는 영양 필드 누락으로 확정 불가'
        out[slug] = {'name': name, 'status': 'not_found', 'why': why}
        summary[cat]['not_found'] += 1
os.makedirs(ROOT + '/data', exist_ok=True)
json.dump(out, open(ROOT + '/data/matches.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
lines = ['# matches summary (status counts per category)']
for c in ['snack','chocolate','frozen','softdrink']:
    s = summary[c]
    lines.append(f"{c}: matched {s['matched']}, not_product {s['not_product']}, not_found {s['not_found']}, total {sum(s.values())}")
tot = Counter(v['status'] for v in out.values())
lines.append(f"TOTAL unique slugs {len(out)}: " + ', '.join(f'{k} {n}' for k, n in tot.items()))
lines.append('')
lines.append('# matched entities: entity name -> MFDS name / maker / base / kcal / protein / sugar / satfat / sodium / serving')
for c in ['snack','chocolate','frozen','softdrink']:
    lines.append(f'## {c}')
    for name, mf in matched_lines[c]:
        lines.append(f"{name} -> {mf['name']} / {mf['maker']} / base {mf['base']} / kcal {mf['kcal']} / protein {mf['protein']} / sugar {mf['sugar']} / satfat {mf['satfat']} / sodium {mf['sodium']} / serving {mf['serving']} (weight {mf['weight']})")
open(ROOT + '/data/matches_summary.txt', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('\n'.join(lines[:6]))
