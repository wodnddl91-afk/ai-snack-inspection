# Enumerate answer-role entities per category with mention counts.
# Usage: python3 -I ent_list.py  -> writes JSON to stdout
import json, glob, os, sys
ROOT = os.environ.get('GENRANK_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CAT_FILES = {
    'snack': ['snacks_results.json', 'child_snack.json'],
    'chocolate': ['products-food-chocolate__results.json'],
    'frozen': ['products-food-frozen__results.json'],
    'softdrink': ['products-food-softdrinks__results.json'],
}
out = {}
for cat, fns in CAT_FILES.items():
    ents = {}
    for fn in fns:
        p = os.path.join(ROOT, 'cache', fn)
        if not os.path.exists(p):
            continue
        d = json.load(open(p, encoding='utf-8'))
        rs = d['results'] if isinstance(d, dict) and 'results' in d else [d]
        for r in rs:
            q = r.get('question', {}).get('slug', '')
            for resp in r.get('responses', []):
                for e in resp.get('entities', []):
                    if e.get('role', 'answer') != 'answer':
                        continue
                    x = ents.setdefault(e['slug'], {'slug': e['slug'], 'name': e['name'], 'n': 0, 'qs': []})
                    x['n'] += 1
                    if q not in x['qs']:
                        x['qs'].append(q)
    out[cat] = sorted(ents.values(), key=lambda x: -x['n'])
json.dump(out, sys.stdout, ensure_ascii=False, indent=0)
