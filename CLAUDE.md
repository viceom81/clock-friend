# CLAUDE.md — 시계 친구

- 저장소 주인은 특수교사이고 개발자가 아니에요. 항상 한국어로, 쉬운 말로 답해요.
- `index.html` 한 파일이 앱 전부예요(빌드 없음). `main`이 그대로 https://viceom81.github.io/clock-friend/ 에 올라가고, 정문 상황판 에이랩(`viceom81/jm-gallery`의 `links.json`)이 이 주소로 연결해요.
- 활동은 `ACTS`(`a1`~`a40`), 목록 차례는 `TABS`, 그림은 `PIC`·`BIGP`예요. 도움은 2 많이 / 1 조금 / 0 혼자예요.
- 바늘 색은 교과서대로 짧은바늘 빨강, 긴바늘 파랑이에요. 바늘은 오른쪽으로만 돌아요.
- 상황판의 격리 창에서도 열려요. 저장(localStorage)이나 바깥 연결이 없어도 돌아가야 해요.
- 학생이 찾거나 고르는 그림은 크고 진하게, 배경은 비워요. 하나부터 시작해 조금씩 늘려요.
- 움직이는 그림을 쓰되 1초에 3번 넘게 깜빡이지 않고 `prefers-reduced-motion`을 지켜요.
- 공개 저장소예요. 학생·교사 이름, 사진, 연락처를 넣지 않아요. 지도서 그림과 글은 옮기지 않아요.
- 고친 뒤 `node test/logic.test.js`와 바꾼 활동의 `node test/ui.pw.js act /tmp/shots '^a4$'`를 돌려요.
