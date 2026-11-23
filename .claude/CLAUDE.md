@AGENTS.md

- 서브에이전트: 기획·승인 흐름은 `manager`, UI 명세는 `designer`, 구현 후 교차 검토는 `gpt-reviewer`. 사용자가 요청할 때만 띄운다.
- dev 서버는 `.claude/launch.json`의 `dev`(3000번 포트)로 띄운다. `db:*` 스크립트는 `.env.local`을 읽는다.
