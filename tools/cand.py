# Candidate generator. For each entity (from /tmp-free path: data_raw/mfds/ents.json),
# find index rows whose normalized name equals the entity core name (brand prefix/parens stripped).
# Usage: python3 -I cand.py <ents.json> <cat> [start] [count]
import json, re, sys, os
ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ix = json.load(open(ROOT + '/data_raw/mfds/index.json', encoding='utf-8'))
BRANDS = ['오리온','농심','해태제과','해태','롯데웰푸드','롯데제과','롯데','크라운제과','크라운','빙그레','삼양식품','삼양','오뚜기','청우식품','청우','노브랜드','피코크','CU','GS25','세븐일레븐','이마트','홈플러스','동서식품','동서','포스트','켈로그','매일유업','매일','남양유업','남양','서울우유','풀무원','CJ','비비고','대상','청정원','하림','동원','Orion','Nongshim','Haitai','Lotte','Crown']
def core(name):
    n = re.sub(r'\([^)]*\)', ' ', name); n = re.sub(r"['\"‘’“”《》<>/]", ' ', n)
    for b in sorted(BRANDS, key=len, reverse=True):
        n = re.sub(r'^\s*' + re.escape(b) + r'\s+', '', n, flags=re.I)
    return re.sub(r'\s+', ' ', n).strip()
def nz(s):
    return re.sub(r'[^0-9a-z가-힣]', '', re.sub(r'\([^)]*\)', '', s.lower()))
IDX = {}
for r in ix:
    IDX.setdefault(nz(r['name']), []).append(r)
def exact(name):
    c = nz(core(name))
    return c, IDX.get(c, [])
if __name__ == '__main__':
    ents = json.load(open(sys.argv[1], encoding='utf-8'))[sys.argv[2]]
    s = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    k = int(sys.argv[4]) if len(sys.argv) > 4 else 10**9
    for e in ents[s:s + k]:
        c, rows = exact(e['name'])
        makers = {}
        for r in rows:
            makers.setdefault(r['maker'][:12], 0); makers[r['maker'][:12]] += 1
        top = sorted(makers.items(), key=lambda x: -x[1])[:3]
        print(f"{e['name']} [{e['n']}] core={core(e['name'])} exact={len(rows)} " + ('; '.join(f'{m}x{n}' for m, n in top)))
