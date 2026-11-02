# 시장 분석(`/market`) 디자인 점검

- 2026-11-02 사용자 요청: 「시장 분석부터」 디자인 점검. 명세는 `docs/design/market.md`.
- designer agent ID: `a61daad67719a54a6` (2026-11-02 새로 호출). 이 작업 안의 재요청은 이 ID로 SendMessage한다.
- 입력: 메인 세션이 개발 서버(로그인 상태, 데이터 기준 2026-10-30)에서 관찰한 8개 사실과 스크린샷 6장(1024px·1280px 에뮬레이션·375px). 설계자는 스크린샷을 직접 열어 봤다고 보고했다.
- 메인 세션 대조(2026-11-02): `marketService.server.ts` 136행 `change = prevRank - item.rank`(순위 변동), `isNew`는 서비스·DTO에만 있고 `src/components`에서 쓰지 않음, `capSortedTable.tsx`의 `DollarSign` 아이콘과 56행 `index === 19` 점선, `marketTrendTable.tsx` 로컬 `formatPercent`, `treeMapChart.tsx` `colors: ['#fff']`, `usTreeMap.tsx` hex 색, `ui/card.tsx` `rounded-xl`을 grep으로 확인했다.
- 결정 대기: 명세 7절 1~4.
