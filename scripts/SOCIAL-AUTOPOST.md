# 매일 인스타 카드뉴스 자동으로 올리기

시애널리 자료로 **매일 인스타 카드뉴스 2개**를 만들어요. 프로그램이 **스스로 2번 검토한 뒤** 자동으로 올려요.
드는 돈은 **0원**이에요. GitHub 자동 실행과 인스타 올리기 기능이 모두 무료예요.

| 시각 (한국) | 내용 |
|---|---|
| 매일 오전 6:30 | 랜덤으로 고른 기업 하나 |
| 매일 오후 6:30 | 랜덤으로 고른 기업 하나 |

- 최근 90일 안에 올린 기업은 빼고 골라요. 그래서 아침과 저녁 기업이 겹치지 않아요.
- 우선주처럼 실적 자료가 따로 없는 종목, 분기 실적이 4개보다 적은 기업은 고르지 않아요.
- 카드뉴스는 6장(1080×1350)이에요. 표지 → 하는 일 → 최근 분기 숫자 → 5분기 그래프 → 한 줄 정리 → 사이트 안내 순서예요.
- 숫자는 사이트가 쓰는 코드(`company-data.js`)로 만들어요. 그래서 **사이트에 나오는 숫자와 똑같아요.**
- 인스타 계정: **sianaly_ins**

> 지금 꺼 둔 기능 두 가지
> - **네이버 블로그 초안**: 네이버는 자동으로 글을 올리는 기능을 2020년에 없앴어요. 그래서 다 만든 초안을 GitHub 알림(이슈)으로 보내는 기능을 만들어 두었어요. 지금은 꺼져 있어요.
>   다시 켜려면 저장소 **Settings → Secrets and variables → Actions → Variables** 탭에서 `BLOG_DRAFTS` 이름으로 `on`을 넣으면 돼요.
> - **새 실적 고르기**: 공시로 새로 나온 실적을 고르는 기능도 남아 있어요. 지금은 쓰지 않아요.
>   다시 쓰려면 `.github/workflows/social-daily.yml`의 만들기 줄에 `--topic earnings`를 붙이면 돼요.

---

## 1. 스스로 2번 검토하기

올리기 전에 아래 두 검토를 모두 통과해야만 올라가요. 하나라도 틀리면 인스타에 올리지 않아요. 그리고 작업을 "실패"로 표시해서 GitHub가 메일로 알려 줘요.

**1차 검토 (내용)** — `scripts/social/review-posts.cjs`
- 그림에 나온 숫자를 **원본 기업 파일에서 다시 하나하나 찾아서** 같은지 확인해요. 한 번에 30개쯤 봐요.
- "늘었어요 / 줄었어요 / 흑자로 돌아섰어요" 같은 표현이 실제 숫자와 맞는지 다시 계산해요.
- 그림에 깨진 글자(undefined 등)가 없는지, "투자 권유 아님" 안내가 들어갔는지 확인해요.
- 인스타 글이 2200자 이하인지, 해시태그가 30개 이하인지 확인해요.

**2차 검토 (파일)**
- 카드 그림 6장이 모두 있는지, 크기가 1080×1350인지, 용량이 8MB 이하인지 확인해요.

검토 결과는 GitHub **Actions** 화면에서 그날 작업을 누르면 ✅/❌ 목록으로 볼 수 있어요. 맨 아래 "올리기 결과"에 올라간 인스타 글 주소도 나와요.

---

## 2. 인스타 계정과 키 (처음 한 번 — 이미 해 두었어요)

새로 만들어야 할 때를 위해 순서를 남겨 둬요.

### 인스타 계정
1. 인스타 앱에서 계정을 만들어요.
2. **프로필 → ☰ 메뉴 → 계정 유형 및 도구 → 프로페셔널 계정으로 전환**에서 **비즈니스**를 골라요.
   - 개인 계정은 자동으로 올릴 수 없어요.

### 메타 앱과 키
1. [developers.facebook.com](https://developers.facebook.com) → 로그인 → 개발자 가입
2. **비즈니스 포트폴리오**를 만들어요 (이름: `Sianaly`). 메타가 앱을 만들 때 요구해요.
3. **내 앱 → 앱 만들기** → 사용 사례 **"Instagram에서 메시지 및 콘텐츠 관리"** → 앱 이름 `sianaly-social`
4. 앱의 **Instagram API(통합 로그인)** 화면에서 **구성**을 하나 만들어요.
   - 토큰 만료: **만료되지 않음**
   - 권한: `instagram_basic`, `instagram_content_publish` (메시지 권한은 함께 들어가도 괜찮아요)
5. 앱 **역할 → 사람 추가**에서 인스타 계정을 **Instagram 테스터**로 넣어요. 그다음 인스타 앱 **설정 → 앱 및 웹사이트**에서 초대를 수락해요.
6. **액세스 토큰 생성**에서 인스타 계정을 연결하고 토큰을 만들어요.
   - 나온 긴 글자(키)를 GitHub에 `IG_ACCESS_TOKEN`으로 넣어요. 지금 키는 **"EA"로 시작**하는 종류예요.
   - 같은 화면 계정 옆의 긴 숫자("1784…"로 시작)가 **인스타 계정 번호**예요. GitHub에 `IG_USER_ID`로 넣어요.
7. 앱은 **개발 모드 그대로** 둬도 돼요. 우리 계정에만 올리니까 검수 신청은 필요 없어요.

> 키는 "IG"로 시작하는 것과 "EA"로 시작하는 것, 두 종류가 있어요. 올리기 프로그램이 둘 다 알아서 맞춰 써요.
> "EA" 키는 계정 번호를 스스로 못 찾을 때가 있어서 `IG_USER_ID`를 **꼭** 넣어야 해요.

### 인스타 하루 한도와 키 기간
- 자동으로 올릴 수 있는 건 **24시간에 100개**예요 (카드뉴스 1개가 1개). 우리는 하루 2개라 넉넉해요. 올리기 전에 남은 한도를 먼저 확인해요.
- 키는 "만료되지 않음"으로 만들었어요. 그래도 비밀번호를 바꾸거나 메타가 권한을 다시 확인하면 키가 막힐 수 있어요.
  그날 작업이 "인스타 키로 계정을 확인하지 못했어요"라며 실패하면, 위 6번대로 키를 새로 받아 `IG_ACCESS_TOKEN`만 바꿔 주세요.
- 인스타는 그림을 **인터넷 주소**로만 받아 가요. 그래서 그날 카드 그림을 이 저장소의 `social-posts` 브랜치에 잠깐 올려 두고, 그 주소를 인스타에 알려 줘요.
  최근 20번 것만 남기고 오래된 그림은 자동으로 지워요. 사이트(`main`)와는 상관없어요.

---

## 3. GitHub Secrets에 키 넣기

키는 **절대 파일이나 코드, 채팅에 적지 말고** 아래 금고에만 넣어요. 넣은 뒤에는 누구도(본인도) 다시 볼 수 없고, 프로그램만 써요.

1. [github.com/Hoon-sianaly/sianaly](https://github.com/Hoon-sianaly/sianaly) → **Settings**
2. 왼쪽 **Secrets and variables → Actions**
3. **New repository secret** → Name에 이름, Secret에 값 붙여넣기 → **Add secret**
   - 이미 있는 값을 바꿀 때는 그 이름 옆 연필 버튼을 눌러요.

| 이름 | 값 | 꼭 필요? |
|---|---|---|
| `IG_ACCESS_TOKEN` | 메타에서 받은 키 ("EA…") | 꼭 |
| `IG_USER_ID` | 인스타 계정 번호 ("1784…") | 꼭 ("EA" 키일 때) |

- 키가 없으면 카드뉴스를 만들고 검토까지만 해요. 인스타에는 올리지 않아요.

---

## 4. 제시간에 올리기 (Cloudflare 예약, 처음 한 번 약 15분)

GitHub의 무료 예약 실행은 시각을 꼭 지켜 주지 않아요. 몇 시간씩 늦게 시작하거나 건너뛰기도 해요 (2026-11-29에 아침 것은 5시간 늦고 저녁 것은 안 왔어요).
그래서 **Cloudflare의 무료 예약 기능(Workers Cron)**이 06:20, 18:20에 GitHub 작업을 깨워요. 작업은 06:30 / 18:30까지 기다렸다가 올려요.
GitHub 예약도 예비로 남겨 둬요. 먼저 시작한 실행이 올리고, 나중 것은 "이미 올렸어요" 하고 끝나요.

**늦게 시작했을 때 지키는 규칙**
- 올릴 시각에서 **5시간 넘게 지났으면** 만들지 않아요. (아침 글은 11:30까지, 저녁 글은 23:30까지만 올려요)
- 그래서 저녁 예약이 자정을 넘겨 시작해도 다음 날 아침 글을 한밤중에 올리지 않아요.

### ① GitHub 키 만들기 (Cloudflare가 GitHub 작업을 깨울 때 쓰는 키)
1. GitHub 오른쪽 위 프로필 사진 → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
2. 이렇게 골라요.
   - Token name: `sianaly-social-cron`
   - Expiration: **1년**(또는 고를 수 있으면 만료 없음). 만료되면 같은 방법으로 새로 만들어 ③에서 바꿔요.
   - Repository access: **Only select repositories → Hoon-sianaly/sianaly**
   - Permissions → Repository permissions → **Actions: Read and write** (다른 건 손대지 않아요)
3. **Generate token** → 나온 키를 복사해요. 이 키는 다시 볼 수 없으니 바로 ③에 넣어요. 채팅이나 파일에는 적지 마세요.

### ② Cloudflare에 예약 프로그램 만들기
1. [dash.cloudflare.com](https://dash.cloudflare.com) 로그인 → 왼쪽 **Workers & Pages → 만들기(Create) → Worker 만들기(Create Worker)**
2. 이름: `sianaly-social-cron` → **배포(Deploy)**
3. **코드 편집(Edit code)** → 안에 있는 글을 모두 지우고, 저장소의 `scripts/social/cron-worker/worker.js` 내용을 통째로 붙여넣기 → **배포(Deploy)**
4. Worker 화면 **설정(Settings) → 트리거(Triggers) → Cron 트리거 추가**를 두 번 해서 아래 두 줄을 넣어요. (시각은 세계 표준시(UTC)로 적어요)
   - `20 21 * * *` → 한국 06:20
   - `20 9 * * *` → 한국 18:20

### ③ Cloudflare에 GitHub 키 넣기
1. 같은 Worker 화면 **설정(Settings) → 변수 및 비밀(Variables and Secrets) → 추가(Add)**
2. 유형: **비밀(Secret)**, 이름: `GH_TOKEN`, 값: ①에서 복사한 키 → **배포(Deploy)**

### 잘 되는지 확인
- 다음 06:30 / 18:30에 인스타에 글이 올라오면 끝이에요.
- GitHub Actions 목록에서 그 실행이 "Manually run by …"(Cloudflare가 깨운 것)로 보여요.
- Cloudflare Worker 화면 **로그(Logs)**에서 "Started the Daily social posts workflow."가 보이면 깨우기가 된 거예요.
- 무료 요금제로 충분해요 (Worker 예약은 하루 2번만 돌아요).

---

## 5. 직접 실행하기

GitHub → **Actions → Daily social posts → Run workflow**에 선택지가 3개 있어요.

| 선택지 | 뜻 |
|---|---|
| 어느 순서를 만들까요? | `auto` = 가까운 올릴 시각 기준 (1시간 뒤까지 또는 5시간 전까지). 그 밖의 시각이면 만들지 않아요. 아무 때나 만들려면 `morning`/`evening`을 골라요. |
| 실제로 올릴까요? (upload) | 끄면 만들고 검토만 해요. 켜면 인스타에 올려요. |
| 이미 올린 순서라도 다시 올릴까요? (force) | 그날 그 순서를 이미 올린 기록이 있어도 다시 만들어 올려요. **올리기가 실패해서 다시 시도할 때만** 켜요. |

- 만든 카드 그림은 작업 화면 아래 **Artifacts**에서 내려받아 볼 수 있어요 (7일 보관).
- **주의**: 직접 실행으로 그날 아침 순서를 올리면, 그날 06:30 예약 실행은 "이미 올렸어요" 하고 건너뛰어요.

---

## 6. 요청할 때만 만드는 카드 (인물 카드, 경제 뉴스 등)

자동 올리기와 따로, 원할 때 Claude에게 "워런 버핏 인물카드 만들어 줘", "오늘 금리 뉴스 카드 만들어 줘"처럼 말하면 돼요.

1. Claude가 믿을 만한 기사·자료를 찾아 사실을 확인하고, 카드 내용을 `social/custom/<이름>.json` 파일로 써요. 출처가 없으면 만들지 않아요.
2. 미리보기 그림을 보여 드려요. 고칠 곳이 있으면 말해 주세요.
3. OK하시면 Claude가 GitHub **Actions → Custom social card → Run workflow**를 이렇게 실행해요.
   - Use workflow from: 카드 파일이 있는 브랜치
   - 카드 내용 파일: `social/custom/<이름>.json`
   - 인스타에 올릴까요: 켜기
4. 2번 검토(출처·깨진 글자·**글자가 카드 밖으로 넘치는지**·인스타 규칙 / 카드 크기·용량)를 통과해야만 올라가요.

- 카드 아래에는 "자료: 출처 이름"이, 인스타 글 끝에는 출처 주소와 "투자 권유 아님" 안내가 자동으로 붙어요.
- 카드 종류: 표지, 한눈에 보기(항목: 값 표), 목록, 큰 숫자, 그래프, 인용(명언), 한 줄 정리. 마지막 장은 sianaly.com 안내가 자동으로 붙어요.
- 디자인은 기본이 흰 바탕이고, `"theme": "dark"`로 남색 바탕을 고를 수 있어요.
- 내 컴퓨터에서 미리보기:
  ```bash
  node scripts/social/make-custom.cjs social/custom/<이름>.json --preview --out output/social
  ```

## 7. 알아 두면 좋은 것

- **예약 시각**: Cloudflare가 06:20 / 18:20에 깨우고, GitHub 예약(05:50 / 17:50 시작)은 예비예요. 둘 다 정해진 시각까지 기다렸다가 올려요.
- **예약은 `main`에 있는 것만 돌아요**: 올리기 프로그램을 고치면 `main`에 합쳐야 다음 예약부터 바뀐 대로 돌아요. 바뀌는 건 자동 올리기 프로그램뿐이고, 사이트 화면은 그대로예요.
- **같은 걸 두 번 올리지 않아요**: 무엇을 올렸는지 `social-posts` 브랜치의 `state.json`에 적어 둬요.
- **실패하면**: GitHub가 메일로 알려 줘요. Actions 화면에서 그날 작업을 열면 맨 아래 "올리기 결과"에 이유가 한국어로 나와요.
- **Cloudflare**: `social-posts` 브랜치에 그림이 올라갈 때마다 Cloudflare가 "미리보기 사이트"를 하나씩 만들 수 있어요. 무료 한도 안이라 돈은 안 들어요.
  신경 쓰이면 Cloudflare Pages → 설정 → 빌드 → **브랜치 제어**에서 `social-posts`를 빼 주세요.
- **멈추고 싶을 때**: GitHub → Actions → Daily social posts → 오른쪽 위 `…` → **Disable workflow**
- **내 컴퓨터에서 미리보기**: Chrome이나 Edge만 있으면 카드 그림을 만들어 볼 수 있어요 (PNG로 만들어요).
  ```bash
  node scripts/social/make-posts.cjs --slot morning --preview --out output/social
  ```
  ```bash
  node scripts/social/review-posts.cjs output/social/<날짜>-morning --preview
  ```

## 파일 설명
| 파일 | 하는 일 |
|---|---|
| `scripts/social/make-posts.cjs` | 기업 고르기 → 카드 그림 6장 + 인스타 글 만들기 |
| `scripts/social/slides.cjs` | 카드 화면 디자인 |
| `scripts/social/make-custom.cjs`, `review-custom.cjs` | 요청할 때만 만드는 카드 만들기·검토 (`.github/workflows/social-custom.yml`로 올려요) |
| `scripts/social/review-posts.cjs` | 1차(내용)·2차(파일) 검토 |
| `scripts/social/upload-instagram.cjs` | 인스타 카드뉴스 올리기 (두 종류 키 모두 지원) |
| `scripts/social/finish.cjs` | 정해진 시각까지 기다리기, 올린 기록 남기기 |
| `scripts/social/cron-worker/worker.js` | Cloudflare 예약 프로그램 (06:20 / 18:20에 GitHub 작업 깨우기) |
| `scripts/social/push-store.sh` | 올린 기록·카드 그림을 `social-posts` 브랜치에 저장 |
| `scripts/social/blog.cjs`, `post-blog-draft.cjs` | 네이버 블로그 초안 (지금은 꺼 둠) |
| `.github/workflows/social-daily.yml` | 매일 예약 실행 |
