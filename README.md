# AI 간식 검수일지

AI에게 "아이 간식 추천해 줘"라고 물으면 나오는 과자·초콜릿·아이스크림·음료를 급식 식판에 올려,
식약처 「고열량·저영양 식품 영양성분 기준」(간식용)으로 계산해 **통과 / 반려** 도장을 찍는 사이트입니다.

- 누가, 언제: 마트 과자 코너 앞에서 AI 추천을 받아 본 보호자가, 그 추천을 그대로 사도 되는지 확인할 때
- 무엇이 나오나: 질문별로 AI가 추천한 제품 목록 → 식판에 담기 → 제품별 도장, 하루 기준치 대비 합계 → 반려 제품을 같은 질문에서 통과한 제품으로 바꿔 담기 → 장보기 메모 복사
- 이 서비스만 보여 주는 사실: "AI가 추천한 간식 가운데 몇 개가 정부의 고열량·저영양 기준에 걸리는가"

## 화면

| 주소 | 무엇 |
| --- | --- |
| `/` | 식판 검수. 질문을 고르고 매대에서 간식을 담으면 도장과 확인서가 나옵니다. 매대에는 성분을 확인한 제품과, AI 두 곳 이상이 꼽은 미확인 제품만 올리고 나머지는 질문 페이지로 잇습니다. |
| `/weekly/` | 이번 주 반려 목록과, 지난 4주 사이 AI 답에서 새로 나오거나 빠진 제품. 구독 피드(Atom, `/feed.xml`)와 달력(`/weekly.ics`)으로 받아 볼 수 있습니다. |
| `/q/`, `/q/<질문>/` | 질문별 판정을 글로 정리한 페이지(가나다순, 순위 아님) |
| `/p/<제품>/` | 제품 한 개의 판정, 식약처 등록명·제조사·자료 기준일, 맞춘 근거 |
| `/c/<분류>/` | 분류별 판정 목록(반려 먼저, 가나다순) |
| `/b/<제조사>/` | 제조사(브랜드 회사)별 판정 목록. 식약처 등록 제조사 이름에서 공장 이름을 떼어 묶습니다 |
| `/about/` | 판정 기준, 출처, 맞추는 원칙 |

- 식판 주소에는 담은 제품(`t=`)과 직접 넣은 숫자(`n=`)가 함께 들어가, 다른 기기에서 열어도 같은 식판이 나옵니다.
- 제품을 AI 몇 곳이 꼽았는지만 화면에 적습니다("AI 3곳 추천"). 어느 AI인지는 화면에 적지 않고, 공개 자료 파일 `/api/verdict/<제품>.json`의 `recommendedBy`에만 둡니다.
- 직접 넣은 숫자에는 나트륨이 없어, 그런 간식이 식판에 있으면 나트륨 합계는 내지 않습니다.
- 질문을 바꾸면 식판이 비워지고 "이전 식판 되돌리기"가 나옵니다. 보고 있는 분류의 탭을 다시 눌러도 식판은 그대로입니다.

### 휴대폰 화면

| 첫 화면 | 식판과 매대 | 확인서 | 이번 주 |
| --- | --- | --- | --- |
| ![첫 화면](docs/phone-1-home.png) | ![식판과 매대](docs/phone-2-tray.png) | ![확인서](docs/phone-3-receipt.png) | ![이번 주](docs/phone-4-weekly.png) |

390px 폭에서 찍은 실제 화면입니다. 휴대폰에서는 머리글이 두 줄, 매대가 옆으로 미는 두 줄이 되고, 확인서가 화면 밖에 있을 때는 아래 띠에 판정이 따라옵니다.

## 심사 기준별로 어디를 보면 되는지

배포 주소: https://wodnddl91-afk.github.io/ai-snack-inspection/

| 기준 | 이 작품에서 | 확인할 곳 |
| --- | --- | --- |
| 흔한 형식이 아니다 | 순위표·대시보드·챗봇이 아니라, AI가 추천한 간식을 급식 식판에 담아 통과/반려 도장을 찍는 검수 도구 | `/` 첫 화면, `site/src/pages/index.astro` |
| 다른 참가작과 다른 결과 | "AI가 추천한 간식이 정부 고열량·저영양 기준에 걸리는가"라는 한 가지 판정만 냅니다 | `/weekly/`, `tools/build_data.py`의 `judge()` |
| GenRank 데이터 + 다른 데이터 | GenRank 답변의 제품 × 식약처 식품영양성분DB × 식약처 고시 기준, 여기에 장보기 목록·달력(ics)·공유 주소·이미지 저장 | `data/matches.json`(대응 근거), `site/src/pages/weekly.ics.ts` |
| 핵심 결과가 API 응답에서 나온다 | `tools/genrank_fetch.py`가 API 응답을 `cache/`에 저장 → `tools/build_data.py`가 그 응답의 제품·질문·측정 주·`cells_4w`를 읽어 판정 → `site/src/data/site.json` → `site/src/lib/data.ts` → 모든 페이지. 제품 목록을 코드에 적어 둔 곳은 없습니다 | 왼쪽 네 파일 |
| 이 서비스가 아니면 모르는 사실 | 질문 44개의 마지막 측정을 모두 합치면 AI가 추천한 1,184종 가운데 성분을 확인한 125종 중 12종이 반려(가장 최근 주 측정분만 보면 9종). 제품마다 어느 수치가 기준을 넘었는지와 식약처 등록명·자료 기준일을 함께 보여 줍니다 | 첫 화면 문장, `/weekly/`, `/p/<제품>/` |
| 쓰는 사람과 순간 | 마트 과자 코너 앞에서 AI 추천을 받아 본 보호자가, 그대로 사도 되는지 확인할 때 | 첫 화면 제목 위 한 줄, 이 문서 첫머리 |
| 첫 화면 한 줄 | "AI가 추천한 간식, 식판에 올려 식약처 기준으로 검수" | `/` |
| 바로 쓰고 다시 온다 | 질문 칩과 매대가 첫 화면에 있어 누르면 바로 도장. 식판 저장(다시 오면 새 측정으로 재판정), 월요일 달력 알림, 구독 피드(Atom), "이번 주 반려" | `/`, `/weekly/`, `/feed.xml`, `/weekly.ics` |
| 실제 데이터로 의미 있는 결과 | 실제 GenRank 답변에 나온 제품 이름과 실제 영양성분 수치로 통과/반려와 그 이유 | 확인서, `/api/verdict/<제품>.json` |
| 고른 것에 따라 달라진다 | 질문(44개)·담은 간식·나이 기준(3~5세/어른)·직접 넣은 포장 숫자에 따라 합계 막대의 기준이 바뀝니다(제품별 통과·반려 도장은 그대로) | `/?q=food-snacks-best-office-snack` |
| 결과 뒤 할 일을 화면에서 잇는다 | 반려 제품을 같은 질문의 통과 제품으로 바꿔 담기 → 장보기 목록에 체크 → 확인서 복사·이미지 저장·주소 복사·달력 알림 | 확인서 아래 |
| 흔한 AI 디자인이 아니다 | 타일 바닥 위 흰 종이, 색은 반려(빨강)·통과(파랑) 도장 잉크와 노란 실행 버튼 하나. 그라데이션·이모지·색 띠 카드·카드 격자·유리 상자 없음 | 위 휴대폰 화면, `site/src/styles/global.css` |
| 구체적인 문구 | "포화지방 4g 초과 + 단백질 2g 미만이라 반려입니다", "초코송이 대신 고래밥으로 바꿔 담기" | 확인서 |
| 휴대폰 완성도 | 390px에서 가로 넘침 0(휴대폰 기준 본문 16px, 작은 글씨 12px 이상. 포장 그림 속 이름표와 「미확인」 도장은 그림이라 더 작음), 엄지 닿는 아래 띠, 옆으로 미는 매대 | 위 휴대폰 화면 |
| 색인 가능하게 배포 | 정적 생성(Astro)이라 본문이 첫 HTML에 들어 있습니다. noindex는 404에만, `robots.txt`는 전체 허용 + 사이트맵 | `/robots.txt`, `/sitemap.xml`(196개 주소) |
| 페이지별 제목·설명·공유 그림 | 모든 페이지가 `Base.astro`에 `title`·`description`·`og`를 넘깁니다. 공유 그림은 홈(`og/home.png`)·주간·소개·질문 목록과 질문·제품·분류·제조사마다 따로 만듭니다 | `site/src/layouts/Base.astro` 4~7행, `site/src/pages/og/q/[slug].png.ts`, `og/p/[slug].png.ts`, `og/c/[key].png.ts`, `og/weekly.png.ts`, `og/about.png.ts` |
| 브랜드·분류·질문마다 주소 | 제품 브랜드 `/p/<제품>/` 127개(GenRank의 브랜드 항목 하나가 한 주소), 브랜드 회사 `/b/<제조사>/` 17개, 분류 `/c/<분류>/` 4개, 질문 `/q/<질문>/` 44개 | `site/src/pages/q/[slug].astro`, `p/[slug].astro`, `b/[maker].astro`, `c/[key].astro`. 예: `/q/food-snacks-best-office-snack/` |
| 데이터마다 GenRank 링크 | 제품 줄마다 "GenRank 원문"(그 제품의 GenRank 페이지), 질문마다 질문 페이지 링크, 페이지마다 "출처: GenRank.com" | 확인서 줄, `/q/<질문>/`, `/weekly/` |
| 측정 주 표기 | 질문·확인서·주간 페이지·바닥글에 측정 주. 다시 측정되지 않은 질문은 "지난 측정" 표시 | 확인서 머리, `/q/` |
| 저장해 두고 매주 갱신 | 첫 자동 갱신은 2027-01-04(월) 06:00 예정이고, 그 전까지의 데이터는 같은 스크립트를 손으로 돌려 만들었습니다. API 응답은 `cache/`에 파일로 저장해 두고 그 파일로 판정을 만듭니다(화면은 API를 직접 부르지 않습니다). 매주 월요일 06:00(한국 시간) GitHub Actions가 API를 다시 읽어 `cache/`를 새로 저장(`actions/cache`)하고, 판정 결과 `site/src/data/site.json`·`history.json`을 "주간 데이터 갱신" 커밋으로 저장소에 남긴 뒤 배포합니다. 새 측정을 못 받으면 `git checkout -- site/src/data/`로 지난주 자료를 되돌려 배포합니다 | `.github/workflows/deploy.yml`의 cron, "저장해 둔 GenRank.com 응답 되살리기", "주간 데이터 받아 판정 데이터 만들기", "갱신된 판정 데이터 저장" 단계 |
| API 키를 드러내지 않는다 | 키는 `.env.local`(git 제외)과 GitHub Secrets에만. 정적 사이트라 브라우저로 나가지 않습니다 | `.gitignore`, `tools/genrank_fetch.py` |
| 빈 결과·느린 응답·오류 안내 | 빈 매대 문구, 2.5초 넘으면 "응답이 느립니다" 안내, 8초에 끊고 이전 질문으로 복귀 + "다시 시도" 버튼, 그 밖에 아래 "안정성" 표의 상황들 | `site/src/pages/index.astro`의 `load()`와 `renderPicks()`, 이 문서 아래 |
| README | 무엇인지(첫머리), 실행 방법("실행"), 쓴 API 경로("쓰는 GenRank API 경로") | 이 문서 |

## 데이터

| 무엇 | 어디서 | 어떻게 |
| --- | --- | --- |
| AI가 추천한 제품, 질문, 측정 주 | 출처: [GenRank.com](https://www.genrank.com/ko-kr) API | 매주 1회 받아 `cache/`에 저장(저장소에는 올리지 않음) |
| 제품 영양성분 | 식품의약품안전처 식품영양성분 데이터베이스(공공데이터포털 「전국통합식품영양성분정보(가공식품)표준데이터」) | 제품명·제조사를 맞춰 `data/matches.json`에 보관 |
| 판정 기준 | 식약처 고시 「고열량·저영양 식품 영양성분 기준」 간식용 | `tools/build_data.py`의 `judge()` |

매대의 제품마다, 확인서의 줄마다, 질문·제품·분류·주간 페이지의 줄마다 GenRank.com 원문 링크가 있고, 질문과 확인서 머리에 측정 주를 적습니다.

### 쓰는 GenRank API 경로

기본 주소 `https://www.genrank.com/api/v2`, 모든 호출에 `?language=ko`.

- `GET /categories/{key}/rankings` 분류별 순위와 측정 주
- `GET /categories/{key}/questions` 분류에 속한 질문 목록
- `GET /questions/results?slugs=a,b,…` 질문별 AI 답변과 답변에 나온 제품

분류: `products-food-snacks`, `products-food-chocolate`, `products-food-frozen`, `products-food-softdrinks` (어린이 기호식품 범위에 드는 분류만)

### API 응답의 어느 칸이 화면의 무엇이 되는지

GenRank.com 약관상 원본 응답은 저장소에 올릴 수 없어 `cache/`는 올리지 않습니다. 대신 응답의 어느 칸을 읽어 화면을 만드는지 여기에 적습니다. 화면의 제품 줄마다 있는 "GenRank 원문" 링크를 열면 같은 제품의 GenRank.com 페이지에서 대조할 수 있습니다.

| API 응답의 칸 (`/questions/results`) | 읽는 곳 | 화면에서 |
|---|---|---|
| `results[].question.slug`, `.text` | `tools/build_data.py` 152행 | 질문 칩, `/q/<질문>/` 주소와 제목 |
| `results[].week_start` | 152행 | 질문·확인서 옆 "○월 ○일 주 측정" |
| `results[].responses[].model_id` | 125행 | "AI 3곳 추천"의 곳 수 |
| `results[].responses[].entities[].slug`, `.name`, `.rank`, `.role` | 118~125행 | 매대의 제품, `/p/<제품>/` 주소, GenRank 원문 링크 |
| `results[].cells_4w` | 127~150행 | "최근 4주 내내 추천됨", "이번 주 처음 추천됨", `/weekly/`의 들어온·빠진 제품 |
| `/categories/<분류>/rankings`의 `rankings[].slug`, `.rank`, `week_start` | 107~110행 | 분류의 측정 주 |

이 흐름은 응답과 같은 모양의 가짜 자료로 확인할 수 있습니다: `python3 tools/test_build_fixture.py`(윈도우는 `python tools/test_build_fixture.py`) (가짜 응답 → `build_data.py` → 질문·제품·측정 주·판정이 나오는지 8가지 확인).

코드에 적어 둔 제품 목록은 없습니다. 제품·질문·AI 수는 모두 위 칸에서 나오고, 여기에 식약처 영양성분(`data/matches.json`)을 붙여 판정합니다.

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
tools/overrides.json     사람이 확인해 보탠 대응(근거 문장 포함). finalize.py가 읽어 data/matches.json에 합칩니다
data/overrides.json      판정 단계(build_data.py)에서 덮어쓰는 예외(제품이 아닌 이름 등)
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
| 질문 자료가 느리게 옴 | 개발자 도구에서 네트워크를 Slow 3G로 두고 질문 칩 누르기 | 2.5초 뒤 "응답이 느립니다" 안내, 8초가 지나면 끊고 이전 질문으로 돌아가며 "다시 시도" 버튼 |
| 빈 매대 | 판정·추천 제품이 없는 질문 | "이 질문에서는 영양성분을 확인한 제품이 아직 없습니다. 다른 질문을 골라 주세요." |
| 깨진 응답(200인데 제품 목록 없음) | 개발자 도구에서 `/api/q/…json` 응답을 `{}`로 바꾸기 | 실패와 같이 안내와 "다시 시도" 버튼, 이전 질문 유지 |
| 질문 자료 불러오기 실패 | 네트워크를 끊고 질문 칩 누르기 | "이 질문의 데이터를 불러오지 못했습니다" 안내와 "다시 시도" 버튼, 화면은 이전 질문과 담아 둔 식판 그대로 |
| GenRank 빈 응답·급감 | `GENRANK_ROOT=빈폴더 python tools/build_data.py 사본경로/site.json` | "새 데이터가 비었거나 크게 줄었습니다(질문 0개, 지난번 44개, 판정 0개). 지난 데이터를 그대로 둡니다."가 찍히고 site.json은 바뀌지 않음(2026-12-29 사본으로 실행해 파일 해시가 같음을 확인) |

## 한계

이 판정은 공개 기준을 공개 영양성분 자료에 적용한 계산 결과이며 식약처의 공식 판정이 아닙니다.
제품 리뉴얼로 수치가 달라질 수 있으니 포장의 영양성분표를 함께 확인하세요.
