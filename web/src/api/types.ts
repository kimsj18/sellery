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
}

/** 내 책 목록 한 줄: 책 정보 + 계산한 수량 */
export interface BookSummary {
  bookId: number
  title: string
  author: string | null
  price: number
  /** 가장 최근 인쇄. 인쇄 기록이 없으면 null */
  latestPrinting: { edition: number; printingNo: number } | null
  /** 발행부수 = 인쇄 부수 합계 */
  printed: number
  /** 내 재고 = 발행 − 입고 + 반품 − 페어 판매 − 내보내기 */
  stock: number
  /** 서점에 남은 위탁 부수 합계 */
  atShops: number
  /** 위탁 부수가 남아 있는 서점 수 */
  shopCount: number
}

export interface NewBook {
  title: string
  author: string | null
  isbn: string | null
  price: number
  publishedOn: string | null
  memo: string | null
  /** 첫 인쇄 (1판 1쇄) */
  printing: {
    quantity: number
    cost: number | null
    printedOn: string | null
    trimSize: string | null
  }
}

export interface Shop {
  shopId: number
  name: string
  dealType: DealType
  supplyRate: number | null
  phone: string | null
  memo: string | null
}

export interface NewShop {
  name: string
  dealType: DealType
  supplyRate: number | null
  phone: string | null
  memo: string | null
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
  supplyRate: number | null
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
  memo: string | null
  items: { bookId: number; quantity: number }[]
}
