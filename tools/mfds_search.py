# GenRank 과자 질문 답변에 나온 제품을 식약처 가공식품 영양성분(공공데이터포털 표준데이터 15100066)에서 찾는다.
# 결과는 data_raw/mfds/search/<slug>.json 에 그대로 보관. 요청 사이 2초.
import json, re, html, sys, time, os, glob, urllib.request, urllib.parse
ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = ROOT + '/data_raw/mfds/search'; os.makedirs(OUT, exist_ok=True)
BRANDS = ['오리온','농심','해태제과','해태','롯데웰푸드','롯데제과','롯데','크라운제과','크라운','빙그레','삼양식품','삼양','오뚜기','청우식품','청우','노브랜드','피코크','CU','GS25','세븐일레븐','이마트','홈플러스','동서식품','동서','포스트','켈로그','매일유업','매일','남양유업','남양','서울우유','풀무원','CJ','비비고','대상','청정원','하림','동원','Orion','Nongshim','Haitai','Lotte','Crown']
def kws(name):
    n = re.sub(r'\([^)]*\)', ' ', name); n = re.sub(r"['\"‘’“”《》<>]", '', n)
    for b in sorted(BRANDS, key=len, reverse=True):
        n = re.sub(r'^\s*' + re.escape(b) + r'\s+', '', n)
    n = re.sub(r'\s+', ' ', n).strip()
    ko = ' '.join(re.findall(r'[가-힣0-9]+', n))
    out = []
    for k in (n, n.replace(' ', ''), ko.replace(' ', ''), max(ko.split(), key=len) if ko.split() else ''):
        if k and len(k) >= 2 and k not in out: out.append(k)
    return out[:3]
def search(kw):
    d = urllib.parse.urlencode({'searchKeyword1': kw, 'publicDataPk': '15100066', 'colCondition': 'FOOD_NM'}).encode()
    rq = urllib.request.Request('https://www.data.go.kr/tcs/dss/selectStdDataDetailView.do', data=d, headers={'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.data.go.kr/data/15100066/standard.do'})
    t = urllib.request.urlopen(rq, timeout=60).read().decode('utf-8', 'replace')
    rows = []
    for r in re.findall(r'<tr[^>]*>(.*?)</tr>', t, re.S):
        c = [html.unescape(re.sub(r'<[^>]+>', '', x)).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)]
        if len(c) > 45:
            rows.append({'code': c[0], 'name': c[1], 'cat': c[7], 'rep': c[9], 'base': c[16], 'kcal': c[17], 'protein': c[19], 'fat': c[20], 'carb': c[22], 'sugar': c[23], 'sodium': c[29], 'satfat': c[39], 'serving': c[43], 'weight': c[44], 'maker': c[46], 'asof': c[55] if len(c) > 55 else ''})
    return rows
def entities():
    ents = {}
    files = glob.glob(ROOT + '/cache/*results*.json') + [ROOT + '/cache/child_snack.json']
    for f in files:
        d = json.load(open(f)); rs = d['results'] if 'results' in d else [d]
        for r in rs:
            q = r['question']['slug']
            for resp in r.get('responses', []):
                for e in resp.get('entities', []):
                    if e.get('role', 'answer') != 'answer': continue
                    x = ents.setdefault(e['slug'], {'slug': e['slug'], 'name': e['name'], 'n': 0, 'qs': set()})
                    x['n'] += 1; x['qs'].add(q)
    return sorted(ents.values(), key=lambda x: -x['n'])
if __name__ == '__main__':
    es = entities(); print('entities', len(es), flush=True)
    lim = int(sys.argv[1]) if len(sys.argv) > 1 else 10**9; done = 0
    for e in es[:lim]:
        fn = OUT + '/' + re.sub(r'[^0-9A-Za-z가-힣_-]', '_', e['slug'])[:80] + '.json'
        if os.path.exists(fn): continue
        res = {'slug': e['slug'], 'name': e['name'], 'n': e['n'], 'tries': []}
        for k in kws(e['name']):
            try: rows = search(k)
            except Exception as ex: rows = None; res['tries'].append({'kw': k, 'error': str(ex)[:80]}); time.sleep(5); continue
            res['tries'].append({'kw': k, 'rows': rows}); time.sleep(2)
            if rows: break
        json.dump(res, open(fn, 'w'), ensure_ascii=False); done += 1
        if done % 25 == 0: print('done', done, flush=True)
    print('finished', done, flush=True)
