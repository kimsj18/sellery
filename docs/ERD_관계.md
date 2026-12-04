# 미분류실 1차 ERD 관계

> 이전 초안이에요. 지금 기준은 [`미분류실_설계정리.md`](./미분류실_설계정리.md)와 [`미분류실_기본.sql`](./미분류실_기본.sql)이에요.

SQL: [`미분류실_1차.sql`](./미분류실_1차.sql) (MySQL 8)

1차 범위는 가입자, 책·굿즈, 제작 이력, 서점, 입고·반품, 위탁 정산, 직접 판매·증정, 북페어, 작업실이에요.

- **장부의 주인은 가입자 개인이에요.** 내가 출판한 책, 내 서점 입고와 정산, 내 재고를 내가 관리해요.
- **작업실은 페어·마켓 같은 행사에 같이 나가는 사람들의 모임이에요.** 같이 나간 페어는 작업실이 가지고, 멤버 모두가 봐요.
  - 같이 나간 페어의 비용은 나누지 않고 전체 금액만 기록해요.
  - 멤버별로는 각자 책의 판매액만 보여 줘요. 멤버끼리 돈을 주고받는 정산은 서비스 밖에서 해요.
- **서점은 서비스를 쓰지 않아요.** 제작자가 입고를 정리하려고 등록하는 데이터예요.
- 게시판·채팅(2차)은 `users`에 붙여요.

## 테이블

**개인 장부**

| 테이블 | 이름 | 무엇을 담나 | 부모 |
|---|---|---|---|
| `users` | 가입자 | 제작자 계정, 닉네임, 출판사·레이블 이름 | - |
| `items` | 품목 | 책·굿즈, 정가 | users |
| `item_printings` | 제작 이력 | 판·쇄(굿즈는 제작 차수)별 찍은 수 | items |
| `shops` | 서점 | 서점 정보, 기본 공급률, 기본 거래 방식, 정산 주기 | users |
| `deliveries` | 입고·반품 | 서점에 한 번 보낸(또는 돌려받은) 단위 | shops |
| `delivery_items` | 입고 항목 | 그때 보낸 품목별 부수, 적용 공급률 | deliveries, items |
| `settlements` | 정산 | 서점 정산서 한 장(기간, 입금일) | shops |
| `settlement_items` | 정산 항목 | 정산서에 적힌 품목별 판매 부수·금액 | settlements, items |
| `stock_outs` | 작업실 출고 | 직접 판매·증정·파손 한 건(날짜, 경로, 받는 사람) | users |
| `stock_out_items` | 출고 항목 | 품목별 수량, 판매가 | stock_outs, items |

**페어와 작업실**

| 테이블 | 이름 | 무엇을 담나 | 부모 |
|---|---|---|---|
| `studios` | 작업실 | 행사에 같이 나가는 모임. 부스 이름 | - |
| `studio_members` | 작업실 멤버 | 누가 어느 작업실에 있는지, 역할(관리자/멤버) | studios, users |
| `fairs` | 북페어·마켓 | 행사 정보, 부스에서 받은 금액(카드·현금·이체) | users **또는** studios |
| `fair_costs` | 페어 비용 | 참가비·부스비·교통비(나누지 않은 전체 금액) | fairs |
| `fair_items` | 페어 품목 | 가져간 수량, 판매 수량, 판매가. 같이 나간 페어엔 여러 멤버의 책이 섞여요 | fairs, items |

## 관계도

```mermaid
erDiagram
    users ||--o{ items : "내 책·굿즈"
    users ||--o{ shops : "내 서점"
    users ||--o{ stock_outs : "직접 판매·증정"
    items ||--o{ item_printings : "판·쇄"
    shops ||--o{ deliveries : "입고·반품"
    deliveries ||--|{ delivery_items : "보낸 품목"
    items ||--o{ delivery_items : "입고된 곳"
    item_printings |o--o{ delivery_items : "보낸 쇄"
    shops ||--o{ settlements : "정산서"
    settlements ||--|{ settlement_items : "정산 품목"
    items ||--o{ settlement_items : "정산된 곳"
    stock_outs ||--|{ stock_out_items : "출고 품목"
    items ||--o{ stock_out_items : "출고됨"
    users ||--o{ studio_members : "소속"
    studios ||--|{ studio_members : "멤버"
    users |o--o{ fairs : "혼자 나간 페어"
    studios |o--o{ fairs : "같이 나간 페어"
    fairs ||--o{ fair_costs : "비용"
    fairs ||--o{ fair_items : "가져간 품목"
    items ||--o{ fair_items : "페어 판매"
```

같이 나간 페어를 누가 기록했는지(`fairs.created_by` → `users`)는 그림이 복잡해지지 않게 관계도에서 뺐어요. 아래 표에는 들어 있어요.

## 관계 상세

| 부모 | 자식 | 관계 | 연결 컬럼 | 부모를 지우면 |
|---|---|---|---|---|
| users | items | 1:N | `user_id` | 막힘 |
| users | shops | 1:N | `user_id` | 막힘 |
| users | stock_outs | 1:N | `user_id` | 막힘 |
| items | item_printings | 1:N | `item_id` | 같이 삭제 |
| shops | deliveries | 1:N | `shop_id` | 막힘 |
| deliveries | delivery_items | 1:N | `delivery_id` | 같이 삭제 |
| items | delivery_items | 1:N | `item_id` | 막힘 |
| item_printings | delivery_items | 1:N (선택) | `printing_id` | 쇄만 비움 |
| shops | settlements | 1:N | `shop_id` | 막힘 |
| settlements | settlement_items | 1:N | `settlement_id` | 같이 삭제 |
| items | settlement_items | 1:N | `item_id` | 막힘 |
| stock_outs | stock_out_items | 1:N | `stock_out_id` | 같이 삭제 |
| items | stock_out_items | 1:N | `item_id` | 막힘 |
| studios | studio_members | 1:N | `studio_id` | 같이 삭제 |
| users | studio_members | 1:N | `user_id` | 같이 삭제 |
| users | fairs | 1:N (혼자 나간 페어) | `user_id` | 막힘 |
| studios | fairs | 1:N (같이 나간 페어) | `studio_id` | 막힘 |
| users | fairs | 1:N (선택) | `created_by` | 작성자만 비움 |
| fairs | fair_costs | 1:N | `fair_id` | 같이 삭제 |
| fairs | fair_items | 1:N | `fair_id` | 같이 삭제 |
| items | fair_items | 1:N | `item_id` | 막힘 |

페어는 `user_id`와 `studio_id` 중 **딱 하나만** 채워요. CHECK 제약(`CK_fairs_owner`)으로 막아 뒀어요.

기록이 남은 가입자, 품목, 서점, 작업실은 지울 수 없어요. 품목과 서점은 `is_archived`로 목록에서 숨겨요(절판, 거래 종료). 탈퇴는 앱에서 개인 장부를 정리한 뒤 처리해요.

작업실 멤버가 탈퇴하면 멤버에서 빠지고, 같이 나간 페어 기록은 그대로 남아요(작성자만 비워져요). 다만 그 페어에 그 사람 책의 판매 기록이 있으면 품목이 남아 있어야 하므로, 앱에서 정리 방법을 안내해야 해요.

## 설계 포인트

- **개인 장부가 기본이에요.** 책, 서점, 입고, 정산, 직접 판매는 모두 가입자 한 명의 것이에요.
- **작업실은 행사용이에요.**
  - 사람과 작업실은 N:M이에요. 한 사람이 여러 작업실에 들어갈 수 있어요.
  - 역할은 관리자(멤버 관리)와 멤버(같이 나간 페어 기록) 두 가지예요.
- **페어는 두 종류예요.**
  - 혼자 나간 페어: `user_id`를 채워요. 나만 봐요.
  - 같이 나간 페어: `studio_id`를 채워요. 작업실 멤버 모두가 봐요.
- **같이 나간 페어의 책은 각자 것이에요.** `fair_items.item_id` → `items.user_id`로 누구 책인지 알 수 있어요. 그래서 판매 수량은 각자의 작업실 재고에서 빠지고, 판매액도 각자 것으로 계산돼요.
- **같이 나간 페어에 넣을 수 있는 책**은 그 작업실 멤버의 책이어야 해요. DB로는 막기 어려워서 앱에서 확인해요.
- **서점 ↔ 품목은 N:M이에요.** 한 서점에 여러 책을, 한 책을 여러 서점에 보내요. `delivery_items`가 둘을 이어 줘요.
- **입고는 두 단계예요.** `deliveries`(언제, 어느 서점에, 위탁/현매) 아래에 `delivery_items`(어떤 품목을 몇 부)가 붙어요.
- **공급률은 입고 항목마다 저장해요.** 서점 기본 공급률이 자동으로 채워지고, 다르면 고쳐 적어요.
- **위탁과 현매**
  - 위탁: 팔린 만큼 `settlements`로 정산받아요. `paid_on`이 비어 있으면 입금 대기예요.
  - 현매: 입고가 곧 판매예요. 입금 여부는 `deliveries.paid_on`으로 봐요.
- **반품**은 `delivery_type = 'RETURN'`인 입고 기록이에요. 수량은 양수로 적어요.
- **샘플북**은 입고 항목에 `is_sample = 1`로 적어요. 판매 재고에서는 빠지고, 작업실 재고에서는 나간 것으로 셈해요.
- **직접 판매·증정**은 `stock_outs`로 기록해요. 종류는 직접 판매(SALE), 증정·홍보(GIFT), 파손·분실(LOSS), 기타(ETC)예요.
- **판·쇄**: 책은 판과 쇄(1판 1쇄), 굿즈는 판을 1로 고정하고 쇄 자리에 제작 차수를 적어요.

## 계산식 (저장하지 않고 조회할 때 계산)

| 값 | 계산 |
|---|---|
| 서점에 남은 부수 (서점 × 품목) | 판매용 입고 − 반품 − 현매 판매 − 위탁 정산 판매 |
| 작업실 재고 (품목) | 제작 합계 − 서점 입고(샘플 포함) + 반품 − 페어 판매(혼자·같이 모두) − 작업실 출고 |
| 현매 금액 | `delivery_items.amount`, 비어 있으면 부수 × 정가 × 공급률 |
| 입금 대기 | 입금일 없는 정산 금액 + 입금일 없는 현매 금액 |
| 내 페어 판매액 | 내 책의 `fair_items` 판매 수량 × 판매가 합계(혼자·같이 모두) |
| 같이 나간 페어의 멤버별 판매액 | 그 페어의 `fair_items`를 책 주인별로 묶은 판매 수량 × 판매가 |
| 페어 순수익 (부스 전체) | 카드 + 현금 + 이체 − 비용 합계 − 카드 금액 × 카드 수수료율 |
| 직접 판매 매출 | 직접 판매(SALE) 출고 항목의 수량 × 판매가 합계 |

페어 순수익은 부스 전체 기준이에요. 같이 나간 페어는 비용을 나누지 않으니, 개인 순수익은 혼자 나간 페어에서만 나와요. 같이 나간 페어는 개인별로 판매액만 보여요.

페어에 가져갔다가 안 팔린 건 작업실로 돌아온 것으로 봐요.

## 2차에 붙일 것

게시판·채팅은 제작자끼리 쓰는 커뮤니티라서 모두 `users`에 붙어요. 예: `posts`, `comments`, `chat_rooms`, `chat_members`, `chat_messages`. 작업실 멤버끼리 쓰는 채팅방이 필요하면 `chat_rooms`에 `studio_id`를 두면 돼요.

## 정해 둔 기본값 (바꿀 수 있음)

- **멤버 추가**: 1차에서는 관리자가 이미 가입한 사람을 이메일이나 닉네임으로 찾아 바로 넣어요. 초대 링크나 수락 절차가 필요하면 `studio_invites` 테이블을 추가하면 돼요.
- **페어 품목 입력**: 같이 나간 페어에서는 멤버 누구나 모든 멤버의 판매 수량을 적을 수 있어요. 각자 자기 책만 적게 하려면 앱에서 권한을 나누면 돼요.
