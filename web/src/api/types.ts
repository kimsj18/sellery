// 화면에서 쓰는 데이터 모양. 표 이름·칸은 docs/미분류실_supabase.sql과 같아요.

export type DealType = 'CONSIGN' | 'CASH' // 위탁, 현매
export type DeliveryType = 'IN' | 'RETURN' // 입고, 반품

/** 소셜 로그인 */
export type SocialProvider = 'kakao' | 'google'
/** 처음 가입한 방법 */
export type LoginProvider = 'email' | SocialProvider

export interface Profile {
  userId: number
  nickname: string
  publisherName: string | null
  /** 카카오는 이메일을 안 받으면 null이에요 */
  email: string | null
  provider: LoginProvider
  /** 고른 배경색 이름 (lib/theme.ts). null이면 기본 셀러리색 */
  bgColor: string | null
}

/** 내 책 목록 한 줄: 책 정보 + 계산한 수량 */
export interface BookSummary {
  bookId: number
  title: string
  author: string | null
  price: number
  /** 표지 사진 주소. 없으면 null */
  coverUrl: string | null
  /** 가장 최근 인쇄. 인쇄 기록이 없으면 null */
  latestPrinting: { edition: number; printingNo: number } | null
  /** 발행부수 = 인쇄 부수 합계 */
  printed: number
  /** 내 재고 = 발행 − 입고 + 반품 − 페어 판매 − 내보내기 */
  stock: number
  /** 서점에 남은 위탁 부수 합계 */
  atShops: number
  /** 현매로 서점에 보낸 부수 합계 */
  cashIn: number
  /** 입고한 적이 있는 서점 수 (위탁·현매) */
  shopCount: number
}

/** 인쇄 한 번의 정보 */
export interface PrintingInput {
  quantity: number
  cost: number | null
  printedOn: string | null
  /** 판형 이름 (A5, 신국판 등). 목록에 없는 크기면 null */
  trimSize: string | null
  /** 판형 가로·세로(mm). 둘 다 있거나 둘 다 null */
  trimWidth: number | null
  trimHeight: number | null
}

/** 책 고치기 화면에서 쓰는 책 하나 */
export interface BookDetail {
  bookId: number
  title: string
  author: string | null
  isbn: string | null
  price: number
  /** 출간일 */
  publishedOn: string | null
  memo: string | null
  /** 표지 사진 주소. 없으면 null */
  coverUrl: string | null
  /** 첫 인쇄(1판 1쇄). 없으면 null */
  firstPrinting: (PrintingInput & { printingId: number }) | null
}

/** 책 등록·고치기 화면에서 받는 값 */
export interface BookInput {
  title: string
  author: string | null
  isbn: string | null
  price: number
  /** 출간일 */
  publishedOn: string | null
  memo: string | null
  /** 첫 인쇄 (1판 1쇄) */
  printing: PrintingInput
}

export interface NewBook extends BookInput {
  /** 표지 사진. 저장할 때 줄여서 올려요 */
  cover: File | null
}

export interface BookUpdate extends BookInput {
  bookId: number
  /** 고칠 인쇄. null이면 1판 1쇄를 새로 만들어요 */
  printingId: number | null
  /** 'keep'이면 그대로, File이면 바꾸기, null이면 빼기 */
  cover: File | null | 'keep'
}

export interface Shop {
  shopId: number
  name: string
  dealType: DealType
  supplyRate: number | null
  /** 보통 세금계산서를 발행하는지 (입고하기 기본값) */
  taxInvoice: boolean
  phone: string | null
  memo: string | null
}

export interface NewShop {
  name: string
  dealType: DealType
  supplyRate: number | null
  taxInvoice: boolean
  phone: string | null
  memo: string | null
}

/** 서점 × 품목 수량 (v_shop_stock). 남은 수량 = 위탁 입고 − 반품 − 정산 판매 */
export interface ShopStock {
  shopId: number
  shopName: string
  bookId: number | null
  goodsId: number | null
  itemName: string
  consignIn: number
  cashIn: number
  returned: number
  /** 위탁 정산 권수 */
  settled: number
  /** 위탁 판매중 = 위탁 입고 − 반품 − 위탁 정산 */
  remaining: number
  /** 현매 정산 권수 (현매 입고 − 이것 = 아직 정산 안 한 현매) */
  cashSettled: number
}

/** 입고 기록을 책이나 서점으로 좁혀 볼 때 */
export interface DeliveryFilter {
  bookId?: number
  shopId?: number
}

export interface Delivery {
  deliveryId: number
  shopId: number
  shopName: string
  bookId: number | null
  goodsId: number | null
  itemName: string
  deliveryType: DeliveryType
  dealType: DealType
  deliveredOn: string
  quantity: number
  /** 같이 보낸 샘플(입고만). 내 재고에서만 빠져요. */
  sampleQuantity: number
  /** 입고할 때 서점 공급률을 그대로 저장해요. */
  supplyRate: number | null
  taxInvoice: boolean
  /** 정가 (공급가 계산용). 모르면 null */
  price: number | null
  paidOn: string | null
  memo: string | null
}

/** 입고하기 화면 한 번 = 여러 책. 저장할 때 책마다 한 줄로 나눠요. */
export interface NewDelivery {
  shopId: number
  deliveryType: DeliveryType
  dealType: DealType
  deliveredOn: string
  supplyRate: number | null
  taxInvoice: boolean
  memo: string | null
  items: { bookId: number; quantity: number; sampleQuantity: number }[]
}

/** 입고·반품 한 줄 고치기 */
export interface DeliveryUpdate {
  deliveryId: number
  shopId: number
  bookId: number
  deliveryType: DeliveryType
  dealType: DealType
  deliveredOn: string
  quantity: number
  sampleQuantity: number
  supplyRate: number | null
  taxInvoice: boolean
  memo: string | null
}

// ---------- 정산 ----------
// 위탁으로 넣은 서점에서 돈이 들어오면 적어요. 정산한 권수만큼 서점에 남은 수량(v_shop_stock)이 줄어요.

/** 정산 한 줄 = 서점 × 책 하나 */
export interface Settlement {
  settlementId: number
  shopId: number
  bookId: number | null
  goodsId: number | null
  itemName: string
  /** 위탁 정산(팔린 권수) / 현매 정산(서점이 산 책값) */
  dealType: DealType
  /** 이번 정산이 덮는 기간 (지난 정산 다음 날 ~ 받은 날) */
  periodStart: string
  periodEnd: string
  soldQuantity: number
  /** 이 책 몫으로 받은 금액 */
  amount: number
  /** 받은 날. 없으면 아직 안 받음 */
  paidOn: string | null
  memo: string | null
  /** 한 번에 저장한 줄들은 이 시각이 같아요 (정산 한 번으로 묶어 보여 줘요) */
  createdAt: string
}

/** 정산하기 화면 한 번 = 여러 책. 저장할 때 책마다 한 줄로 나눠요. */
export interface NewSettlement {
  shopId: number
  paidOn: string
  periodStart: string
  items: { bookId: number; dealType: DealType; soldQuantity: number; amount: number }[]
}

// ---------- 굿즈 ----------
// 화면에서는 사진·이름·가격만 받아요. (goods 표의 수량·제작비·메모 칸은 비워 둬요)

export interface Goods {
  goodsId: number
  name: string
  price: number
  /** 카테고리(예: 엽서). 같은 이름끼리 목록에서 묶어요. 없으면 null */
  category: string | null
  /** 만든 수량 */
  made: number
  /** 사진 주소. 없으면 null */
  photoUrl: string | null
  /** 내 재고. 목록에서만 채워요 */
  stock?: number
}

export interface GoodsInput {
  name: string
  price: number
  category: string | null
  made: number
}

export interface NewGoods extends GoodsInput {
  photo: File | null
}

export interface GoodsUpdate extends GoodsInput {
  goodsId: number
  /** 'keep'이면 사진을 안 건드려요. File은 새 사진, null은 사진 빼기 */
  photo: File | null | 'keep'
}

// ---------- 페어 ----------

/** 페어 목록 한 줄 */
export interface Fair {
  fairId: number
  name: string
  /** "YYYY-MM-DD" */
  startOn: string
  /** 하루짜리면 null */
  endOn: string | null
  place: string | null
  /** 팀으로 나가면 팀 ID, 혼자면 null */
  teamId: number | null
  teamName: string | null
  /** 가져가는 책·굿즈 가짓수 */
  itemCount: number
  /** 이 페어에서 받는 결제 방법 (판매 등록할 때 이 중에서 골라요). 비어 있으면 결제 방법 없이 등록 */
  paymentMethods: PaymentMethod[]
}

export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER'

export type FairItemKind = 'book' | 'goods'

/** 페어에 가져가는 책·굿즈 한 줄 */
export interface FairItem {
  kind: FairItemKind
  /** fair_book_id 또는 fair_goods_id */
  itemId: number
  /** book_id 또는 goods_id */
  refId: number
  name: string
  photoUrl: string | null
  /** 굿즈 카테고리(예: 엽서). 책·카테고리 없는 굿즈는 null */
  category: string | null
  /** 주인(가입자 ID). 팀을 나간 사람의 책처럼 볼 수 없으면 null */
  ownerUserId: number | null
  ownerNickname: string
  /** 팔려고 가져간 수량 (샘플은 빼고). 남은 수 = brought − sold − gift */
  brought: number
  sold: number
  /** 증정(0원으로 나눠 준) 수량 */
  gift: number
  /** 팔지 않는 샘플 수 (책은 샘플북 권수, 굿즈는 전시용 개수). 내 재고에서 빠져요 */
  sample: number
  unitPrice: number
}

/**
 * 페어 "사면 증정": 이 책·굿즈를 1개 살 때마다 저 책·굿즈를 quantity개 줘요. 한 품목에 여러 개 붙일 수 있어요.
 * 판매 화면에서 담을 때 증정 줄을 같이 담아요.
 */
export interface FairGiftRule {
  ruleId: number
  /** 사는 것 (fair_book_id / fair_goods_id) */
  kind: FairItemKind
  itemId: number
  /** 주는 것 */
  giftKind: FairItemKind
  giftItemId: number
  /** 1개 살 때마다 주는 개수 */
  quantity: number
}

export interface FairDetail extends Fair {
  memo: string | null
  /**
   * 내가 이 페어의 팀장인지 (팀 페어는 그 팀의 팀장, 혼자 페어는 만든 사람).
   * 팀장만 페어 정보를 고치고 지우고, 팀원이 넣은 책·굿즈도 고쳐요. (DB가 막아요)
   */
  canManage: boolean
  items: FairItem[]
  /** 사면 증정 설정 */
  giftRules: FairGiftRule[]
  /** 판매 등록 건수 */
  saleCount: number
}

export interface FairInput {
  name: string
  startOn: string
  endOn: string | null
  place: string | null
  paymentMethods: PaymentMethod[]
}

export interface NewFair extends FairInput {
  /** 팀으로 나가면 팀 ID, 혼자면 null. 만든 뒤에는 바꾸지 않아요 */
  teamId: number | null
}

/** 책·굿즈 고르기 화면에서 저장할 것 (내 것, 또는 팀장이 고치는 팀원 것) */
export interface FairItemsSave {
  fairId: number
  /** 팀장이 팀원 것을 고칠 때 그 팀원(가입자 ID). 내 것이면 null */
  ownerUserId: number | null
  /** 넣거나 고칠 것. 페어에 이미 있으면 itemId(fair_book_id / fair_goods_id)가 있고 수량·샘플·판매가만 고쳐요 */
  upsert: { kind: FairItemKind; refId: number; itemId: number | null; brought: number; sample: number; unitPrice: number }[]
  /** 뺄 것 (fair_book_id / fair_goods_id) */
  remove: { kind: FairItemKind; itemId: number }[]
  /** 그 사람의 사면 증정 설정 전체 (book_id / goods_id로). 안 바꿨으면 null */
  gifts: { kind: FairItemKind; refId: number; giftKind: FairItemKind; giftRefId: number; quantity: number }[] | null
}

/** 판매 한 번에 든 품목 한 줄 */
export interface FairSaleLine {
  kind: FairItemKind
  /** fair_book_id 또는 fair_goods_id */
  itemId: number
  name: string
  quantity: number
  /** 그때 판매가. 증정이면 0 */
  unitPrice: number
  /** 증정(0원) */
  gift: boolean
}

/** 판매 등록 한 번 */
export interface FairSale {
  saleId: number
  /** 등록한 시각 (timestamptz) */
  soldAt: string
  paymentMethod: PaymentMethod | null
  /** 등록한 사람. 탈퇴했으면 null */
  sellerUserId: number | null
  sellerNickname: string
  lines: FairSaleLine[]
  amount: number
}

export interface NewFairSale {
  fairId: number
  /** 판 것이 있을 때만. 증정만이면 null */
  paymentMethod: PaymentMethod | null
  items: { kind: FairItemKind; itemId: number; quantity: number; gift: boolean }[]
}

// ---------- 팀 (DB에서는 studios = 작업실) ----------

export type TeamRole = 'OWNER' | 'MEMBER' // 팀장, 팀원

/** 내 팀 목록 한 줄 */
export interface Team {
  teamId: number
  name: string
  memo: string | null
  memberCount: number
  /** 팀장의 가입자 ID. 내 profile.userId와 같으면 내가 팀장이에요 */
  ownerUserId: number | null
}

export interface TeamMember {
  /** studio_member_id. 빼기·나가기에 써요 */
  memberId: number
  userId: number
  nickname: string
  publisherName: string | null
  role: TeamRole
  joinedAt: string
}

/** 팀 화면: 팀 정보 + 팀원 (팀장이 맨 위) */
export interface TeamDetail extends Team {
  members: TeamMember[]
}

export interface TeamInput {
  name: string
  memo: string | null
}

/** 팀장이 보낸 초대 (상대가 아직 수락·거절 안 함) */
export interface TeamInvite {
  inviteId: number
  email: string
  createdAt: string
}

/** 나에게 온 초대 */
export interface ReceivedInvite {
  inviteId: number
  teamId: number
  teamName: string
  /** 보낸 사람 닉네임 */
  invitedBy: string
  memberCount: number
  createdAt: string
}
