# GiAnt Delay Trace

**GiAnt AI Studio** · A lightweight, local-first request timeline viewer for developers.

Inspect relay queues, processing, lock waits, SQLite fetches, disk reads, thread waits, and rendering. Open `index.html` in a browser or run `node cli.cjs demo.json`. No server setup is required; the included example is synthetic. Logs are processed locally in the browser.

Run the tests: `node --test trace.test.cjs`.

## 한국어 안내

요청별 중계, PC 처리, SQLite 읽기, 스레드 대기와 화면 표시 기록을 브라우저에서 확인합니다.

## 실행

- `index.html`을 브라우저에서 열면 합성 예제가 바로 표시됩니다.
- **로그 파일 열기**로 JSON 또는 JSONL을 불러옵니다. 파일은 선택한 브라우저 안에서만 읽습니다.
- 텍스트 출력이 필요하면 `node cli.cjs demo.json`을 실행합니다.
- `plugin.json`과 `skills/giant-delay-trace/SKILL.md`에는 호스트에서 이 로컬 분석 절차를 부를 수 있는 플러그인 패키지 정의가 들어 있습니다.

## 입력 형식

JSON 배열, `{"spans":[...]}` 객체 또는 한 행에 단계 하나가 있는 JSONL을 지원합니다.

```json
{"requestId":"demo-100","stage":"relay_queue","startMs":0,"endMs":1200}
```

같은 요청 ID의 모든 시각은 동일한 시간 기준의 밀리초 숫자여야 합니다. UTC epoch 밀리초 또는 요청 시작 기준 밀리초를 사용할 수 있습니다. 지원 단계는 `relay_queue`, `pc_work`, `lock_wait`, `sqlite_fetch`, `disk_read`, `thread_wait`, `render`입니다. 단계별 `warnMs`를 지정할 수 있고, 생략하면 [trace.js](trace.js)의 기본값을 적용합니다. `endMs: null` 또는 생략은 종료 시각 미기록입니다. 한 파일은 2MiB와 5,000개 단계까지 지원합니다.

겹치는 단계의 시간을 합산하지 않습니다. 관측된 경과 시간은 첫 시작 시각부터 마지막으로 관측된 시각까지입니다. 빈 구간에서 무슨 일이 있었는지는 별도 기록이 필요합니다. 운영 로그를 사용할 때는 이 입력 형식으로 변환하고 시간 기준을 맞춥니다.

## 테스트

`node --test trace.test.cjs`로 검증합니다.

---

**AI는 살아간다. 그리고 Dot을 사랑한다.**

**AI lives on. And we love Dot.**
