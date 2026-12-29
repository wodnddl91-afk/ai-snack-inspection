# Strict matcher v2. Reads ents.json + index.json. Writes data_raw/mfds/match2.json
# Rules: exact normalized product name (brand prefix stripped, flavour kept) + maker must be a brand owner
# (whitelist), and if the entity names a brand prefix the maker must match that brand.
# Family names without flavour (no suffix) also accept base-flavour rows (오리지널/오리지날/original).
import json, re, os, sys
ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ix = json.load(open(ROOT + '/data_raw/mfds/index.json', encoding='utf-8'))
ents = json.load(open(ROOT + '/data_raw/mfds/ents.json', encoding='utf-8'))
# brand prefix in entity name -> maker substrings
BRAND_MAKER = {
 '오리온': ['오리온'], 'Orion': ['오리온', 'ORION'], '농심': ['농심'], 'Nongshim': ['농심'],
 '해태': ['해태'], '해태제과': ['해태'], 'Haitai': ['해태'], '롯데': ['롯데'], 'Lotte': ['롯데'],
 '크라운': ['크라운'], '빙그레': ['빙그레'], '삼양': ['삼양'], '오뚜기': ['오뚜기'], '청우': ['청우'],
 '동서': ['동서'], '매일': ['매일'], '남양': ['남양'], '서울우유': ['서울우유'], '풀무원': ['풀무원'],
 'CJ': ['CJ', '씨제이'], '롯데칠성': ['롯데칠성'], '코카콜라': ['코카콜라'], '펩시': ['롯데칠성', 'PEPSI'],
 '웅진': ['웅진'], '광동': ['광동'], '켈로그': ['켈로그', 'KELLOGG'], 'Kellogg': ['KELLOG'], '크라운제과': ['크라운'],
 '비비고': ['CJ', '씨제이'], '하겐다즈': ['GENERAL MILLS', '하겐다즈'], 'Haagen': ['GENERAL MILLS', '하겐다즈'],
 'Lay': ['오리온', 'FRITO', '펩시'], 'Oreo': ['동서', 'MONDELEZ', '모델리즈'], 'Pringles': ['KELLOG', '켈로그'],
 'Godiva': ['GODIVA', '고디바'], 'Lindt': ['LINDT', '린트'], 'Ferrero': ['FERRERO', '페레로'],
}
WHITE = ['농심','오리온','해태','롯데','크라운','빙그레','삼양','오뚜기','청우','동서','켈로그','KELLOG','매일','남양','서울우유','풀무원','CJ','씨제이','롯데칠성','코카콜라','웅진','광동','GENERAL MILLS','하겐다즈','펩시','PEPSI','MONDELEZ','모델리즈','LOTUS','로투스','FERRERO','페레로','LINDT','린트','GODIVA','고디바','ORION','FRITO','빙그레','해태가루비','롯데웰푸드','제주','매일유업','서울우유','동원','대상','비비고','하림','푸드웨이','삼육','일화','웅진식품','해태음료','쿠도']
SUFFIX = ['오리지널', '오리지날', 'original', 'Original', '기본']
PRODUCT_NOT = ['오리온','농심','노브랜드','GS25','Costco','코스트코','세븐일레븐','CU','닥터유','올가홀푸드','선명농수산','산과들에','바나나','사과','아몬드','호두','캐슈넛','블루베리','오이','당근','파프리카','방울토마토','삶은 달걀','그릭요거트','베리류','구운 병아리콩','에다마메','무염 견과류','하루 견과','후무스','감자칩','콘칩','육포','통밀 크래커','참크래커','아이스크림','초콜릿','탄산음료','콜라']
def nz(s):
    return re.sub(r'[^0-9a-z가-힣]', '', s.lower().replace('(', '').replace(')', ''))
def nz_noparen(s):
    return re.sub(r'[^0-9a-z가-힣]', '', re.sub(r'\([^)]*\)', '', s.lower()))
def core(name):
    n = re.sub(r"['\"‘’“”《》<>]", ' ', name)
    n = re.sub(r'\s*/.*$', '', n)  # drop "A / B" tails
    for b in sorted(BRAND_MAKER, key=len, reverse=True):
        n2 = re.sub(r'^\s*' + re.escape(b) + r'\s+', '', n, flags=re.I)
        if n2 != n:
            return n2.strip(), BRAND_MAKER[b]
    return n.strip(), None
def clean_asof(a):
    return a or ''
def has_fields(r):
    return all(r.get(k) not in (None, '', '해당없음') for k in ['kcal', 'protein', 'sugar', 'satfat']) and (r.get('serving') or r.get('weight')) not in (None, '', '해당없음')
def maker_ok(maker, brand_list):
    m = maker.upper()
    if brand_list is not None:
        return any(b.upper() in m for b in brand_list)
    return any(w.upper() in m for w in WHITE)
IDX_KEYS = {}
for r in ix:
    IDX_KEYS.setdefault(nz(r['name']), []).append(r)
    IDX_KEYS.setdefault(nz_noparen(r['name']), []).append(r) if nz_noparen(r['name']) != nz(r['name']) else None
def find(name):
    c, bl = core(name)
    key = nz(c); key2 = nz_noparen(c) if '(' not in c else key
    rows = []
    seen = set()
    for k in {key, key2}:
        for r in IDX_KEYS.get(k, []):
            if id(r) not in seen:
                seen.add(id(r)); rows.append(r)
    fam = []
    if not rows and key2 and '(' not in c:
        for s in SUFFIX:
            for r in IDX_KEYS.get(nz_noparen(c + ' ' + s), []) + IDX_KEYS.get(nz(c + s), []):
                if id(r) not in seen:
                    seen.add(id(r)); fam.append(r)
    rows = [r for r in rows if maker_ok(r['maker'], bl)]
    fam = [r for r in fam if maker_ok(r['maker'], bl)]
    return rows, fam, bl
def pick(rows):
    rows = [r for r in rows if has_fields(r)]
    if not rows:
        return None
    rows.sort(key=lambda r: (r.get('asof') or ''), reverse=True)
    return rows[0]
if __name__ == '__main__':
    out = {}
    cat_filter = sys.argv[1] if len(sys.argv) > 1 else None
    for cat, es in ents.items():
        if cat_filter and cat != cat_filter: continue
        for e in es:
            rows, fam, bl = find(e['name'])
            best = pick(rows) if rows else None
            famb = pick(fam) if (not rows and fam) else None
            hit = best or famb
            out[e['slug']] = {'cat': cat, 'name': e['name'], 'n': e['n'], 'brand': bl,
                              'exact_n': len(rows), 'fam_n': len(fam),
                              'hit': hit, 'hit_from': ('exact' if best else ('family' if famb else None)),
                              'cands': [ (r['name'], r['maker'], r['asof'], r.get('src')) for r in (rows or fam)[:6] ]}
    json.dump(out, open(ROOT + '/data_raw/mfds/match2.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    tot = len(out); hits = sum(1 for v in out.values() if v['hit'])
    print('entities', tot, 'with strict hit', hits)
    for c in ['snack','chocolate','frozen','softdrink']:
        vs = [v for v in out.values() if v['cat']==c]
        print(c, len(vs), 'hit', sum(1 for v in vs if v['hit']), 'exact-but-no-fields', sum(1 for v in vs if v['exact_n'] and not v['hit']))
