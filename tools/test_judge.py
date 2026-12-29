# 판정 규칙 경계값 확인: python3 tools/test_judge.py
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_data import judge


def row(**kw):
    base = {'base': '100g', 'serving': '30g', 'weight': '90g', 'kcal': '500', 'protein': '7', 'sugar': '7', 'satfat': '7', 'sodium': '700'}
    base.update({k: str(v) for k, v in kw.items()})
    return base


def check(name, got, want):
    assert got == want, f'{name}: {got} != {want}'
    print('ok', name)


check('새우깡형(30g, 단백질 2g 이상)', judge(row())['status'], 'pass')
check('포화지방 4g 초과 + 단백질 2g 미만', judge(row(satfat=14, protein=5))['hits'], ['포화지방 4g 초과 + 단백질 2g 미만'])
check('포화지방 정확히 4g은 초과가 아님', judge(row(satfat='13.3333', protein=5))['status'], 'pass')
check('당류 17g 초과 + 단백질 부족(음료 250ml)', judge(row(base='100ml', serving='250ml', weight='250ml', kcal=45, protein=0, sugar=11, satfat=0))['status'], 'fail')
check('당류 34g 초과는 단백질과 무관', judge(row(base='100g', serving='100g', weight='100g', sugar=35, protein=10, kcal=300, satfat=1))['hits'], ['당류 34g 초과'])
check('30g 미만은 30g 환산', judge(row(serving='20g'))['serving'], 30.0)
check('총 내용량이 더 적으면 총 내용량', judge(row(serving='30g', weight='18g'))['serving'], 18.0)
check('1회 섭취참고량 없음', judge(row(serving=''))['status'], 'unknown')
check('빈 영양값', judge(row(sugar=''))['status'], 'unknown')
check('30g 환산 식품은 총 내용량 기준 제외', judge(row(serving='20g', weight='18g'))['serving'], 30.0)
print('모두 통과')
