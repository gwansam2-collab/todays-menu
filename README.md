# 오늘의 메뉴는?

점심·저녁 메뉴를 골라 주는 돌림판입니다. 13개 종류, 289개 기본 메뉴가 들어 있고 메뉴 하나가 여러 종류에 속할 수 있습니다. `#free`에서는 빈 돌림판을 직접 채워 돌릴 수 있고, 관리자는 `/admin` 주소(작은 별도 화면)에서 전체 메뉴를 검색하고 추가·수정·삭제할 수 있습니다.

## 구성

```
public/index.html   돌림판 + 메뉴 관리 화면 (정적 페이지)
public/menus.json   기본 메뉴 289개
api/menus.js        GET 목록 / POST 추가·수정 / DELETE 삭제 (관리자만)
api/login.js        관리자 비밀번호 확인
lib/store.js        Upstash Redis 저장, 입력 검사, 비밀번호 비교
```

- 저장소에 아직 아무것도 없으면 `menus.json`의 기본 메뉴를 보여 주고, 관리자가 처음 편집할 때 기본 메뉴를 저장소로 옮깁니다.
- 저장소에 연결하지 못하면 페이지는 `menus.json`으로 돌림판만 동작합니다.
- 각자 추가하는 "내 메뉴"와 최근 먹은 기록은 각 브라우저(localStorage)에 저장됩니다.

## Vercel 배포

1. 이 저장소를 Vercel에서 **Add New → Project → Import** 합니다. Framework Preset은 **Other**, 빌드 설정은 기본값 그대로 둡니다.
2. 프로젝트의 **Storage** 탭에서 **Upstash for Redis**(Marketplace)를 만들고 이 프로젝트에 연결합니다. `KV_REST_API_URL`, `KV_REST_API_TOKEN` 환경 변수가 자동으로 들어갑니다.
3. **Settings → Environment Variables**에 `ADMIN_PASSWORD`를 추가합니다. 길고 추측하기 어려운 값을 쓰세요.
4. 다시 배포(Redeploy)하면 끝입니다. `https://<프로젝트>.vercel.app/admin`에서 로그인해 메뉴를 관리합니다.

## 로컬 실행

```bash
npm install
npx vercel dev
```

`.env.local`에 `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `ADMIN_PASSWORD`를 넣으면 로컬에서도 저장이 됩니다.

## 관리와 운영

- **관리자 여러 명**: Vercel 환경 변수 `ADMIN_USERS`에 `이름:비밀번호;이름:비밀번호` 형식으로 넣으면 각자 로그인하고, 변경 기록에 이름이 남습니다. 비밀번호는 8자 이상만 인정합니다. 한 명을 빼려면 그 사람만 지우면 됩니다. `ADMIN_PASSWORD`는 '관리자'라는 이름으로 계속 쓸 수 있습니다.
- **로그인**: 비밀번호를 10분 안에 5번 틀리면 그 접속 위치는 30분 동안 막힙니다. 로그인하면 12시간짜리 토큰을 쓰고, 비밀번호를 바꾸면 기존 토큰은 모두 무효가 됩니다.
- **백업**: 매일 새벽 3시(한국 시간)에 Vercel 크론이 `/api/backup`을 불러 자동 백업합니다. 관리자 화면에서 지금 백업, 백업으로 되돌리기, JSON 파일로 전체 바꾸기를 할 수 있고 최근 20개가 남습니다.
- **변경 기록·오류**: 관리자 화면에서 최근 300개 변경 기록과 방문자 화면 오류 최근 50개를 볼 수 있습니다.
- **테스트**: `npm test` (GitHub에 올리면 자동으로 돌아갑니다)
