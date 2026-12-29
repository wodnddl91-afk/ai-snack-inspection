# GenRank.com API 응답이 화면 자료(site.json)가 되는 과정을 가짜 응답으로 확인한다: python3 tools/test_build_fixture.py
# 원본 응답은 약관상 저장소에 올릴 수 없어, 응답과 같은 모양의 가짜 자료(가짜 제품 이름)를 여기서 만들어 쓴다.
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))

# /questions/results 응답과 같은 모양 (값은 모두 가짜)
RESULTS = {'results': [{
    'week_start': '2099-01-04',
    'question': {'slug': 'fixture-question', 'text': '가짜 질문: 간식 추천해 줘', 'status': 'active'},
    'responses': [
        {'model_id': 'openai/gpt-x', 'status': 'ok', 'entities': [
            {'id': 1, 'slug': 'fake-butter-cookie', 'name': '가짜버터쿠키', 'rank': 1, 'role': 'answer'},
            {'id': 2, 'slug': 'fake-rice-snack', 'name': '가짜쌀과자', 'rank': 2, 'role': 'answer'},
            {'id': 3, 'slug': 'fake-mention-only', 'name': '언급만된것', 'rank': 3, 'role': 'mention'}]},
        {'model_id': 'google/gemini-x', 'status': 'ok', 'entities': [
            {'id': 1, 'slug': 'fake-butter-cookie', 'name': '가짜버터쿠키', 'rank': 1, 'role': 'answer'}]},
    ],
}]}
# /categories/<분류>/rankings 응답과 같은 모양
RANK = {'week_start': '2099-01-04', 'rankings': [{'slug': 'fake-butter-cookie', 'rank': 1}]}
# 식약처 영양성분 대응(data/matches.json과 같은 모양)
MATCHES = {
    'fake-butter-cookie': {'name': '가짜버터쿠키', 'status': 'matched', 'why': '시험용', 'mfds': {
        'name': '가짜버터쿠키', 'maker': '(주)가짜제과', 'base': '100g', 'serving': '30g', 'weight': '90g', 'asof': '2099-01-01',
        'kcal': '520', 'protein': '5', 'sugar': '30', 'satfat': '18', 'sodium': '300'}},
    'fake-rice-snack': {'name': '가짜쌀과자', 'status': 'matched', 'why': '시험용', 'mfds': {
        'name': '가짜쌀과자', 'maker': '(주)가짜제과', 'base': '100g', 'serving': '30g', 'weight': '60g', 'asof': '2099-01-01',
        'kcal': '400', 'protein': '8', 'sugar': '5', 'satfat': '2', 'sodium': '200'}},
}


def check(name, got, want):
    assert got == want, f'{name}: {got!r} != {want!r}'
    print('ok', name)


with tempfile.TemporaryDirectory() as root:
    os.makedirs(os.path.join(root, 'cache'))
    os.makedirs(os.path.join(root, 'data'))
    dump = lambda rel, obj: json.dump(obj, open(os.path.join(root, rel), 'w', encoding='utf-8'), ensure_ascii=False)
    dump('cache/products-food-snacks__results.json', RESULTS)
    dump('cache/products-food-snacks__rank.json', RANK)
    dump('data/matches.json', MATCHES)
    out = os.path.join(root, 'out', 'site.json')
    env = dict(os.environ, GENRANK_ROOT=root, PYTHONIOENCODING='utf-8')
    subprocess.run([sys.executable, os.path.join(HERE, 'build_data.py'), out], check=True, env=env, stdout=subprocess.DEVNULL)
    site = json.load(open(out, encoding='utf-8'))

q = site['questions'][0]
check('질문 주소와 문장은 응답의 question에서', (q['slug'], q['text']), ('fixture-question', '가짜 질문: 간식 추천해 줘'))
check('측정 주는 응답의 week_start에서', q['week'], '2099-01-04')
check('AI별 추천 제품은 responses[].entities에서(role이 answer인 것만)', [a['items'] for a in q['answers']], [['fake-butter-cookie', 'fake-rice-snack'], ['fake-butter-cookie']])
check('언급만 된 것은 제품으로 세지 않음', 'fake-mention-only' in site['products'], False)
p = site['products']['fake-butter-cookie']
check('몇 곳이 추천했는지는 model_id 수에서', p['named'], 2)
check('포화지방 18g/100g → 30g에 5.4g, 단백질 1.5g → 반려', (p['verdict']['status'], p['verdict']['hits']), ('fail', ['포화지방 4g 초과 + 단백질 2g 미만']))
check('쌀과자는 통과', site['products']['fake-rice-snack']['verdict']['status'], 'pass')
check('분류의 측정 주는 rankings 응답에서', site['cats'][0]['week'], '2099-01-04')
print('모두 통과: 응답의 칸이 site.json의 질문·제품·측정 주·판정이 됩니다.')
