import { supabase } from './client'
import { AppError, check, toAppError } from './errors'
import type { DealType, NewShop, Shop, ShopStock } from './types'

type ShopRow = {
  shop_id: number
  name: string
  deal_type: string
  supply_rate: number | string | null
  tax_invoice: boolean
  phone: string | null
  memo: string | null
}

const COLUMNS = 'shop_id, name, deal_type, supply_rate, tax_invoice, phone, memo'

function toShop(r: ShopRow): Shop {
  return {
    shopId: r.shop_id,
    name: r.name,
    dealType: r.deal_type as DealType,
    supplyRate: r.supply_rate === null ? null : Number(r.supply_rate),
    taxInvoice: r.tax_invoice,
    phone: r.phone,
    memo: r.memo,
  }
}

function shopColumns(input: NewShop) {
  return {
    name: input.name,
    deal_type: input.dealType,
    supply_rate: input.supplyRate,
    tax_invoice: input.taxInvoice,
    phone: input.phone,
    memo: input.memo,
  }
}

/** 내 서점 목록 (이름순) */
export async function listShops(): Promise<Shop[]> {
  // 내가 정한 순서대로(새로 등록한 서점은 맨 위)
  const rows = check(
    await supabase
      .from('shops')
      .select(COLUMNS)
      .order('sort_order', { ascending: true, nullsFirst: true })
      .order('shop_id', { ascending: false }),
  )
  return rows.map(toShop)
}

export async function createShop(input: NewShop): Promise<Shop> {
  const row = check(
    await supabase
      .from('shops')
      .insert(shopColumns(input))
      .select(COLUMNS)
      .single(),
  )
  return toShop(row)
}

export async function updateShop(shopId: number, input: NewShop): Promise<Shop> {
  const { data, error } = await supabase
    .from('shops')
    .update(shopColumns(input))
    .eq('shop_id', shopId)
    .select(COLUMNS)
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!data) throw new AppError('이 서점을 수정할 권한이 없어요.')
  return toShop(data)
}

export async function deleteShop(shopId: number): Promise<void> {
  const { data, error } = await supabase.from('shops').delete().eq('shop_id', shopId).select('shop_id')
  // 입고·정산 기록이 이 서점을 가리키고 있으면 DB가 막아요.
  if (error?.code === '23503') throw new AppError('입고·정산 기록이 있는 서점은 지울 수 없어요.')
  if (error) throw toAppError(error)
  if (!data?.length) throw new AppError('이 서점을 지울 권한이 없어요.')
}

/** 서점 × 품목 수량. 서점 화면은 shopId로, 책 화면은 bookId로 좁혀요. */
export async function listShopStock(filter: { shopId?: number; bookId?: number }): Promise<ShopStock[]> {
  let query = supabase
    .from('v_shop_stock')
    .select('shop_id, shop_name, book_id, goods_id, item_name, consign_in, cash_in, returned, settled, remaining, cash_settled')
  if (filter.shopId !== undefined) query = query.eq('shop_id', filter.shopId)
  if (filter.bookId !== undefined) query = query.eq('book_id', filter.bookId)
  const rows = check(await query)
  return rows
    .filter((r) => r.shop_id !== null)
    .map((r) => ({
      shopId: r.shop_id!,
      shopName: r.shop_name ?? '',
      bookId: r.book_id,
      goodsId: r.goods_id,
      itemName: r.item_name ?? '',
      consignIn: Number(r.consign_in ?? 0),
      cashIn: Number(r.cash_in ?? 0),
      returned: Number(r.returned ?? 0),
      settled: Number(r.settled ?? 0),
      remaining: Number(r.remaining ?? 0),
      cashSettled: Number(r.cash_settled ?? 0),
    }))
}
