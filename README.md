# AI 간식 검수일지

AI에게 "아이 간식 추천해 줘"라고 물으면 나오는 과자·초콜릿·아이스크림·음료를 급식 식판에 올려,
식약처 「고열량·저영양 식품 영양성분 기준」(간식용)으로 계산해 **통과 / 반려** 도장을 찍는 사이트입니다.

- 누가, 언제: 마트 과자 코너 앞에서 AI 추천을 받아 본 보호자가, 그 추천을 그대로 사도 되는지 확인할 때
- 무엇이 나오나: 질문별로 AI가 추천한 제품 목록 → 식판에 담기 → 제품별 도장, 하루 기준치 대비 합계 → 반려 제품을 같은 질문에서 통과한 제품으로 바꿔 담기 → 장보기 메모 복사
- 이 서비스만 보여 주는 사실: "AI가 추천한 간식 가운데 몇 개가 정부의 고열량·저영양 기준에 걸리는가"

## 데이터

| 무엇 | 어디서 | 어떻게 |
| --- | --- | --- |
| AI가 추천한 제품, 질문, 측정 주 | 출처: [GenRank.com](https://www.genrank.com/ko-kr) API | 매주 1회 받아 `cache/`에 저장(저장소에는 올리지 않음) |
| 제품 영양성분 | 식품의약품안전처 식품영양성분 데이터베이스(공공데이터포털 「전국통합식품영양성분정보(가공식품)표준데이터」) | 제품명·제조사를 맞춰 `data/matches.json`에 보관 |
| 판정 기준 | 식약처 고시 「고열량·저영양 식품 영양성분 기준」 간식용 | `tools/build_data.py`의 `judge()` |

화면의 모든 AI 추천 옆에는 GenRank.com 원문 페이지 링크와 측정 주를 적습니다.

### 쓰는 GenRank API 경로

기본 주소 `https://www.genrank.com/api/v2`, 모든 호출에 `?language=ko`.

- `GET /categories/{key}/rankings` 분류별 순위와 측정 주
- `GET /categories/{key}/questions` 분류에 속한 질문 목록
- `GET /questions/results?slugs=a,b,…` 질문별 AI 답변과 답변에 나온 제품

분류: `products-food-snacks`, `products-food-chocolate`, `products-food-frozen`, `products-food-softdrinks` (어린이 기호식품 범위에 드는 분류만)

## 실행

필요한 것: Node 22 이상, Python 3.10 이상(추가 패키지 없음).

```bash
# 1) 키 넣기 (저장소에 올라가지 않습니다)
echo "GENRANK_API_KEY=발급받은_키" > .env.local

# 2) GenRank.com 데이터 받기 → 판정 데이터 만들기
python3 tools/genrank_fetch.py
python3 tools/build_data.py        # site/src/data/site.json 생성

# 3) 사이트 보기
cd site
npm install
npm run dev                        # http://localhost:4321
npm run build                      # 정적 파일은 site/dist
```

키 없이도 저장소에 들어 있는 `site/src/data/site.json`으로 3)만 실행하면 사이트가 뜹니다.

## 구조

```
tools/genrank_fetch.py   GenRank API 수집(분당 한도에 걸리면 기다렸다 이어 받음, 빈 응답이면 기존 파일 유지)
tools/mfds_search.py     식약처 영양성분 조회(제품명 검색)
tools/build_data.py      수집 결과 + 영양성분 → 판정 → site.json
tools/test_judge.py      판정 함수 시험(경계값)
tools/build_index.py     식약처 자료(CSV·조회 결과)를 한 색인으로 묶음
tools/ent_list.py        GenRank 답변에 나온 제품 이름과 언급 횟수 뽑기
tools/cand.py            제품 이름마다 식약처 색인에서 후보 행 찾기
tools/fetch2.py          색인에 없는 제품을 식약처 포털에서 조회(2초 간격, 제품당 2번까지)
tools/match2.py          엄격 대응: 제품명 일치 + 제조사가 그 상표 주인일 때만 연결
tools/finalize.py        대응 결과를 data/matches.json으로 정리
tools/overrides.json     사람이 확인해 보탠 대응(근거 문장 포함)
data/matches.json        GenRank 제품 ↔ 식약처 등록 제품 대응표(근거 포함)
site/                    Astro 정적 사이트
  src/pages/index.astro        식판 검수
  src/pages/q/[slug].astro     질문별 결과
  src/pages/p/[slug].astro     제품별 검수 내역
  src/pages/c/[key].astro      분류별 결과
  src/pages/api/…              같은 결과의 JSON
  src/pages/og/…               페이지별 공유 그림
.github/workflows/deploy.yml   매주 월요일 새 데이터로 다시 만들어 배포
```

## 결과를 JSON으로

- `/api/index.json` 질문 목록과 각 주소
- `/api/q/{질문 slug}.json` 질문 하나에서 추천된 제품과 판정
- `/api/verdict/{제품 slug}.json` 제품 하나의 판정과 근거 수치
- `/feed.xml` 질문별 주간 검수 결과(Atom 피드)

매주 판정을 만들 때 질문별 반려 제품을 `site/src/data/history.json`에 주 단위로 남깁니다. 질문 페이지는 직전 측정과 달라진 반려 제품을 보여 주고, 저장해 둔 식판은 다시 열면 저장 때 판정과 견줍니다.

## 안정성

- API 키는 수집 스크립트에서만 쓰며 브라우저로 나가지 않습니다(정적 사이트). 배포에서는 GitHub Secrets의 `GENRANK_API_KEY`를 씁니다.
- 수집이 실패하거나 빈 응답이면 지난주 데이터를 그대로 두고 사이트를 만듭니다. `tools/build_data.py`는 질문이 0개이거나 지난번의 절반 아래로 줄면 `site.json`을 덮어쓰지 않고 실패로 끝나며, 배포 워크플로는 그때 저장소에 있던 `site.json`으로 되돌린 뒤 배포합니다. 판정 데이터(`site.json`)는 저장소에 커밋해 두므로 원본 캐시가 없어도 지난 결과가 남습니다.
- 식약처 자료에서 같은 제품을 확실히 찾지 못하면 판정하지 않고 '미확인'으로 표시합니다.
- GenRank 답변에 들어 있는 최근 4주 기록(`cells_4w`)으로 제품마다 '4주 내내 추천됨 / 이번 주 처음 추천됨'을 가려, 꾸준히 추천되는 반려 제품과 새로 나온 반려 제품을 알려 줍니다(횟수 자체는 싣지 않음).
- 미확인 제품은 확인서에서 포장 뒷면 숫자(한 번 먹는 양의 열량·당류·포화지방·단백질)를 직접 넣어 같은 기준으로 찍을 수 있습니다. 넣은 숫자는 그 브라우저에만 저장되고, 확인서에 '직접 넣은 숫자로 계산'이라고 표시됩니다.
- 화면에는 불러오는 중, 불러오기 실패, 빈 목록 상태가 각각 있습니다.

직접 확인하는 방법:

| 상황 | 재현 | 화면 |
| --- | --- | --- |
| 없는 질문 주소 | `/?q=no-such-question` | 이번 주 질문으로 바꿔 보여 주고 그 사실을 식판 아래에 알림 |
| 없는 페이지 | `/nope/` | 404 안내와 첫 화면·질문별 링크 |
| 스크립트 꺼짐 | 브라우저에서 JavaScript 끄기 | 식판 대신 질문별 글 페이지로 안내, 질문·제품 페이지는 그대로 읽힘 |
| 저장소 막힘(사생활 보호 모드 등) | localStorage 차단 | 검수는 그대로 되고, 식판 저장을 누르면 버튼이 "저장 불가"로 바뀌며 아래에 "이 브라우저에서는 저장할 수 없습니다. 확인서 복사를 이용해 주세요." 안내 |
| 질문 자료 불러오기 실패 | 네트워크를 끊고 질문 칩 누르기 | "이 질문의 데이터를 불러오지 못했습니다" 안내, 화면은 이전 질문과 담아 둔 식판 그대로 |
| GenRank 빈 응답·급감 | `GENRANK_ROOT=빈폴더 python tools/build_data.py 사본경로/site.json` | "새 데이터가 비었거나 크게 줄었습니다(질문 0개, 지난번 44개, 판정 0개). 지난 데이터를 그대로 둡니다."가 찍히고 site.json은 바뀌지 않음(2026-12-29 사본으로 실행해 파일 해시가 같음을 확인) |

## 한계

이 판정은 공개 기준을 공개 영양성분 자료에 적용한 계산 결과이며 식약처의 공식 판정이 아닙니다.
제품 리뉴얼로 수치가 달라질 수 있으니 포장의 영양성분표를 함께 확인하세요.
