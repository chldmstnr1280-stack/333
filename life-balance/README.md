# LIFE BALANCE — 개인 생활 운영 웹앱

월별 일정, 근무·급여, 수입·지출, 저축, 컨디션을 하나의 캘린더에서 관리하는 모바일 퍼스트 PWA.

## 실행

```bash
cd life-balance
npm install
npm run dev       # 개발 서버
npm run build     # 타입체크 + dist/ 빌드
npm run preview   # 빌드 결과 미리보기
```

`dist/`는 상대 경로(`base: './'`)로 빌드되므로 어떤 정적 호스팅 하위 경로에서도 동작합니다.
아이폰: Safari로 접속 → 공유 → **홈 화면에 추가**.

## 구성

| 경로 | 내용 |
|---|---|
| `src/data/types.ts` | 데이터 모델 (모든 레코드에 `id`, `updatedAt` → 향후 동기화 시 last-write-wins 병합) |
| `src/data/db.ts` | IndexedDB 어댑터 (Supabase 어댑터로 교체·추가 가능한 경계) |
| `src/data/store.ts` | 메모리 상태 + IndexedDB write-through, 고정지출 자동 등록 |
| `src/lib/calc.ts` | 급여 계산, 주휴·펀치인 예상, 현금흐름, 리포트, 컨디션 분석, 시뮬레이션 |
| `src/screens/*` | 홈·캘린더·자산·컨디션·리포트/시뮬레이션·설정 |
| `public/sw.js` | 오프라인용 서비스 워커 (앱 셸 캐시) |

## 중복 집계 방지 규칙

- **예상 근무수입**(근무별 일급, 주휴수당, 펀치인)은 거래로 저장하지 않고 근무 기록에서 계산합니다.
- 실제 입금은 `Transaction(income, actual)`으로 기록하며 `settles`에 정산한 예상 항목 키를 담습니다.
  정산된 예상 항목은 예정 수입에서 빠지므로 예상액과 실제 입금이 두 번 더해지지 않습니다.
- 저축은 `type: 'transfer'`로 기록되어 소비 지출에 포함되지 않고 보유 현금 ↔ 저축 목표 사이 이동으로만 계산됩니다.

## 개인정보

모든 데이터는 기기 내 IndexedDB에만 저장되며 외부로 전송하지 않습니다(외부 폰트·CDN·분석 도구 없음). JSON 백업/복원, CSV 내보내기를 제공합니다.
