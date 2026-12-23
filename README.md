# 사람임

직장인 단톡방에 AI 셋, 사람 하나. 질문 3개를 던지고 사람을 찾는 모바일 웹 게임.

- 주소: https://gstar1245.github.io/saram-im/ (배포 후)
- 내부 테스트 중. 검색 노출은 막았지만(`noindex`) 주소를 아는 사람은 누구나 들어올 수 있다.

## 한 판의 흐름

1. 사람 찾기: 넷의 답을 보고 사람을 고른다.
2. 정체 공개
3. 숨기: 다른 단톡방의 AI 답 사이에 내 답 3개를 쓴다.
4. 링크 보내기: 받은 사람이 나를 찾는다. 다시 1번.

서버가 없다. 숨은 사람의 답은 링크 안에 들어간다(암호화 아님).

## 실행

```powershell
npm install
npm run dev     # http://localhost:5174
npm test        # 규칙, 링크, 데이터 검증 10개
```

## 배포

```powershell
npm run build   # 테스트를 통과해야 docs/ 가 새로 만들어진다
git add .
git commit -m "변경 내용"
git push
```

GitHub Pages가 `main` 브랜치의 `docs/` 폴더를 연다. 저장소 Settings → Pages에서 한 번만 `main` / `/docs`로 지정한다.

## 구조

```
saram-im/
├── data/rooms.json    방 10개 (질문 3개 + AI 답변)
├── data/humans.json   링크 없이 들어온 사람에게 낼 문제 (처음엔 비어 있음)
├── src/game.js        게임 규칙, 링크 인코딩, 입력 검사
├── src/personas.js    AI 시스템 프롬프트 3종
├── src/App.jsx        화면
├── scripts/           데이터 추가 도구
├── tests/
└── docs/              빌드 결과 (직접 수정하지 않음)
```

## 사람 답변 모으기

받은 링크를 넣으면 내용을 보여주고 `humans.json`에 추가한다. 쓴 사람의 동의를 받고 넣을 것.
빌드해서 푸시하면 링크 없이 들어온 사람에게도 "사람 찾기"가 열린다.

```powershell
npm run add-human -- "받은 링크 전체"
```

## AI 답변 늘리기 (나중에 로컬 LLM 연결 시)

```powershell
$env:LLM_BASE_URL="http://localhost:1234/v1"   # LM Studio. 생략하면 Ollama
$env:LLM_MODEL="모델명"
npm run generate
```

방마다 AI 답변이 3세트씩 늘어나고, 게임은 그중 3개를 무작위로 쓴다. 결과를 훑어보고 어색한 답은 지운다.

## 아직 없는 것

"내 답에 몇 명이 속았는지" 집계와 모르는 사람끼리의 자동 매칭. 둘 다 서버가 필요하다.
