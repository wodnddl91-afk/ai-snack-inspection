import sys
# cache/(GenRank 응답) + data/matches.json(식약처 영양성분 매칭) → site/src/data/site.json
# 판정 기준: 식약처 고시 「고열량·저영양 식품 영양성분 기준」 간식용 (1회 섭취참고량당)
# 대상은 어린이 기호식품 범위(과자·캔디·빙과·빵·초콜릿·아이스크림·음료 등)의 분류만. 시리얼은 범위 밖이라 뺐다.
import json, glob, os, re, sys

ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'site', 'src', 'data', 'site.json')

CATS = {
    'products-food-snacks': {'name': '과자', 'extra': ['extra__results.json']},
    'products-food-chocolate': {'name': '초콜릿·사탕'},
    'products-food-frozen': {'name': '아이스크림'},
    'products-food-softdrinks': {'name': '탄산음료·주스'},
}
MODEL_NAMES = {
    'anthropic/claude': 'Claude', 'google/gemini': 'Gemini', 'openai/gpt': 'ChatGPT',
    'serpapi/bing-copilot': 'Copilot', 'serpapi/google-ai-mode': '구글 AI 모드', 'serpapi/google-ai-overview': '구글 AI 개요',
    'serpapi/naver-ai-mode': '네이버 AI탭', 'serpapi/naver-ai-overview': '네이버 AI 브리핑',
}


def model_name(mid):
    for k, v in MODEL_NAMES.items():
        if mid.startswith(k):
            return v
    return mid.split('/')[-1]


def num(s):
    try:
        return float(str(s).replace(',', ''))
    except (TypeError, ValueError):
        return None


def grams(s):
    m = re.search(r'([0-9.]+)\s*(g|ml|mL|㎖|ｇ)', str(s or ''))
    return float(m.group(1)) if m else None


def judge(row):
    """식약처 행 1개 → 1회 섭취참고량 기준 영양값과 판정."""
    base = grams(row.get('base')) or 100.0
    unit = 'ml' if re.search(r'ml|mL|㎖', str(row.get('base', ''))) else 'g'
    serving = grams(row.get('serving'))
    weight = grams(row.get('weight'))
    basis = '1회 섭취참고량'
    if serving is None:
        return {'status': 'unknown', 'reason': '식약처 자료에 1회 섭취참고량이 없어 판정하지 않았습니다.'}
    if serving < 30:
        # 30 환산을 적용한 식품에는 총 내용량 기준을 적용하지 않는다(고시 단서).
        serving, basis = 30.0, '30' + unit + ' 환산(1회 섭취참고량이 30' + unit + ' 미만)'
    elif weight is not None and weight < serving:
        serving, basis = weight, '총 내용량(1회 섭취참고량보다 적음)'
    raw = {}
    for k in ('kcal', 'protein', 'sugar', 'satfat', 'sodium'):
        v = num(row.get(k))
        raw[k] = None if v is None else round(v * serving / base, 3)
    shown = {k: (None if v is None else round(v, 1)) for k, v in raw.items()}
    per = shown  # 식약처 값은 포장 표시값을 100g당으로 되돌린 것이라 환산 오차가 생긴다. 소수 첫째 자리로 맞춘 뒤 비교한다.
    if any(per[k] is None for k in ('kcal', 'protein', 'sugar', 'satfat')):
        return {'status': 'unknown', 'reason': '식약처 자료에 열량·단백질·당류·포화지방 중 빈 값이 있어 판정하지 않았습니다.', 'serving': serving, 'unit': unit, 'per': shown}
    hits = []
    low_protein = per['protein'] < 2
    if per['kcal'] > 250 and low_protein:
        hits.append('열량 250kcal 초과 + 단백질 2g 미만')
    if per['satfat'] > 4 and low_protein:
        hits.append('포화지방 4g 초과 + 단백질 2g 미만')
    if per['sugar'] > 17 and low_protein:
        hits.append('당류 17g 초과 + 단백질 2g 미만')
    if per['kcal'] > 500:
        hits.append('열량 500kcal 초과')
    if per['satfat'] > 8:
        hits.append('포화지방 8g 초과')
    if per['sugar'] > 34:
        hits.append('당류 34g 초과')
    return {'status': 'fail' if hits else 'pass', 'hits': hits, 'serving': serving, 'unit': unit, 'basis': basis, 'per': shown}


def load_results(cat, meta):
    files = [cat + '__results.json'] + meta.get('extra', [])
    out = []
    for f in files:
        p = os.path.join(ROOT, 'cache', f)
        if not os.path.exists(p):
            continue
        d = json.load(open(p, encoding='utf-8'))
        out += d['results'] if 'results' in d else [d]
    return out


def main():
    mp = os.environ.get('MATCHES') or os.path.join(ROOT, 'data', 'matches.json')
    matches = json.load(open(mp, encoding='utf-8')) if os.path.exists(mp) else {}
    op = os.path.join(ROOT, 'data', 'overrides.json')
    if os.path.exists(op):
        for name, o in json.load(open(op, encoding='utf-8')).items():
            for slug, m in matches.items():
                if m.get('name') == name or slug == name:
                    m.update(o)
    products, questions, cats = {}, [], []
    for cat, meta in CATS.items():
        results = load_results(cat, meta)
        if not results:
            continue
        rp = os.path.join(ROOT, 'cache', cat + '__rank.json')
        rank = json.load(open(rp, encoding='utf-8')) if os.path.exists(rp) else {}
        rank_by = {r['slug']: r['rank'] for r in rank.get('rankings', [])}
        cats.append({'key': cat, 'name': meta['name'], 'week': rank.get('week_start')})
        for r in results:
            q = r['question']
            answers = []
            for resp in r.get('responses', []):
                if resp.get('status') not in (None, 'ok'):
                    continue
                items = []
                for e in sorted(resp.get('entities', []), key=lambda e: e.get('rank') or 99):
                    if e.get('role', 'answer') != 'answer' or e['slug'] in items or '\ucfe0\ud321' in (e.get('name') or '') + e['slug']:
                        continue
                    items.append(e['slug'])
                    p = products.setdefault(e['slug'], {'slug': e['slug'], 'name': e['name'], 'cats': [], 'asked': [], 'rank': rank_by.get(e['slug'])})
                    if cat not in p['cats']:
                        p['cats'].append(cat)
                    p['asked'].append({'q': q['slug'], 'm': resp['model_id']})
                answers.append({'model': resp['model_id'], 'name': model_name(resp['model_id']), 'measured': (resp.get('measured_at') or '')[:10], 'items': items})
            # 최근 4주 기록(cells_4w): 제품마다 '4주 내내 / 이번 주 처음 / 가끔'과, 4주 안에 나왔다가 이번 주 빠진 제품
            c4 = r.get('cells_4w') or {}
            w4 = None
            if c4.get('cells'):
                id2slug = {e['id']: e['slug'] for e in r.get('entities', [])}
                now = {s_ for a in answers for s_ in a['items']}
                now_by = {a['model']: set(a['items']) for a in answers}
                agg = {}
                for c in c4['cells']:
                    sl = id2slug.get(c['entity_id'])
                    if not sl or not c.get('mentions') or '\ucfe0\ud321' in sl:
                        continue
                    a = agg.setdefault(sl, {'full': False, 'by': {}})
                    a['by'][c['model_id']] = c['mentions']
                    if c.get('trials') and c['mentions'] >= c['trials']:
                        a['full'] = True
                tag = {}
                for sl in now:
                    a = agg.get(sl)
                    if not a:
                        continue
                    # 이번 주 처음: 최근 4주에 이 제품을 꺼낸 AI가 모두 이번 주에, 딱 한 번씩만 꺼냈을 때
                    first = all(n_ == 1 and sl in now_by.get(m_, ()) for m_, n_ in a['by'].items())
                    tag[sl] = 'steady' if a['full'] else 'new' if first else 'some'
                w4 = {'from': c4.get('from_week'), 'to': c4.get('to_week'), 'tag': tag, 'gone': sorted(sl for sl in agg if sl not in now)}
            questions.append({'slug': q['slug'], 'text': q['text'], 'cat': cat, 'week': r.get('week_start'), 'active': q.get('status') == 'active', 'answers': answers, 'w4': w4})
    for slug, p in products.items():
        m = matches.get(slug) or {}
        p['match'] = m.get('status', 'not_found')
        if p['match'] == 'matched':
            row = m['mfds']
            p['mfds'] = {k: row.get(k) for k in ('code', 'name', 'maker', 'base', 'serving', 'weight', 'asof', 'kcal', 'protein', 'sugar', 'satfat', 'sodium')}
            p['why'] = m.get('why', '')
            p['verdict'] = judge(row)
        p['named'] = len(p['asked'])
        p['models'] = sorted({model_name(a['m']) for a in p['asked']})
    data = {'generated': __import__('datetime').date.today().isoformat(), 'cats': cats, 'questions': questions, 'products': products}
    # 응답이 비었거나 크게 줄었으면 지난 데이터를 덮어쓰지 않는다 (빈 사이트가 배포되는 것을 막음)
    judged = sum(1 for p in products.values() if p.get('verdict'))
    old_q = 0
    if os.path.exists(OUT):
        try:
            old_q = len(json.load(open(OUT, encoding='utf-8')).get('questions', []))
        except Exception:
            old_q = 0
    if not questions or not judged or len(questions) < old_q * 0.5:
        sys.exit(f'새 데이터가 비었거나 크게 줄었습니다(질문 {len(questions)}개, 지난번 {old_q}개, 판정 {judged}개). 지난 데이터를 그대로 둡니다.')
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + '.tmp'
    json.dump(data, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False)
    os.replace(tmp, OUT)
    # 주별 판정 기록: 질문마다 그 주에 반려된 제품을 남겨, 다음 측정에서 달라진 점을 보여 준다
    HIST = os.path.join(os.path.dirname(OUT), 'history.json')
    try:
        hist = json.load(open(HIST, encoding='utf-8'))
    except Exception:
        hist = {}
    for q in questions:
        seen = []
        for a in q['answers']:
            for s in a['items']:
                if s not in seen:
                    seen.append(s)
        st = [(s, (products.get(s, {}).get('verdict') or {}).get('status')) for s in seen]
        if not q.get('week') or not any(v in ('pass', 'fail') for _, v in st):
            continue
        hist.setdefault(q['slug'], {})[q['week']] = {'fail': sorted(s for s, v in st if v == 'fail'), 'pass': sum(1 for _, v in st if v == 'pass')}
    json.dump(hist, open(HIST, 'w', encoding='utf-8'), ensure_ascii=False, sort_keys=True)
    st = {}
    for p in products.values():
        k = p.get('verdict', {}).get('status', p['match'])
        st[k] = st.get(k, 0) + 1
    print('cats', len(cats), 'questions', len(questions), 'products', len(products), st)


if __name__ == '__main__':
    main()
