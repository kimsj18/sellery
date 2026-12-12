import type { FairItem, FairItemKind } from '../../api/types'

// 가져오기 화면(BringPage·BringGroup·GiftPicks)이 같이 쓰는 줄 모양

/** 고르기 화면의 한 줄 */
export interface PickRow {
  key: string
  kind: FairItemKind
  refId: number
  name: string
  /** 굿즈 카테고리(예: 엽서). 책은 null */
  category: string | null
  photoUrl: string | null
  /** 책은 내 재고, 굿즈는 null(수량을 안 세요) */
  stock: number | null
  /** 이 페어에 이미 넣은 줄 */
  existing: FairItem | null
  checked: boolean
  brought: number
  /** 샘플 수 (책은 샘플북 권수, 굿즈는 전시용 개수). "샘플북도 가져감"·"샘플도 가져감"을 켰을 때만 저장해요 */
  sample: number
  price: string
  /** 사면 증정: 같이 주는 줄(다른 줄의 key)과 1개당 개수 */
  gifts: GiftPick[]
}

export interface GiftPick {
  target: string
  quantity: number
}

/** 이 페어에서 이미 판 것 + 증정한 것 (이보다 적게 가져갈 수 없고, 있으면 뺄 수 없어요) */
export const usedOf = (row: PickRow) => (row.existing?.sold ?? 0) + (row.existing?.gift ?? 0)
