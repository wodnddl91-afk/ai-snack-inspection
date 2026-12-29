# Build a unified MFDS index from (a) local CSV (data_raw/mfds/processed_food.csv, truncated 50k rows)
# and (b) portal search caches (data_raw/mfds/search/*.json, search2/*.json).
# Output: data_raw/mfds/index.json  (list of row dicts in the helper's field format, deduped by code)
import csv, json, os, glob, sys, re
ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
csv.field_size_limit(10**9)
rows = {}
def put(r, src):
    code = r.get('code') or ''
    key = code or (r['name'] + '|' + r.get('maker', '') + '|' + r.get('asof', ''))
    if key not in rows:
        r = dict(r); r['src'] = src; rows[key] = r
with open(os.path.join(ROOT, 'data_raw/mfds/processed_food.csv'), encoding='cp949', errors='replace', newline='') as f:
    rd = csv.DictReader(f)
    for c in rd:
        put({'code': c['식품코드'], 'name': c['식품명'], 'cat': c['식품대분류명'], 'rep': c['대표식품명'],
             'base': c['영양성분함량기준량'], 'kcal': c['에너지(kcal)'], 'protein': c['단백질(g)'], 'fat': c['지방(g)'],
             'carb': c['탄수화물(g)'], 'sugar': c['당류(g)'], 'sodium': c['나트륨(mg)'], 'satfat': c['포화지방산(g)'],
             'serving': c['1회 섭취참고량'], 'weight': c['식품중량'], 'maker': c['제조사명'], 'asof': c['데이터기준일자'],
             'importer': c['수입업체명'], 'distributor': c['유통업체명'], 'origin': c['원산지국명']}, 'csv')
n_csv = len(rows)
for fp in glob.glob(os.path.join(ROOT, 'data_raw/mfds/search*/*.json')):
    d = json.load(open(fp, encoding='utf-8'))
    for t in d.get('tries', []):
        for r in (t.get('rows') or []):
            put(r, 'portal')
json.dump(list(rows.values()), open(os.path.join(ROOT, 'data_raw/mfds/index.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('csv rows', n_csv, 'total unique', len(rows))
