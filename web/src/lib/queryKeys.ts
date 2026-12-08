// 불러온 데이터를 기억해 두는 이름(TanStack Query). 등록·고치기·지우기를 하면 관련 이름을 새로 불러와요.
// 서로 다른 기능의 hooks가 같이 쓰기 때문에 여기 한곳에 둬요.
export const queryKeys = {
  /** 내 정보 (닉네임, 배경색) */
  me: (authId: string | undefined) => ['me', authId] as const,
  /** 내 책 목록 (재고·서점 수량 포함) */
  books: ['books'] as const,
  /** 책 하나 (고치기 화면) */
  book: (bookId: number) => ['book', bookId] as const,
  /** 입고·반품 목록 (책·서점으로 좁힌 목록도 이 이름 아래라서 같이 새로 불러와요) */
  deliveries: ['deliveries'] as const,
  /** 책이나 서점으로 좁힌 입고 목록 */
  deliveriesOf: (filter: { bookId?: number; shopId?: number }) => ['deliveries', filter] as const,
  /** 현매 입고 (정산 화면). 입고 목록 이름 아래라서 입고를 바꾸면 같이 새로 불러와요 */
  cashDeliveries: (shopId?: number) => ['deliveries', 'cash', shopId ?? 'all'] as const,
  /** 입고 한 줄 전부 (현매 입금을 확인하면 같이 새로 불러와요) */
  deliveryEach: ['delivery'] as const,
  /** 입고 한 줄 (고치기 화면) */
  delivery: (deliveryId: number) => ['delivery', deliveryId] as const,
  /** 내 서점 목록 */
  shops: ['shops'] as const,
  /** 서점 × 품목 수량 (전부) */
  shopStock: ['shop-stock'] as const,
  /** 서점 × 품목 수량 (서점이나 책으로 좁힌 것) */
  shopStockOf: (filter: { bookId?: number; shopId?: number }) => ['shop-stock', filter] as const,
  /** 정산 기록 (서점으로 좁힌 목록도 이 이름 아래라서 같이 새로 불러와요) */
  settlements: ['settlements'] as const,
  /** 서점으로 좁힌 정산 기록 */
  settlementsOf: (filter: { shopId?: number }) => ['settlements', filter] as const,
  /** 내 굿즈 목록 */
  goods: ['goods'] as const,
  /** 굿즈 하나 (고치기 화면) */
  goodsItem: (goodsId: number) => ['goods-item', goodsId] as const,
  /** 내 페어 목록 (혼자 + 내 팀) */
  fairs: ['fairs'] as const,
  /** 페어 하나하나 전부 (정가·닉네임이 바뀌면 같이 새로 불러와요) */
  fairEach: ['fair'] as const,
  /** 페어 하나 (가져가는 책·굿즈 포함) */
  fair: (fairId: number) => ['fair', fairId] as const,
  /** 페어 판매 기록 (페어 이름 아래라서 페어를 새로 부르면 같이 새로 불러와요) */
  fairSales: (fairId: number) => ['fair', fairId, 'sales'] as const,
  /** 내 팀 목록 */
  teams: ['teams'] as const,
  /** 팀 하나하나 전부 (닉네임이 바뀌면 같이 새로 불러와요) */
  teamEach: ['team'] as const,
  /** 팀 하나 (팀원 포함) */
  team: (teamId: number) => ['team', teamId] as const,
  /** 팀장이 보낸 초대 */
  teamInvites: (teamId: number) => ['team-invites', teamId] as const,
  /** 나에게 온 초대 */
  receivedInvites: ['received-invites'] as const,
}
