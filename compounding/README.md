# 복리의 마법 (MVP)

오늘의 작은 선택이 내일의 풍요가 됩니다. 돈·시간·에너지를 어디에 쓰는지 돌아보고, 여섯 가지 삶의 가치가 쌓이는 과정을 정원으로 보여주는 라이프 밸런스 앱.

```bash
npm install
npm run dev     # 개발 서버
npm run build   # dist/ (상대 경로 빌드)
```

## MVP 범위

| 기능 | 파일 |
|---|---|
| 가치관 온보딩 (우선순위·부족한 것·살고 싶은 삶·줄이고 싶은 것·지키고 싶은 행복) | `src/screens/Onboarding.tsx` |
| 여섯 가지 가치 영역, 빠른 기록 문구 | `src/lib/values.ts` |
| 오늘의 가치 기록 (30초, 금액·시간 선택 입력) + 정원 성장 연출 | `src/screens/RecordSheet.tsx` |
| 복리의 정원 (영역별 식물 6단계, 시들지 않음) | `src/components/Plant.tsx`, `Garden.tsx` |
| 가치 있는 선택 체크리스트 (비용·1년 비용·판단 질문·고려 사항·결정 기록) | `src/screens/Choice.tsx` |
| 주간·월간 리포트, 우선순위 vs 실제, 행복했던 순간, 미래 가치 계산 | `src/screens/Report.tsx` |
| 마이페이지 (가치관, 알림 설정, 프리미엄 안내, 백업·복원·삭제) | `src/screens/My.tsx` |

## 토스 미니앱(앱인토스) 이전 시

- 웹뷰 기반 React 앱이라 앱인토스 WebView 프로젝트에 화면을 그대로 옮길 수 있습니다.
- 저장소는 `src/lib/store.ts`의 `storage` 어댑터 한 곳만 SDK 저장소로 바꾸면 됩니다.
- 알림 발송, 로그인(사용자별 데이터 동기화), 결제(프리미엄)는 앱인토스 SDK 연동이 필요합니다. 현재는 설정값만 저장합니다.
