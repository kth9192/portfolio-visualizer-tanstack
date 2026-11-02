# 포트폴리오 목록·상세(`/portfolio`, `/portfolio/$id`) 디자인 점검

- 2026-11-02 사용자 요청: 시장 분석 다음으로 포트폴리오 화면 점검(「추천대로 진행」). 명세는 `docs/design/portfolio.md`.
- designer agent ID: `ae0b7343e1224d4e7` (2026-11-02 새로 호출). 이 작업 안의 재요청은 이 ID로 SendMessage한다.
- 입력: 메인 세션이 개발 서버(로그인 상태, 저장 포트폴리오 1개)에서 관찰한 9개 사실과 스크린샷 6장(목록 395px·1024px, 상세 1024px 3장·375px). 설계자는 스크린샷을 모두 직접 열어 봤다고 보고했다.
- 메인 세션 대조(2026-11-02): `portfolioListItem.tsx` 72행 버튼 묶음 `flex gap-2 ml-4`·50행 `DollarSign`, `$id.tsx` 55행 계열 색 `red-500`(포트폴리오)·`blue-600`·`green-500`, 198행 계열명 `'Portfolio'`, 201행 로딩 중 `{ x: 0, y: 0 }` 점, 49행 툴바 옵션, `riskBubbleCard.tsx` 46~65행 축 범위 = 최소/최대 ± (범위 × 0.5), `backtesting/portfolioMetrics.tsx` 452행 샤프 `toFixed(3)`을 grep으로 확인했다.
- 결정(2026-11-02): 명세 4절 결정 줄에 기록. H1 굵기는 이후 `font-medium` 통일로 결정·반영.
