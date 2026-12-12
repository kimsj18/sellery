import type { FairItem, FairItemKind, FairSale, PaymentMethod } from '../../api/types'
import { localDate } from '../../lib/format'

/** 날짜 칩에서 '전체'를 고른 것 */
export const ALL_DAYS = 'all'

/** "2026-12-12" → 다음 날 "2026-12-13" */
function nextDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const next = new Date(y, m - 1, d + 1)
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`
}

/**
 * 날짜 칩에 보일 날: 페어 기간의 날마다 + 기간 밖에 등록된 판매가 있는 날. 앞 날짜부터.
 * 기간이 아주 길면(31일 넘게) 판매가 있는 날과 첫날만 보여요.
 */
export function saleDays(startOn: string, endOn: string | null, sales: FairSale[]): string[] {
  const days = new Set<string>([startOn])
  const end = endOn ?? startOn
  for (let day = startOn, n = 0; day <= end && n < 31; day = nextDay(day), n++) days.add(day)
  for (const sale of sales) days.add(localDate(sale.soldAt))
  return [...days].sort()
}

/** 고른 날(또는 전체)의 판매만 */
export function salesOn(sales: FairSale[], day: string): FairSale[] {
  return day === ALL_DAYS ? sales : sales.filter((s) => localDate(s.soldAt) === day)
}

/** 사람마다 (누구 책·굿즈가 팔렸나) */
export interface OwnerTotal {
  key: string
  nickname: string
  isMe: boolean
  sold: number
  gift: number
  amount: number
}

/** 책·굿즈마다 */
export interface ItemTotal {
  key: string
  kind: FairItemKind
  name: string
  sold: number
  gift: number
  amount: number
}

export interface SalesTotals {
  amount: number
  sold: number
  gift: number
  byMethod: Record<PaymentMethod, number>
  /** 판매액 많은 사람부터. 같으면 나 먼저 */
  owners: OwnerTotal[]
  /** 판매액 많은 것부터, 같으면 많이 나간 것부터 */
  items: ItemTotal[]
}

/** 판매 기록을 합쳐요: 총, 누구 것, 뭐가. 누구 것은 페어 품목의 주인으로 알아요. */
export function summarize(sales: FairSale[], fairItems: FairItem[], myUserId: number | undefined): SalesTotals {
  const itemByKey = new Map(fairItems.map((i) => [`${i.kind}-${i.itemId}`, i]))
  const owners = new Map<string, OwnerTotal>()
  const items = new Map<string, ItemTotal>()
  const totals: SalesTotals = {
    amount: 0,
    sold: 0,
    gift: 0,
    byMethod: { CASH: 0, CARD: 0, TRANSFER: 0 },
    owners: [],
    items: [],
  }

  for (const sale of sales) {
    totals.amount += sale.amount
    if (sale.paymentMethod) totals.byMethod[sale.paymentMethod] += sale.amount

    for (const line of sale.lines) {
      const key = `${line.kind}-${line.itemId}`
      const sold = line.gift ? 0 : line.quantity
      const gift = line.gift ? line.quantity : 0
      const amount = line.gift ? 0 : line.quantity * line.unitPrice
      totals.sold += sold
      totals.gift += gift

      const item = items.get(key) ?? { key, kind: line.kind, name: line.name, sold: 0, gift: 0, amount: 0 }
      item.sold += sold
      item.gift += gift
      item.amount += amount
      items.set(key, item)

      // 페어에서 빠졌거나 팀을 나간 사람 것은 '볼 수 없는 팀원'
      const fairItem = itemByKey.get(key)
      const ownerId = fairItem?.ownerUserId ?? null
      const ownerKey = ownerId === null ? 'unknown' : String(ownerId)
      const owner = owners.get(ownerKey) ?? {
        key: ownerKey,
        nickname: ownerId === null || !fairItem ? '볼 수 없는 팀원' : fairItem.ownerNickname,
        isMe: ownerId !== null && ownerId === myUserId,
        sold: 0,
        gift: 0,
        amount: 0,
      }
      owner.sold += sold
      owner.gift += gift
      owner.amount += amount
      owners.set(ownerKey, owner)
    }
  }

  totals.owners = [...owners.values()].sort((a, b) => b.amount - a.amount || Number(b.isMe) - Number(a.isMe))
  totals.items = [...items.values()].sort((a, b) => b.amount - a.amount || b.sold - a.sold || b.gift - a.gift)
  return totals
}
