# 시계 친구

바늘시계와 전자시계를 만나고, 읽고, 맞추고, 생활에 써 보는 특수교육 수업용 웹앱이에요.

- 열기: https://viceom81.github.io/clock-friend/
- 쓰는 법: [사용법.md](사용법.md)
- 만든 까닭과 짜임: [docs/기획안.md](docs/기획안.md)

`index.html` 한 파일이 전부예요. 빌드가 없고, 인터넷에서 따로 불러오는 것도 없어요. 이름·사진 같은 개인정보는 받지 않아요. 그림은 모두 코드로 새로 그렸어요.

정문 상황판의 「에이랩」에서는 이 주소로 연결돼요. 여기 `main`을 고치면 상황판에서 여는 시계 친구도 같이 바뀌어요.

## 고친 뒤 확인하는 법

```bash
node test/logic.test.js            # 시각 계산 시험
node test/ui.pw.js act             # 활동을 끝까지 해 보는 화면 시험(playwright 필요)
node test/ui.pw.js core
node test/ui.pw.js phone
```
