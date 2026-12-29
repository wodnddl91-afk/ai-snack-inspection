# GenRank.com API에서 분류별 순위·질문·질문별 AI 답변을 받아 cache/ 에 보관한다. (주 1회 갱신용)
# 키는 환경변수 GENRANK_API_KEY 또는 .env.local 에서 읽고, 어디에도 출력하지 않는다.
# 사용: python3 genrank_fetch.py            → 아래 CATS 전부
#       python3 genrank_fetch.py <분류키…>  → 지정한 분류만
import json, os, sys, time, urllib.request, urllib.error

ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CACHE = os.path.join(ROOT, 'cache')
os.makedirs(CACHE, exist_ok=True)
API = 'https://www.genrank.com/api/v2/'
CATS = ['products-food-snacks', 'products-food-chocolate', 'products-food-frozen', 'products-food-softdrinks']
EXTRA_QUESTIONS = ['food-snacks-best-child-snack']  # 분류 목록에서 빠진(측정 종료) 질문도 마지막 측정분을 쓴다
BATCH = 8  # 질문 묶음 조회는 질문 1개당 1회로 계산된다. 분당 한도 안에서 나눠 받는다.


def key():
    k = os.environ.get('GENRANK_API_KEY')
    if not k:
        for line in open(os.path.join(ROOT, '.env.local')):
            if line.startswith('GENRANK_API_KEY='):
                k = line.split('=', 1)[1].strip()
    if not k:
        sys.exit('GENRANK_API_KEY 가 없습니다.')
    return k


def get(path, tries=6):
    for i in range(tries):
        rq = urllib.request.Request(API + path, headers={'Authorization': 'Bearer ' + key()})
        try:
            with urllib.request.urlopen(rq, timeout=90) as r:
                return json.load(r), r.headers.get('x-quota-remaining')
        except urllib.error.HTTPError as e:
            if e.code == 429 and i < tries - 1:
                wait = int(e.headers.get('retry-after') or 0) or 65
                if wait > 600:
                    sys.exit('하루 한도를 다 썼습니다. 내일 다시 실행하세요.')
                print('  분당 한도, %d초 쉼' % wait, flush=True)
                time.sleep(wait)
                continue
            if e.code >= 500 and i < tries - 1:
                time.sleep(20)
                continue
            raise
    raise RuntimeError('응답 없음: ' + path)


def save(name, obj):
    tmp = os.path.join(CACHE, name + '.tmp')
    json.dump(obj, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False)
    os.replace(tmp, os.path.join(CACHE, name))


def results(slugs):
    out, missing = [], []
    left = None  # 질문이 하나도 없을 때도 돌려줄 값이 있게
    for i in range(0, len(slugs), BATCH):
        res, left = get('questions/results?language=ko&slugs=' + ','.join(slugs[i:i + BATCH]))
        out += res.get('results', [])
        missing += res.get('missing', [])
        if i + BATCH < len(slugs):
            time.sleep(62)
    return out, missing, left


def main():
    for cat in sys.argv[1:] or CATS:
        rank, _ = get(f'categories/{cat}/rankings?language=ko')
        qs, _ = get(f'categories/{cat}/questions?language=ko')
        slugs = [q['slug'] for q in qs['questions']]
        res, missing, left = results(slugs)
        if not res:
            print(cat, '답변이 비어 있어 기존 파일을 그대로 둡니다.', flush=True)
            continue
        save(f'{cat}__rank.json', rank)
        save(f'{cat}__q.json', qs)
        save(f'{cat}__results.json', {'results': res, 'missing': missing})
        print(cat, 'week', rank.get('week_start'), 'questions', len(slugs), 'results', len(res), 'missing', len(missing), 'quota left', left, flush=True)
        time.sleep(62)
    if not sys.argv[1:]:
        res, missing, left = results(EXTRA_QUESTIONS)
        if res:
            save('extra__results.json', {'results': res, 'missing': missing})
        print('extra', len(res), 'quota left', left, flush=True)


if __name__ == '__main__':
    main()
