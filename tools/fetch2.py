# Portal search for unresolved entities (2 tries max each), saving RAW html under data_raw/mfds/search2/raw/
# and parsed results under data_raw/mfds/search2/<slug>.json. Sleeps 2 s between requests.
# Usage: python3 -I fetch2.py <max_requests>
import json, re, html, time, os, sys, urllib.request, urllib.parse, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = ROOT + '/data_raw/mfds/search2'; RAW = OUT + '/raw'
os.makedirs(RAW, exist_ok=True)
ents = json.load(open(ROOT + '/data_raw/mfds/ents.json', encoding='utf-8'))
m2 = json.load(open(ROOT + '/data_raw/mfds/match2.json', encoding='utf-8'))
BR = ['오리온','농심','해태제과','해태','롯데웰푸드','롯데제과','롯데','크라운제과','크라운','빙그레','삼양식품','삼양','오뚜기','청우식품','청우','노브랜드','피코크','CU','GS25','세븐일레븐','이마트','동서식품','동서','켈로그','매일유업','매일','남양유업','남양','서울우유','풀무원','CJ','비비고','대상','청정원','하림','동원','Orion','Nongshim','Haitai','Lotte','Crown','Lay\'s','Oreo','Pringles','Kellogg']
def core(name):
    n = re.sub(r'\([^)]*\)', ' ', name); n = re.sub(r"['\"‘’“”《》<>/]", ' ', n)
    for b in sorted(BR, key=len, reverse=True):
        n = re.sub(r'^\s*' + re.escape(b) + r'\s+', '', n, flags=re.I)
    return re.sub(r'\s+', ' ', n).strip()
def nz(s): return re.sub(r'[^0-9a-z가-힣]', '', s.lower())
def search_raw(kw):
    d = urllib.parse.urlencode({'searchKeyword1': kw, 'publicDataPk': '15100066', 'colCondition': 'FOOD_NM'}).encode()
    rq = urllib.request.Request('https://www.data.go.kr/tcs/dss/selectStdDataDetailView.do', data=d, headers={'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.data.go.kr/data/15100066/standard.do'})
    t = urllib.request.urlopen(rq, timeout=60).read().decode('utf-8', 'replace')
    h = hashlib.md5(kw.encode()).hexdigest()[:12]
    open(RAW + '/' + h + '.html', 'w', encoding='utf-8').write(t)
    rows = []
    for r in re.findall(r'<tr[^>]*>(.*?)</tr>', t, re.S):
        c = [html.unescape(re.sub(r'<[^>]+>', '', x)).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)]
        if len(c) > 45:
            rows.append({'code': c[0], 'name': c[1], 'cat': c[7], 'rep': c[9], 'base': c[16], 'kcal': c[17], 'protein': c[19], 'fat': c[20], 'carb': c[22], 'sugar': c[23], 'sodium': c[29], 'satfat': c[39], 'serving': c[43], 'weight': c[44], 'maker': c[46], 'asof': c[55] if len(c) > 55 else ''})
    return rows
def fn(slug): return re.sub(r'[^0-9A-Za-z가-힣_-]', '_', slug)[:80] + '.json'
# queue: unresolved, not yet searched, product-like, ordered by mention count
searched = set(os.listdir(ROOT + '/data_raw/mfds/search')) | set(os.listdir(OUT))
queue = []
for cat, es in ents.items():
    for e in es:
        v = m2.get(e['slug'])
        if v and v['hit']: continue
        if fn(e['slug']) in searched: continue
        c = core(e['name'])
        if e['n'] < 2 and not (v and v['brand']): continue
        if len(c) < 2: continue
        queue.append((e['n'], e['slug'], e['name'], cat, c))
seen = set(); q2 = []
for item in sorted(queue, key=lambda x: -x[0]):
    if item[1] in seen: continue
    seen.add(item[1]); q2.append(item)
limit = int(sys.argv[1]) if len(sys.argv) > 1 else 300
reqs = 0
for n, slug, name, cat, c in q2:
    if reqs >= limit: break
    tries = [c]
    tries.append(c.replace(' ', '') if ' ' in c else c + ' 오리지널')
    res = {'slug': slug, 'name': name, 'n': n, 'cat': cat, 'tries': []}
    key = nz(c)
    for kw in tries:
        if reqs >= limit: break
        try:
            rows = search_raw(kw); reqs += 1
        except Exception as ex:
            res['tries'].append({'kw': kw, 'error': str(ex)[:100]}); reqs += 1; time.sleep(5); continue
        res['tries'].append({'kw': kw, 'rows': rows})
        time.sleep(2)
        if any(nz(r['name']).startswith(key) for r in rows):
            break
    json.dump(res, open(OUT + '/' + fn(slug), 'w', encoding='utf-8'), ensure_ascii=False)
print('requests', reqs, 'queue', len(q2), flush=True)
