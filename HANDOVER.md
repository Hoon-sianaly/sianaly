# SIANALY 개발 인수인계

기준일 2026-11-14 (한국 시간). 원격 `main`(`06d7228`, 2026-11-13 DART 자동 반영)의 코드와 설정 파일, 저장소 이력, 날짜가 있는 운영 기록을 대조했다. 운영 사이트의 `/board`·`/api/account/session`·`/dart-notices.html` 응답도 직접 확인했다. Cloudflare·Supabase 대시보드의 현재 설정, GitHub Actions 실행 기록, DART 실호출은 재검증하지 못했다. 외부 환경 설명은 확인 일자가 있는 운영 기록의 상태다.

> **2026-11-14 개정.** 이 문서의 첫 판은 11-11~12 무렵의 로컬 스냅샷(`C:\sianaly project\sianaly`, 브랜치 `codex/inspect-sianaly`)을 기준으로 작성돼, 11-12~13의 운영 변경(커뮤니티 공개, 공지 통합, 테스트 복구)이 빠져 있었다. 이 판은 원격 `main` 기준으로 고쳤다. 앞으로의 작업 기준은 원격 `main`을 새로 받은 폴더(`C:\sianaly project\sianaly-main`)다. 옛 로컬 폴더는 코드 기준으로 쓰지 않고, 그곳에만 있는 `.secrets/`·`backups/`·`dart-output/`·`output/`을 참고하는 용도로 둔다.

## 1. 프로젝트 개요

[SIANALY](https://sianaly.com/)는 코스피·코스닥 상장 종목을 검색하고 기업의 사업·실적·핵심 변수를 쉽게 읽는 한국어 기업 정보 사이트다. 기업별 5줄 소개, 주요 사업, 실적 표·차트, 어려운 용어 설명과 공식 출처를 제공한다. 현재 로컬 목록은 2,763개 종목(코스피 941, 코스닥 1,822)이며 우선주 등 114개가 본주 실적을 공유한다. 홈에는 업종 필터, 최근 본 기업, 인기 기업이 있다. 시가총액과 주가는 기준일이 있는 스냅샷이다.

- **기업 상세** · `/company?company=samsung`. 기업 키로 JSON을 불러와 회사 설명, 연간·분기 실적, 증감 및 원문을 표시한다.
- **공지사항** · 2026-11-13부터 자유게시판 안의 `/board#board-notices` 영역이다. DART로 반영한 기업·기간·지표·잠정 여부·공시 원문을 보여 주는 자동 갱신 내역이다. 옛 `/dart-notices`·`/dart-notices.html` 주소는 `_redirects`로 이 영역에 301 이동한다. 독립 페이지 `dart-notices.html`은 삭제됐고 `dart-notices.js`·`dart-notices.css`는 게시판에서 계속 쓴다. 별도 공지 작성 관리자 화면은 확인되지 않았다.
- **DART 업데이트** · GitHub Actions가 신규 정기공시와 영업 잠정실적을 확인한다. 검증된 수치와 공지를 함께 게시하고 운영 사이트의 수치·출처를 대조한다.
- **자유게시판과 회원** · 글·댓글, 본인 수정/삭제, 추천·조회수, 운영자 숨김/복원, 이메일 가입·인증/복구, 즐겨찾기, 오류 제보까지 구현했다. 2026-11-11에는 기업 정보만 먼저 공개하고 회원·게시판을 막았으나, **2026-11-13 커밋 `75ac9fa`(Release the community and consolidate DART notices)로 공개했다.** 현재 `functions/_middleware.js`는 호스트가 `sianaly.com`·`dev.sianaly.com`·`codex-dev.sianaly.pages.dev`이면 커뮤니티를 허용하고, 그 밖의 호스트(Pages 미리보기 등)에서만 `/board`·`/reports`를 홈으로 302 이동시키고 `/api/account/*`에 404를 반환한다. 계정 API는 `scripts/account-handler.mjs`가 처리하며, `AUTH_ENABLED=true`, Supabase 주소·키, `POPULAR_DB`가 모두 있어야 회원 기능이 켜진다. 2026-11-14 확인 시 운영 사이트의 `/board`와 `/api/account/session`은 200을 반환했다. Supabase 신규 가입 허용 여부와 운영 환경변수 값은 대시보드에서 확인해야 한다. 문의는 하단 이메일을 이용한다.

## 2. 기술 스택과 배포 환경

| 영역 | 구성 |
| --- | --- |
| 프론트엔드 | 정적 HTML·CSS·Vanilla JS. 주요 화면에 인라인 CSS와 JS가 있으며 차트는 HTML/CSS로 렌더링한다. |
| 백엔드 | Cloudflare Pages Functions의 Workers 런타임. `_routes.json`이 API·기업 상세·사이트맵 등 Functions 적용 경로를 지정한다. 기업 상세의 제목 및 canonical은 `HTMLRewriter`로 설정한다. |
| 공개 기업 데이터 | Git에 저장한 정적 JSON. 목록·상세·실적·출처를 여기에서 읽는다. |
| DB와 인증 | Supabase Auth·PostgreSQL은 회원·인증 식별자·즐겨찾기·탈퇴 큐를 관리한다. Cloudflare D1(SQLite) 바인딩 `POPULAR_DB`는 인기 집계와 구현된 게시판·제보·동의·운영 기록을 저장한다. |
| 외부 서비스 | 금융감독원 OpenDART, 이메일 발송용 Resend SMTP, 이메일 인증 폼의 Cloudflare Turnstile. 과거 네이버·카카오 로그인 연결은 보존하고 비활성화했다. Google 로그인도 비활성 상태로 기록돼 있다. |
| 라이브러리·도구 | 런타임 `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.118.0. 개발 의존성 `@electric-sql/pglite` 0.5.15. CJS/MJS 검사는 주로 Node 내장 `assert`, `vm`, `sqlite`를 쓴다. 회원·인기 CI는 Node 24, DART CI는 Node 22, Functions 빌드 검사는 Wrangler 3.114.17을 지정한다. |
| Git·호스팅 | 원격은 `Hoon-sianaly/sianaly`, Pages 프로젝트는 `sianaly`. 운영 기록상 `main` → `sianaly.com`, `codex/dev` → `dev.sianaly.com` 브랜치 미리보기. 개발 주소와 Pages 미리보기는 Cloudflare Access 보호 대상이며 개발 주소에는 색인 제외 설정이 있다. |

## 3. 폴더와 주요 파일

| 경로 | 역할 |
| --- | --- |
| `index.html`, `home-discovery.js`, `company-search.js` | 홈 검색·기업 목록·업종 분류·최근 본 기업, 상세 페이지 검색. 목록과 상세가 같은 기업 키를 쓴다. |
| `company.html`, `company-data.js` | 상세 화면·요약 계산·차트 렌더링, 목록/기업/보완 JSON 로딩, 우선주 참조, 금액 단위. |
| `financial-periods.js`, `financial-tabs.js`, `company-reading.*` | 비교 기간 매핑, 재무 탭/표, 쉬운 문장과 용어 도움말. |
| `companies.js`, `samsung-financial-tabs.js` | 이전 기업 화면에서 쓰던 파일. 현재 기업 정보 편집은 JSON과 공통 재무 탭에서 시작한다. |
| `dart-notices.js`, `dart-notices.css` | 게시판의 공지 영역(`#board-notices`) 표시. JS는 `board.html`이, CSS는 `company.html`도 불러온다. `data/dart-updates.json`을 읽는다. 독립 페이지 `dart-notices.html`은 2026-11-13에 삭제됐다. |
| `_redirects`, `_headers` | 옛 공지 주소의 301 이동, `dev.sianaly.com`의 `X-Robots-Tag: noindex`. |
| `home-popular.*`, `company-popularity.js`, `functions/api/popular.js`, `scripts/popular-handler.mjs` | 홈 인기 TOP 5와 상세 페이지 조회 이벤트, D1 집계 API. 최근 24시간 기준, 홈 5분 갱신, 같은 탭에서 같은 기업 30분 중복 억제. |
| `board.*`, `reports.html`, `company-reports.js`, `member-account.*`, `member-captcha.js` | 운영 중인 게시판(공지 영역 포함)·제보·회원 UI. |
| `functions/_middleware.js`, `functions/api/account/[action].js` | 호스트별 커뮤니티 허용(그 밖의 호스트는 차단)과 기업 SEO 처리. 계정 엔드포인트는 `account-handler.mjs`로 연결된다. |
| `scripts/account-handler.mjs`, `board-handler.mjs`, `report-handler.mjs`, `member-legal.mjs` | 회원 요청, 게시글·댓글·탈퇴 동기화, 제보, 정책 확인. 이 행의 파일은 모두 `scripts/`에 있다. |
| `functions/sitemap.xml.js`, `robots.txt`, `_routes.json` | 기업 목록 기반 사이트맵, 크롤러 안내, Functions 라우팅. |
| `data/company-index.json`, `data/companies/*.json` | 종목 카탈로그와 회사별 본문·시장 스냅샷·재무 원본. |
| `data/history/[0-f].json`, `data/financial-period-review.json` | 기업 키 문자 코드 합을 16으로 나눈 나머지로 분할한 과거 실적과 기간 보완·누락 근거. |
| `data/dart-companies.json`, `data/dart-status.json`, `data/dart-review-*.json` | 종목별 고유번호·수집 모드·보류 기간, 연결 현황 기록과 수동 검토 결과. |
| `scripts/dart-*.cjs`, `.github/workflows/dart-update.yml` | 공시 수집·검증·후보 작성·게시·배포 대조. `scripts/test-*`와 나머지 두 워크플로는 회귀 검사다. |
| `supabase/migrations/`, `supabase/templates/` | 즐겨찾기 RLS·탈퇴 큐 트리거, 이메일 인증·비밀번호 복구 템플릿. |
| `terms.html`, `privacy.html`, `data-guide.html`, `legal/` | 현재 약관·처리방침·자료 출처와 투자 유의사항, 이전 버전 보관본. |
| `scripts/backup-*`, `scripts/*recovery*`, `scripts/operator-audit.mjs` | 암호화 백업·복원·삭제/정정 재적용, 운영자 접근기록의 보호와 서명 검증. |
| `.gitignore`, `.cfignore`, `NEXT-STEPS.md`, `scripts/LAUNCH-CHECKLIST.md` | 비밀/로컬 산출물 제외. 작업 이력과 공개·개발 배포 절차. 오래된 상태는 최신 날짜와 코드로 대조한다. |

## 4. 데이터 파이프라인

1. **기초 등록.** 상장 종목 목록에 키·종목코드·검색 별칭을 등록하고 OpenDART `corpCode.xml`의 발행사 코드와 연결한다. 기존 소개·비표준 재무는 DART 원문, 회사 공식 IR·감사보고서, KIND 등으로 확인해 작성했다. 시장 스냅샷은 NAVER 시장별 시가총액 조회를 사용한 작업 기록이 있다.
2. **수집.** `dart-disclosures.cjs`가 OpenDART `list.json`에서 코스피(Y)·코스닥(K)의 정기공시(A), 거래소공시(I) 중 영업 잠정실적, 정정공시를 페이지 끝까지 조회한다. 마지막 성공 조회일에서 3일을 겹치고 큰 공백은 30일 단위로 나눈다. 재무 API는 신규 공시나 미완료 작업이 있을 때 요청한다.
3. **가공과 검증.** `dart-core.cjs`는 `fnlttSinglAcntAll.json`의 손익계산서 계정을 검증한다. 잠정실적은 `dart-earnings.cjs`가 `document.xml` 공시의 해당 접수번호 원문에서 회사·범위·통화/단위·당기 열·실제 기간을 확인한다. `dart-portfolio.cjs`는 원화 원금액을 조 단위로 변환하고 접수번호·출처를 남긴다. 등록 파일 2,763개 중 자동 2,383개, 검토 266개, 공유 114개다. 기준 불일치·보류 종목은 검토 대기, 정형자료 013·이전 접수번호·일시 오류는 재시도 대상이다. 기존 수치와 정기보고서 우선순위를 보존한다.
4. **반영과 완료.** Actions의 `dart-actions.cjs`가 후보를 검증하고 최신 `main` SHA와 대조한 뒤 자동 대상의 기업 JSON과 `data/dart-updates.json`만 비강제 갱신한다. 공지에는 최근 20개 반영 묶음을 보관한다. 현재 코드는 `https://sianaly.com/`의 변경 기업 JSON에서 `financials`와 `sources`를, `data/dart-updates.json`에서 `updates`를 대조한 뒤에만 완료 처리한다(2026-11-12 `d9ffefb`부터 공지 피드도 대조). 실패하면 다음 실행이 이어받는다. CI의 조회 커서·대기열·게시 검증 상태는 `codex/dart-state`의 `state.json`, 로컬 수집 상태와 후보는 `dart-output/`에 있다. 옛 문서에 나오는 dev 검증 주소보다 현재 코드와 출시 기록을 우선한다.
5. **화면.** 로더가 등록 JSON을 읽고 본주 참조를 해소한 뒤 호환되는 보완 실적을 적용한다. 새로 확인된 최근 달력 6분기·3년이 기본 비교 구간이고, 특수 결산은 실제 기간 표를 함께 제공한다. 게시판의 공지 영역은 별도의 정적 피드를 읽는다.

**주기** · `.github/workflows/dart-update.yml`의 cron은 매일 한국 시간 03:17·09:17·15:17·21:17이다. Actions에서 `Run workflow`로 수동 시작할 수 있고, 지정 파일의 `main` 변경에도 실행된다. 실제 시작은 GitHub 대기 시간에 따라 늦어질 수 있다. 기업 소개·주가·시총·비표준 수치의 갱신은 별도 수동 작업이다.

AI 도구 교체는 기존 원격에서 이어서 작업하면 된다. 원격 저장소 자체도 옮기는 경우에는 `dart-actions.cjs`의 고정 저장소 검사, `dart-portfolio.cjs`의 원격 기준 데이터 조회, Actions 쓰기 권한과 Secret, `codex/dart-state`, Pages의 Git 연결을 함께 점검한다. 자동화가 시작되기 전에 기존 대기열과 게시 확인 상태를 확인한다.

**로컬 수집** · Windows에서 `set-dart-key.ps1`을 실행해 직접 입력한 키를 현재 사용자 DPAPI에 보관한다. 아래 `<MAIN_SHA>`는 원격 최신 `main` SHA를 확인해 바꾼다. 후보 조회가 운영 게시를 수행하지는 않는다.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\set-dart-key.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\check-dart-samsung.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\dart-portfolio.ps1 -Mode update -BaseSha <MAIN_SHA>
```

전체 재대조는 같은 래퍼의 `-Mode reconcile`이다. `-UseCache`는 수동 재현용이다. 수동 게시가 필요한 경우 후보의 `status=validated`, `baseSha`, 허용 파일을 확인하고 최신 main에서 검증한 뒤 게시한다. 라이브 수치와 출처까지 맞으면 `-Mode acknowledge -BaseSha <게시_후_MAIN_SHA>`로 확인한다. 원격을 쓸 수 있는 `node scripts/dart-actions.cjs`는 단순 로컬 점검용 명령으로 실행하지 않는다.

## 5. 로컬 실행·빌드·배포

작업은 원격을 새로 받은 폴더에서 한다. 새 환경에서는 `git clone https://github.com/Hoon-sianaly/sianaly.git`으로 받고, 기존 폴더에서는 `git fetch origin` 후 `git status --short --branch`로 `main`과의 차이를 확인한다. `main`에 직접 커밋하지 말고 작업 브랜치를 만든다.

옛 로컬 폴더 `C:\sianaly project\sianaly`(브랜치 `codex/inspect-sianaly`, HEAD `a85be6f`)는 Git이 파일 3개만 추적하고 나머지는 미추적인 11-11~12 무렵의 스냅샷이다. 2026-11-14 대조 시 원격 `main`과 내용이 다른 파일이 814개(기업 JSON 775개 포함)였다. 이 폴더의 파일로 `main`을 덮어쓰면 커뮤니티 공개가 되돌려지거나 최신 DART 수치가 옛 값으로 바뀔 수 있으므로 코드 기준으로 쓰지 않는다. 그 폴더에만 있는 것은 `.secrets/`(DART 키 `opendart-key.dpapi`, 백업 설정), `backups/`, `dart-output/`, `output/` 스크린샷, 그리고 원격에 없는 백업 보조 스크립트(`scripts/verify-portable-backup.*`, `verify-local-backups.mjs`, `open-backup-files.ps1`, `setup-backup-window.ps1`, `setup-d1-backup-window.ps1`)와 문서 2개(`scripts/LEGAL-REVIEW-20261108.md`, `PUBLIC-SIGNUP-PREPARATION.md`)다. DART·백업 PowerShell 스크립트는 스크립트가 있는 저장소 루트의 `.secrets/`를 찾는다. 2026-11-14에 같은 Windows 사용자 안에서 `.secrets/`(DPAPI라 같은 계정에서만 복호화됨)와 `backups/`를 새 폴더로 복사했고, `check-dart-samsung.ps1`의 실호출(2025 사업보고서)이 일치했다. 백업은 실행한 폴더의 `backups/`에 쌓이므로 앞으로는 새 폴더에서 실행한다. 다른 PC나 사용자에서는 `set-dart-key.ps1`을 다시 실행한다.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
# 정적 화면과 JSON 조회. Python 3 필요
python -m http.server 8000 --bind 127.0.0.1
# Pages 라우팅·Functions·격리된 로컬 D1 검증
npx --yes wrangler@4 pages dev . --ip 127.0.0.1 --port 8788 --d1 POPULAR_DB --persist-to tmp/handover-local-d1
# CI와 같은 Functions 빌드 검사
npx --yes wrangler@3.114.17 pages functions build functions --outdir tmp/handover-functions-build
# 데이터·화면·파이프라인 회귀 검사
node scripts/validate-data.cjs
node scripts/test-company-data.cjs
node scripts/test-search.cjs
node scripts/test-financial-history.cjs
node scripts/test-insights.cjs
node scripts/test-dart-actions.cjs
node scripts/test-dart-earnings.cjs
node scripts/test-popular.cjs
node scripts/test-member-account.mjs
node scripts/test-member-rls.mjs
# DART 워크플로가 수집 전에 추가로 실행하는 검사
node scripts/test-dart-disclosures.cjs
node scripts/test-dart-core.cjs
node scripts/test-dart-portfolio.cjs
node scripts/test-dart-samsung.cjs
node scripts/test-dart-update.cjs
node scripts/test-dart-review.cjs
node scripts/test-company-reading.cjs
node scripts/test-financial-format.cjs
node scripts/test-financial-period-review.cjs
```

2026-11-14 원격 `main`을 새로 받은 폴더에서 `npm ci` 후 위 앞쪽 11개 검사(`validate-data`부터 `test-member-rls`, `test-dart-update` 포함)가 모두 통과했다.

정적 서버에서는 `http://127.0.0.1:8000/`, `/company.html?company=samsung`을 연다. `/company` 같은 확장자 없는 주소, 게시판·공지 영역, API, 사이트맵, `_redirects`와 호스트별 차단 동작은 Pages 로컬 서버에서 확인한다. 로컬 호스트(`127.0.0.1`)는 커뮤니티 허용 호스트가 아니므로 미들웨어가 게시판과 계정 API를 막는다. Node 24를 쓰면 회원·인기 CI 환경과 맞는다. 정적 파일 자체를 번들링하는 `npm run build`는 없다. Pages Git 배포 빌드 명령은 운영 기록상 `npm ci --omit=dev --ignore-scripts --no-audit --no-fund`다. 업로드 대상은 루트 정적 사이트이며, 코드와 배포 산출물에서 제외한 항목은 10절을 참고한다.

**개발 배포** · 실제 배포용 체크아웃에서 최신 `origin/main`의 회사 데이터와 검토한 코드를 개발 브랜치에 반영한다. 확인된 커밋을 `git push origin HEAD:codex/dev`로 올리면 Pages 미리보기로 연결된다. Access 로그인 후 `dev.sianaly.com`에서 시작 화면·검색·상세·게시판과 공지 영역·모바일을 확인한다. 2026-11-14 기준 `codex/dev`(`7e25397`)는 `main`에 병합돼 있다.

**운영 배포** · 운영 반영 요청이 있을 때만 최신 `main`의 DART 반영분과 충돌 여부를 확인하고 검토된 커밋을 `main`에 반영한다. 권한과 브랜치 보호 절차에 맞춰 PR을 병합하거나, 직접 반영하는 경우 운영용 커밋에서 `git push origin HEAD:main`을 사용한다. Pages 배포 성공 뒤 운영 주소에서 변경 JSON·화면·게시판과 공지 영역·사이트맵을 확인한다. DART의 예약 반영은 별도 승인 없이 기존 워크플로가 담당한다.

## 6. 환경변수와 바인딩

아래는 이름과 용도다. Pages 설정은 배포 환경별로 관리한다. 회원용 설정은 운영 중인 계정 핸들러에 해당하며, 호스트별 허용·차단은 1절의 미들웨어에서 적용된다. `scripts/MEMBER-ACCOUNTS.md`의 설정 표는 2026-11-05 개발 사이트(`dev.sianaly.com`) 기준이므로 운영 환경의 `AUTH_SITE_URL`·Turnstile 키·Supabase Site URL과 리디렉션 허용 경로는 대시보드에서 별도로 확인한다.

| 이름 | 용도 |
| --- | --- |
| `ASSETS` | Pages 런타임 정적 자산 바인딩. 기업 데이터와 사이트맵 생성에 사용. |
| `POPULAR_DB` | Cloudflare D1 바인딩. 인기 집계 및 회원·게시판·제보 관련 서버 저장소. |
| `AUTH_ENABLED`, `AUTH_SITE_URL` | 회원 기능 스위치, 인증 반환 주소 및 동일 출처 기준. |
| `AUTH_PROVIDERS`, `AUTH_SOCIAL_LOGIN_ENABLED` | 소셜 제공자 목록, 별도 소셜 활성화 스위치. |
| `AUTH_CAPTCHA_SITE_KEY`, `AUTH_CAPTCHA_REQUIRED` | Turnstile 공개 사이트 키와 이메일 폼 CAPTCHA 필수 여부. |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Supabase 프로젝트 주소와 사용자 권한 서버 클라이언트 초기화. |
| `SUPABASE_SECRET_KEY` | 서버 전용 관리자 자격 증명. 본인 탈퇴, 탈퇴 큐 동기화 및 서버 서명 등. Pages Secret으로 관리. |
| `OPENDART_API_KEY` | OpenDART 인증. GitHub Actions Secret 또는 로컬 래퍼가 프로세스 환경으로 전달. |
| `GITHUB_TOKEN` | Actions의 GitHub API 인증과 브랜치 갱신. |
| `GITHUB_REPOSITORY`, `GITHUB_SHA`, `GITHUB_STEP_SUMMARY` | Actions의 실행 저장소·체크아웃 SHA 검증과 실행 요약 출력 경로. |
| `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` | 백업·복원 스크립트의 PostgreSQL 접속 정보. |
| `PGSSLMODE`, `PGSSLROOTCERT`, `PGAPPNAME`, `PGCONNECT_TIMEOUT`, `PGOPTIONS` | PostgreSQL TLS 정책·CA, 접속 식별과 타임아웃, 백업 세션 옵션. |
| `NODE_EXTRA_CA_CERTS`, `PATH` | 격리 복원 시험의 추가 CA와 도구 검색 경로. |

Turnstile 비밀키, Resend SMTP 자격 증명, OAuth 클라이언트 비밀은 Supabase 대시보드에서 관리한다. 로컬 DART·백업 설정은 Windows DPAPI로 보호하고 새 환경에서 다시 설정한다. 복구용 개인키와 백업 암호의 이전은 비공개 절차로 진행한다.

## 7. 기업 데이터 스키마와 계산

### 공개 JSON

| 경로/필드 | 형식 및 의미 |
| --- | --- |
| `company-index.json` | `schemaVersion: 1`, `companies[]`의 `key/name/ticker/file/market/alias`. 키·종목코드는 고유하게 유지하며 종목코드는 선행 0을 보존하는 문자열이다. |
| `companies/<key>.json` | `schemaVersion: 1`. `profile.{key,rank,name,ticker,type}`, `overview.{short,summary,takeaways,business,drivers}`. 5줄 소개는 `takeaways[]`, 사업 항목은 `{name,desc}`, 핵심 변수는 `{title,desc}`. |
| `market`, `rankingSnapshot` | 주가·시총·PER·PBR의 표시 문자열과 기준일/조회 시각. 순위 스냅샷의 출처와 시각은 관련 메타데이터를 확인한다. |
| `financials` | `unit`, 선택적 `currency`, `basis`(`consolidated` 또는 `separate`), `verification.{status,verifiedAt}`, `annual[]`, `quarterly[]`, 선택적 `metrics`, `availability`, `automaticUpdate` 등. 우선주가 `companyRef`를 쓰면 본주의 실적과 재무 출처를 상속하고 종목의 프로필과 시장 정보는 별도로 유지한다. |
| 재무 행 | 연간 `year`, 분기는 `year/quarter`(1~4). 수치 `sales`, `op`, 선택적 `net`, 출처 `sourceIds[]`. 예외에는 `reportPeriod`, `periodLabel`, `durationMonths`, `partialPeriod`, `comparisonNote`, `comparableToPrevious` 등이 있다. 잠정 표시는 `disclosureStatus: "preliminary"`. DART 검증 정보는 `dart.{receipt,rawKRW,periodBasis,accounts}`를 본다. |
| `sources[]`, `sectionSourceIds`, `glossary[]`, `presentation` | 출처 `{id,label,url,published,verifiedAt}`와 필요 시 `asOf`. 행/섹션이 출처 ID를 참조한다. 용어는 `{name,desc}`, 화면 설정은 `compact`·`chartStyle` 등이 있다. |
| `dart-companies.json`, `dart-updates.json` | DART 레지스트리에는 `key/ticker/corpCode/fsDiv/currency/mode`, 검증·보류 정보가 있다. 공지는 `updates[].{publishedAt,companies}` 아래 회사 `key/name`과 `periods[].{year,quarter,receipt,preliminary,fields}`를 둔다. |

- **금액.** 원화 원금액을 `10^12`로 나눈 조원 단위로 저장하고 원 단위 정수 문자열을 출처와 보존한다. 일부 외화 공시 기업은 해당 통화의 조 단위 원본을 유지한다. 화면의 원화 표시는 크기에 따라 조·억·만·원으로 바꾸며 계산에는 표시 전 수치를 쓴다.
- **분기 금액.** 정기공시의 분기 손익은 3개월 `thstrm_amount`를 사용한다. 누적 `thstrm_add_amount`나 6개월 결산은 그대로 분기에 넣지 않는다. 공식 자료에서 동일 기준의 원 단위 차감으로 분기 값을 구한 경우 계산 근거·기간을 보존한다. 정기 수치가 잠정을 대체한다.
- **증감률.** `(현재 - 이전) / abs(이전) × 100`을 소수점 한 자리로 표시한다. 연간은 직전 연도, 분기는 전년 동기 행이 우선이고 없을 때 바로 앞 분기 행을 쓴다. 비교 불가 표시, 유효 숫자 누락, 기준값 0은 별도 문구로 처리한다. 이익 계열의 흑자/적자 전환, 적자 확대/축소·동일, 적자에서 0은 상태로 표시한다.
- **영업이익률.** `op / sales × 100`, 소수점 한 자리. 지표 라벨이 `매출`·`영업이익`이고 매출이 양수일 때 계산한다. 금융·보험 등의 `sales/op`는 저장 필드명이며 실제 지표는 `financials.metrics`를 따른다. 예를 들어 카카오뱅크 순이자이익은 이자수익−이자비용, 일부 증권사의 판관비 차감 전 손익은 영업이익+판관비다.
- **누락과 보완.** 미확인 구간은 `null`과 사유로 표시한다. 보완 실적은 종목·회계 범위·통화와 주요 원본 수치/출처 기준점이 일치하는 경우 빈 기간만 채운다. 공시 정정으로 기준점이 바뀌면 해당 보완 수치를 다시 대조한다.

### 서버 DB

회사 본문·재무 테이블은 사용하지 않는다. 아래 서버 필드의 `company_key`가 공개 카탈로그의 키와 연결된다.

| 저장소 | 테이블과 주요 필드 |
| --- | --- |
| Supabase | `auth.users` 및 관리형 인증 관련 테이블. `public.sianaly_favorites(user_id, company_key, created_at)`는 복합 기본키와 Auth 삭제 cascade, 본인 SELECT/INSERT/DELETE 정책을 쓴다. `public.sianaly_member_departures(user_id, created_at)`는 Auth 삭제 트리거가 생성하고 서비스 역할이 읽고 처리한다. |
| D1 인기·제보 | `popular_views(event_id, company_key, viewed_at)`. `company_reports(id, request_id, company_key, category, body, status, created_at, updated_at)`. |
| D1 게시판 | `board_posts(id, owner, author, title, body, created_at)`, `board_comments(id, post_id, owner, author, body, created_at)`. `board_hidden_posts`, `board_departed_members`, `board_recommendations`, `board_post_stats`, `board_view_visitors`가 숨김·탈퇴·추천·조회수를 관리한다. |
| D1 회원 운영 | `member_email_attempts`의 만료형 요청 제한, `member_legal_acceptances(owner_hash, policy_version, accepted_at)`, `operator_access_audit`·`operator_audit_keys`, `privacy_recovery_journal`. 전체 DDL은 각 `scripts/*handler.mjs`와 운영 모듈의 멱등 초기화 코드를 확인한다. |

## 8. 완료한 작업과 결정의 이유

- 삼성전자 소개와 공식 수치를 먼저 정리하고 JSON 구조를 코스피·코스닥까지 확장했다. 우선주는 종목별 화면과 본주 실적 공유를 통해 재무 수치의 중복 관리를 줄였다. 로컬의 초반 이력은 `0774a2d`, `8923e7d`, `a85be6f`를 참고한다.
- DART 신규 공시 중심 수집, 재시도 가능한 대기열, 보류 정책, 잠정·정기 구분과 배포 검증을 구현했다. 신규 공시가 없을 때 재무 호출을 줄이고 잘못된 기준으로 기존 공시 값을 덮어쓰는 일을 막기 위한 결정이다.
- 이메일 인증·Turnstile 중심의 첫 회원 가입을 준비하고 만 14세 이상 자기 확인과 버전별 약관 확인을 구현했다. 회원 식별에 필요한 항목과 공개 서비스 운영 범위를 줄였다. 닉네임은 사용자가 정하고 관리자 권한은 서버 관리 메타데이터에서만 판정한다.
- 2026-11-11 첫 공개는 기업 정보 중심으로 결정했다. 정식 주소에 기업 검색·상세를 공개하고 회원·게시판·사이트 제보는 차단했다. 기존 데이터와 코드는 보존했다. 국제 처리 위치를 명확히 하는 구성 변경은 비용과 직접 운영 부담을 고려해 현 구성을 유지하기로 했다.
- 2026-11-12~13에 이어서 공개 범위를 넓혔다. 검색 제목·파비콘·로고를 정리했고(`6e9849f` 등), 개발 사이트 커뮤니티를 복구하며 작성 중 이탈 확인을 넣었다(`eb86896`). 회원 기능은 커뮤니티 DB가 있어야 켜지게 했다(`6ac1c93`). DART 예약 갱신을 복구하고 공지 피드 게시 확인과 테스트 두 건 수정을 넣었으며(`d9ffefb`), 지원하지 않는 음수 매출은 검토 대기로 보낸다(`1385754`). 처리방침의 위탁·국외 이전 표를 다듬은 뒤(`f640b06`~`70f548e`), `75ac9fa`로 정식 주소에 커뮤니티를 공개하고 공지를 게시판으로 통합했다. 이 공개 결정의 운영 기록 문서는 저장소에서 찾지 못했다.
- 암호화된 Supabase/D1 백업과 통합 복원·USB 사본 시험을 기록했다. 사용자는 PC 상시 가동이 필요한 매일 자동화 대신 **주 1회 수동 백업과 USB 갱신**, 로컬·USB 30일 보관을 선택했다. 새 백업은 `pwsh -File scripts/backup-supabase.ps1` 및 `pwsh -File scripts/backup-d1.ps1`로 만들고 사본을 검증한다. 초기 설정과 사고 복원 순서는 [백업·복원 절차](scripts/BACKUP-RESTORE.md)에 있다.

## 9. 알려진 문제와 이어서 할 일

- [x] **회귀 검사 두 건 복구.** 옛 로컬 스냅샷에서 실패하던 `test-search.cjs`(`ld+json`을 JS로 평가)와 `test-company-data.cjs`(모의 브라우저에 `addEventListener` 없음)는 `main`의 `d9ffefb`(2026-11-12)에서 고쳐졌고, 2026-11-14 새 폴더에서 통과했다. 이후 `main`에 DART 자동 반영 커밋(`64eedb5`, `06d7228`)이 생긴 것으로 보아 워크플로도 수집 단계까지 진행된다. Actions 실행 기록 자체는 확인하지 않았다.
- [ ] **로더 스크립트 버전 맞추기.** `company-data.js`의 `COMPANY_DATA_VERSION`은 `20261106-financial-review`인데, `index.html`·`company.html`·`board.html`은 여전히 `company-data.js?v=20261103-reading-1`로 불러온다. 다음 수동 데이터·로더 릴리스에서 쿼리 버전을 함께 올려 브라우저가 옛 로더를 계속 쓰지 않게 한다.
- [ ] **`output/` 배포 제외.** 운영 스크린샷 폴더 `output/`이 `.gitignore`·`.cfignore`에 없다. 현재 원격에는 없지만, 옛 로컬 폴더에서 파일을 옮기거나 직접 업로드할 때 함께 올라가지 않게 제외 규칙에 추가한다.
- [ ] **재무 보류 건과 최신 반영 대조.** 2026-11-06 전체 검토에서 52,573개 수치 중 939개는 근거 미확인, 92개는 출처·기간·계산 차이로 남았다. 당시 최신 원문 재수집 중 네트워크 오류가 기록됐다. 후속 공시 25건 중 5건 보완과 20건 보류의 운영 반영 여부, 자동화 최근 성공과 검토 대기 상태를 확인한다. [전체 재무 검토](data/REVIEW-FINANCIAL-ALL-20261106.md)
- [ ] **공개된 회원·게시판의 운영 설정 확인.** 2026-11-13 정식 주소에 공개됐으나, 공개 시점의 운영 설정을 대조한 기록이 저장소에 없다. 정식 도메인의 Supabase Site URL·정확한 리디렉션 허용 경로, 가입 허용과 이메일 확인 설정, Turnstile 도메인, Pages 운영 환경변수(`AUTH_*`, `SUPABASE_*`, `POPULAR_DB`), SMTP 가입·복구 수신, 회원 정책 버전(`MEMBER_POLICY_VERSION` `2026-11-10`)을 대시보드와 실제 테스트 계정으로 확인한다. 운영 DB에는 테스트 글을 남기지 않는다. 네이버·카카오와 영어판은 후속 과제다.
- [ ] **운영 기록.** 기관 회신에서 확정되지 않은 D1 복구 사본의 국가, Supabase 리전 외 로그·지원 범위, 실제 개인정보를 취급하는 관리 경로의 감사 증빙을 회원 공개 전에 재대조한다. 운영 백업 조회 키의 기록상 다음 만료일은 2027-02-09이고, 별도 기기에서 수동 암호 입력으로 USB 사본을 복구하는 실기기 시험은 남아 있다.
- [x] **새 작업 환경에서 Pages 로컬 서버 검증.** 2026-11-14 새 폴더에서 `npm ci`, Node 검사, CI와 같은 Wrangler 3.114.17 Functions 빌드, DART 실호출 확인이 통과했다. `wrangler@4 pages dev`는 처음에 `write EOF`로 실패했다. 원인은 Microsoft Visual C++ 재배포 패키지(x64)가 없어 `workerd.exe`가 `0xC0000135`(DLL 없음)로 시작하지 못한 것이었고, 설치 후 정상 기동했다. 새 PC에서도 이 패키지를 먼저 설치한다. 로컬(`127.0.0.1:8788`) 확인 결과는 다음과 같다.
  - 홈·`/company?company=samsung`(제목·canonical 포함)·기업 JSON·`/sitemap.xml`(`<loc>` 2,765개)·`/api/popular`(로컬 D1 기록 포함)는 200이다.
  - `/dart-notices`·`/dart-notices.html`은 `/board#board-notices`로 301 이동한다. `.html` 주소는 확장자 없는 주소로 308 이동한다.
  - `/board`·`/reports`는 302로 홈에 가고 `/api/account/*`는 404다. 로컬 호스트는 커뮤니티 허용 목록에 없으므로 의도된 동작이다. 게시판·회원 기능 자체는 `dev.sianaly.com`에서 확인한다.
  - 원격 CI 기록은 아직 확인하지 않았다.

## 10. 수정 시 주의할 점

- 원격 `main`을 기준으로 작업하고, 옛 로컬 폴더의 파일을 그대로 덮어쓰지 않는다. `.secrets/`, `.env*`, `.dev.vars*`, `backups/`, `*.sianaly-backup`, `dart-output/`, `tmp/`, `.wrangler/`, `node_modules/`는 공유·Git·Pages 업로드에서 제외한다. 배포 제외 규칙을 수정할 때 Git과 Pages 규칙을 함께 확인한다. 운영 스크린샷이 있는 `output/`은 인수인계 소스로 옮기기 전에 내용과 공개 범위를 확인한다.
- 공개 범위는 `functions/_middleware.js`의 허용 호스트 목록(`communityEnabled`)이 정한다. 도메인을 추가하거나 커뮤니티를 다시 막을 때는 이 목록, `_routes.json`, 계정 핸들러, 홈·상세·게시판의 회원 UI를 함께 수정한다. 운영 DB에 테스트 게시글이나 탈퇴 요청을 만들지 않는다. 새 환경은 별도 D1 및 테스트용 계정을 쓴다.
- Supabase의 강제 RLS·역할 제한, 관리자 `app_metadata`, 쿠키·CSRF·동일 출처·사용자 검증을 보존한다. 운영 DB 이력에는 대시보드에서 직접 적용한 즐겨찾기 SQL이 있으므로 마이그레이션 도입 전 기준선을 확인한다. Auth 탈퇴 후 D1 익명화가 커밋된 뒤에만 큐를 비우는 순서를 유지한다.
- 기업 키, 종목코드, `companyRef`, `sourceIds` 연결을 유지한다. 공시 수치를 임의로 0 처리하거나 통화·연결/별도·누적/당기·회계기간을 섞지 않는다. 보류 기간, 정정 접수번호, 과거 비교값 재작성 보호를 우회하지 않는다. `build-dart-plan.cjs`는 최초 연결 계획 생성용이다.
- 기업 추가 시 기존 JSON을 본보기로 5줄 소개·사업·핵심 변수·실적·공식 출처·용어를 검토한 뒤 카탈로그에 등록한다. `companies.js`에 신규 기업을 추가하지 않는다. 수동 데이터 릴리스는 `company-data.js`의 `COMPANY_DATA_VERSION`과 홈·상세의 로더 스크립트 쿼리 버전을 함께 점검한다. 기간 검토 파일을 바꾸면 로더의 `FINANCIAL_PERIOD_REVIEW_KEYS`도 동기화한다.
- HTML/CSS/JS와 JSON의 현재 구조, UTF-8 한국어, lockfile 버전을 유지한다. 화면에 들어가는 입력은 기존 검증과 이스케이프를 사용하고, 브라우저 코드로 서버 비밀이나 세션 토큰을 보내지 않는다. 약관·처리방침 개정은 현행 문서, 버전 보관본, 서버 정책 버전과 확인 화면을 함께 대조한다.
- 운영 복구는 별도 환경에서 검증하고 백업 이후의 탈퇴·삭제·정정 요청을 공개 전에 재적용한다. 과거 자료의 원문과 출처는 유지한다.

추가 근거는 [출시·배포 이력](scripts/LAUNCH-CHECKLIST.md), [데이터 운영](data/README.md), [DART 운영](scripts/DART-AUTO-UPDATE.md), [회원 구현](scripts/MEMBER-ACCOUNTS.md), [개인정보 운영](scripts/PRIVACY-OPERATIONS-20261109.md), [작업 이력](NEXT-STEPS.md)에 있다. 이전 문서의 배포 주소·회원 공개 상태·백업 제안이 다르면 현재 코드와 더 최근의 날짜가 찍힌 결정을 우선한다.
