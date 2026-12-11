# 모아(MOA) 커뮤니티 게시판

HTML, CSS, JavaScript와 jQuery를 활용한 프론트엔드 게시판 프로젝트입니다.

## 실행 방법
1. 압축을 해제합니다.
2. `index.html`을 브라우저에서 엽니다.
3. JSON `fetch` 기능을 정상적으로 확인하려면 VS Code의 Live Server 또는 GitHub Pages로 실행하는 것을 권장합니다.
4. 브라우저 개발자 도구의 Application > Local Storage에서 `moa-community-posts-v1` 항목을 확인할 수 있습니다.

## 주요 기능
- 게시글 작성, 수정, 삭제
- 게시글 상세 보기 및 조회수 증가
- 댓글 작성 및 삭제
- 제목·내용·작성자 검색
- 게시판 분류 및 정렬, 페이지 이동
- LocalStorage를 이용한 데이터 유지
- Chart.js 도넛 차트 통계
- `fetch()`로 `posts.json` 샘플 데이터 조회
- 로딩, 성공, 실패, 검색 결과 없음 상태 표시
- jQuery 이벤트 위임, DOM 조작, 애니메이션 및 체이닝

## 과제 요구사항 대응

### 필수 항목
- HTML·CSS·JavaScript 핵심 기능: 게시글 CRUD, 검색·분류, 댓글·상세 보기 등
- jQuery: 이벤트 처리와 DOM 조작에 사용
- GitHub 관리·배포: GitHub 저장소 생성, 의미 있는 커밋 3회 이상, GitHub Pages 설정은 제출자가 직접 진행해야 합니다.

### 선택 항목
- 외부 라이브러리: Chart.js로 게시판 분류별 통계 차트를 실제 렌더링
- 비동기 통신·API 연동: fetch로 별도 `posts.json`을 요청하고 결과를 게시판에 표시
- 상태 안내: 로딩, 성공, 요청 실패, 검색 결과 없음 상태 구분
- jQuery 확장: 메뉴 스크롤 애니메이션 및 체이닝

## 데이터 저장 안내
이 프로젝트는 프론트엔드 과제용으로 LocalStorage를 사용합니다. 같은 브라우저와 기기에서 데이터가 유지되며, 여러 사용자가 공유하는 서버 데이터베이스는 아닙니다. 실제 다중 사용자 게시판으로 운영하려면 별도 백엔드와 데이터베이스가 필요합니다.

## GitHub 커밋 예시
1. `Initial layout and responsive styling`
2. `Add post CRUD, search and category filters`
3. `Add comments, fetch loading states and Chart.js statistics`

## 배포
GitHub 저장소에 파일을 업로드한 뒤 Settings → Pages → Deploy from a branch → `main` / `/ (root)`를 선택합니다. 생성된 GitHub Pages 주소에서 게시글 작성·수정·삭제·댓글·차트를 확인하세요.
