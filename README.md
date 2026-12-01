# AI 초대장 허브 · AI Invite Hub

7개 AI 비서 서비스의 **초대 링크와 코드를 한곳에서 나누고 받는** 정적 웹 앱입니다.
빌드 도구 없이 `index.html` 하나로 열리고, Vercel · GitHub Pages · Cloudflare Pages 어디에나 무료로 올릴 수 있습니다.

대상 서비스: 피클(Pickle) · 뮤즈(Muse by Meta) · 부이(Vooy) · 키링(Keyring) · 팔리(Pally) · 인스팅트(Instinct) · 큐(Cue by Manus)

---

## 1. 구성 파일

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 구조 (헤더, 히어로, 필터, 카드 그리드, 안내, 공유 모달) |
| `styles.css` | 디자인 시스템 (라이트/다크 자동, 반응형, 애니메이션) |
| `app.js` | 서비스 데이터, KO/EN 문자열, 렌더링, 복사·신고·공유 로직, 저장소 어댑터 |
| `config.js` | Supabase URL / anon key (비워 두면 데모 모드) |
| `supabase_schema.sql` | 테이블·RLS·RPC 함수·시드 데이터 |
| `preview.png` | 로컬 렌더링 확인용 스크린샷 (데스크톱 KO) |
| `preview-mobile.png` · `preview-en.png` · `preview-dark.png` · `preview-share.png` | 모바일 · 영어 · 다크 모드 · 공유 모달 화면 |

---

## 2. 바로 실행하기

정적 파일이라 파일을 직접 열어도 되지만, 클립보드 API는 `http(s)`에서만 동작하므로 로컬 서버를 권장합니다.

```bash
cd site/ai-invites
python3 -m http.server 8080
# http://localhost:8080
```

`.js`/`.css`를 고친 뒤 새로고침만 하면 됩니다. (서버는 확인 후 반드시 종료하세요.)

---

## 3. 기능

### 필터
상단 칩으로 전체 / 피클 / 뮤즈 / 부이 / 키링 / 팔리 / 인스팅트 / 큐를 전환합니다. 칩마다 현재 남은 초대 수가 표시되고, `#muse` 같은 해시나 `?service=muse`로 바로 진입할 수 있습니다. 언어를 고정해 공유하려면 `?lang=ko` 또는 `?lang=en`을 붙입니다.

### 언어 (KO / EN)
- 첫 방문 시 브라우저 언어를 보고 한국어면 KO, 그 외는 EN으로 시작합니다.
- 헤더의 `KO / EN` 토글로 즉시 전환하며 선택은 `localStorage`에 저장됩니다.
- 모든 문구(서비스 설명, 가입 조건, 버튼, 오류 메시지, 토스트)가 함께 바뀌고 레이아웃은 그대로 유지됩니다.

### 초대 카드
서비스마다 다음을 보여 줍니다.
- 서비스 설명과 초대 방식 배지 (`링크` / `코드` / `링크 · 코드`)
- 가입 조건·지역 제한·혜택을 담은 **참고** 박스
- **초대장 목록**: 값(코드 또는 링크), 한 줄 메모, 남은 수량 칩, `내가 받음` 표시
- `복사` · `열기` · `다 썼어요` 버튼

복사하면 클립보드에 들어가고 즉시 토스트가 뜹니다. 복사·열기 시 해당 초대장을 **내가 받은 것으로 1회 표시**하고 남은 수량을 1 줄입니다(칩의 `취소`로 되돌릴 수 있음).

### 내 초대장 고정 (조용한 고정)
`SEEDS`에 들어 있는 운영자(사이트 주인) 초대장 10개는 **항상 최상단 고정**입니다. 고정된 카드는 일반 초대장과 **보이는 모습이 완전히 같습니다**(📌 배지·강조 테두리·배경 없음).
- 서버 응답에 행이 없거나, 신고 2건으로 `status='used'`가 되었거나, 남은 수량이 0이 되어도 `SEEDS` 값으로 다시 만들어져 `active`로 표시됩니다. 서버에 행이 있으면 `claims`·`remaining` 같은 실제 수치를 합쳐서 보여 줍니다.
- 각 서비스 카드의 첫 번째 자리에 `SEEDS` 순서대로 놓이고, 커뮤니티가 공유한 초대장은 그 아래에 등록 순서대로 붙습니다.
- 이 10개도 `다 썼어요` 버튼을 그대로 보여 주어 카드 모습이 커뮤니티 초대장과 100% 같습니다. 다만 이 버튼은 **눌러도 아무 일도 일어나지 않습니다**: `askReport()`·`reportInvite()`·`confirmReport()`가 고정 초대장에서 즉시 반환하므로 확인 창·토스트·서버 요청·상태 변경이 모두 없습니다(복사·열기는 그대로 동작).
- 서버에 행이 없는 고정 초대장(현재 vooy·keyring)은 서버에 쓸 대상이 없으므로 복사·표시만 기기 로컬에서 처리됩니다.

### 초대장 공유
`초대장 공유` 버튼 → 서비스, 종류(링크/코드), 값, 남은 수량(선택), 한 줄 메모(선택)를 입력합니다. 다음 가드를 둡니다.

- **형식 검증**: `https://` 링크인지, 코드에 허용되지 않는 문자가 없는지
- **서비스별 도메인 확인**: 공식 링크 형태와 다르면 경고 후 `그래도 등록하기`를 한 번 더 눌러야 등록
- **중복 방지**: 같은 링크/코드가 이미 있으면 거부
- **스팸 가드**: 허니팟 필드, 최소 15초 간격, 시간당 6건 제한
- **개인정보 가드**: 메모·코드에 전화번호나 이메일처럼 보이는 값이 있으면 거부
- 링크에 코드가 들어 있으면 코드 칸을 자동으로 채웁니다.

### 데이터 모드
- **데모 모드 (기본)**: `config.js`가 비어 있으면 모든 데이터를 브라우저 `localStorage`에만 저장합니다. 방문자마다 자기 풀을 보므로 실제 커뮤니티 공유는 되지 않지만, UI 확인·시연용으로 바로 동작합니다.
- **Supabase 모드**: 아래 4번 설정을 마치면 모든 방문자가 같은 풀을 보고, 신고·수량 차감이 서버에 반영됩니다.

---

## 4. Supabase 연결 (5분)

1. [supabase.com](https://supabase.com)에서 새 프로젝트를 만듭니다 (무료 플랜 충분).
2. **SQL Editor → New query**에 `supabase_schema.sql` 전체를 붙여 넣고 **Run**.
   - 테이블, 인덱스, RLS 정책, `claim_invite` / `release_invite` / `report_invite` 함수, 10개 시드 초대장이 한 번에 생성됩니다.
3. **Project Settings → API**에서 `Project URL`과 `anon public` 키를 복사합니다.
4. `config.js`를 엽니다.

```js
window.SITE_CONFIG = {
  supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
  supabaseAnonKey: 'eyJhbGciOi...'
};
```

5. 새로고침. 카드가 서버 데이터로 바뀌고, 공유한 초대장이 모든 방문자에게 보입니다.

> anon key는 공개되어도 되는 키입니다. 위 스키마의 RLS가 적용된 상태에서만 안전하니, 스키마를 먼저 실행하세요.

### 서버 동작 규칙

| 동작 | 함수 | 규칙 |
| --- | --- | --- |
| 복사/열기 | `claim_invite(uuid)` | `remaining` 1 감소, `claims` 1 증가, 0이 되면 `used` |
| 표시 취소 | `release_invite(uuid)` | `remaining` 1 복구, `active`로 |
| 다 썼어요 | `report_invite(uuid)` | `reports` 1 증가, **서로 다른 2건**이면 `used` |

---

## 5. 배포

### Vercel
```bash
npx vercel site/ai-invites --prod
```
또는 저장소를 연결하고 Root Directory를 `site/ai-invites`로 지정합니다. 프레임워크 프리셋은 **Other**, 빌드 명령은 비워 둡니다.

### GitHub Pages
`site/ai-invites` 폴더를 `gh-pages` 브랜치 루트에 올리거나, 저장소 Settings → Pages에서 `/docs` 대신 해당 폴더를 배포합니다.

### Cloudflare Pages
Build command 없음, Output directory를 `site/ai-invites`로 지정합니다.

정적 파일만 쓰므로 환경 변수나 서버 런타임은 필요 없습니다.

---

## 6. 문구·서비스 수정

- **UI 문구**: `app.js` 상단 `UI.ko` / `UI.en`
- **서비스 설명·참고·정규식**: `SERVICES` 배열 (`name`, `tag`, `desc`, `note`, `linkRe`, `codeRe`)
- **기본 초대장**: `SEEDS` 배열 (데모 모드) + `supabase_schema.sql` 하단 시드
- 새 서비스를 추가하려면 `SERVICES`에 항목을 넣고, `supabase_schema.sql`의 `service` check 제약과 시드도 함께 갱신하세요.

---

## 7. 운영 시 알아둘 점

- 이 사이트는 각 서비스의 **공식 페이지가 아닙니다.** 초대 혜택·지역 제한·가입 조건은 서비스 안에서 다시 확인해야 합니다.
- 링크 유효성과 남은 수량은 **자동 검증하지 않습니다.** `다 썼어요` 신고는 방문자 제보에 의존합니다.
- 공개 등록 폼이므로 스팸이 들어올 수 있습니다. 운영 규모가 커지면 Supabase Edge Function + Turnstile 같은 캡차, 신고 누적 시 자동 숨김(이미 2회), 관리자용 `status='hidden'` 처리를 추가하세요.
- 개인정보를 받지 않는 설계입니다. 서비스 코드·링크와 100자 이내 메모만 저장합니다.

---

## 8. 접근성·호환성

- 시맨틱 마크업, 키보드 포커스 링, `aria-pressed` / `aria-live` 토스트, 네이티브 `<dialog>` 사용
- `prefers-color-scheme`에 따른 자동 다크 모드
- `prefers-reduced-motion`에서 애니메이션 최소화
- 최신 Chrome · Safari · Firefox · Edge, iOS/Android 모바일 대응
