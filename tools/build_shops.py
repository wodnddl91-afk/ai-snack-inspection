"""GenRank 응답의 인용 주소(citations) 가운데 판매 페이지를 제품에 붙인다.

cache/*__results.json -> site/src/data/shops.json  {제품 slug: {u: 주소, d: 사이트, t: 페이지 제목, w: 측정 주}}
- 인용 종류가 shopping 인 것만 쓴다. 가격은 싣지 않는다(바뀌는 값이라 틀릴 수 있다).
- 페이지 제목에 제품 이름이 그대로 들어 있을 때만 붙인다. 여러 제품 묶음(세트·모음)은 다른 제품일 수 있어 뺀다.
- 검색 결과·기획전 주소처럼 한 제품을 가리키지 않는 주소는 뺀다(PAGES 에 적은 꼴만 받는다).
"""
import glob, json, os, re
from urllib.parse import urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLOCK = '\ucfe0\ud321'
# 한 제품을 가리키는 판매 페이지 주소 꼴만 받는다(검색 결과·기획전 주소는 뺀다)
PAGES = [('product.shopping.naver.com', '/inflow/outlink/'), ('ssg.com', '/item/itemView.ssg'), ('price.enuri.com', '/catalog/'), ('kurly.com', '/goods/')]
BUNDLE = re.compile(r'세트|모음|\d+\s*종|박스|탕비실|골라')


def norm(s):
    return re.sub(r'[\s·\-\[\]\(\)]+', '', s or '').lower()


def main():
    site = json.load(open(os.path.join(ROOT, 'site/src/data/site.json'), encoding='utf-8'))
    names = {slug: norm(p['name']) for slug, p in site['products'].items() if len(norm(p['name'])) >= 3}
    out = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'cache', '*__results.json'))):
        for r in json.load(open(f, encoding='utf-8')).get('results', []):
            for rs in r.get('responses', []):
                ents = {e.get('slug') for e in rs.get('entities') or []}
                for c in rs.get('citations') or []:
                    title, url = c.get('title') or '', c.get('url') or ''
                    if c.get('type') != 'shopping' or BLOCK in title or 'coupang' in url or BUNDLE.search(title):
                        continue
                    u = urlsplit(url)
                    if u.scheme != 'https' or not any(u.netloc.endswith(h) and u.path.startswith(pp) for h, pp in PAGES):
                        continue
                    t = norm(title)
                    inside = [n for n in (names.get(e) for e in ents) if n and n in t]
                    if len([n for n in inside if not any(n != m and n in m for m in inside)]) > 1:
                        continue  # 제목에 서로 다른 제품이 둘 이상이면 묶음 상품
                    for slug in ents:
                        n = names.get(slug)
                        if not n or n not in t:
                            continue
                        cand = {'u': url, 'd': re.sub(r'^(www|m)\.', '', u.netloc), 't': title[:60], 'w': rs.get('week_start')}
                        old = out.get(slug)
                        if old is None or (cand['w'] or '', -len(cand['t'])) > (old['w'] or '', -len(old['t'])):
                            out[slug] = cand
    dst = os.path.join(ROOT, 'site/src/data/shops.json')
    json.dump(dict(sorted(out.items())), open(dst, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print('shops', len(out))


if __name__ == '__main__':
    main()
