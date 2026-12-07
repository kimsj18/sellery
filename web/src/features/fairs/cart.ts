import type { FairItem } from '../../api/types'

/** 판매 화면 '이번 판매'에 담은 한 줄. 증정이면 0원이에요. */
export interface CartLine {
  item: FairItem
  quantity: number
  gift: boolean
}

export const lineAmount = (l: CartLine) => (l.gift ? 0 : l.quantity * l.item.unitPrice)
