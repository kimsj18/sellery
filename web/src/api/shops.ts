import { supabase } from './client'
import { AppError, check, toAppError } from './errors'
import type { DealType, NewShop, Shop } from './types'

type ShopRow = {
  shop_id: number
  name: string
  deal_type: string
  supply_rate: number | string | null
  phone: string | null
  memo: string | null
}

const COLUMNS = 'shop_id, name, deal_type, supply_rate, phone, memo'

function toShop(r: ShopRow): Shop {
  return {
    shopId: r.shop_id,
    name: r.name,
    dealType: r.deal_type as DealType,
    supplyRate: r.supply_rate === null ? null : Number(r.supply_rate),
    phone: r.phone,
    memo: r.memo,
  }
}

/** 내 서점 목록 (이름순) */
export async function listShops(): Promise<Shop[]> {
  const rows = check(await supabase.from('shops').select(COLUMNS).order('name'))
  return rows.map(toShop)
}

export async function createShop(input: NewShop): Promise<Shop> {
  const row = check(
    await supabase
      .from('shops')
      .insert({
        name: input.name,
        deal_type: input.dealType,
        supply_rate: input.supplyRate,
        phone: input.phone,
        memo: input.memo,
      })
      .select(COLUMNS)
      .single(),
  )
  return toShop(row)
}

export async function updateShop(shopId: number, input: NewShop): Promise<Shop> {
  const { data, error } = await supabase
    .from('shops')
    .update({
      name: input.name,
      deal_type: input.dealType,
      supply_rate: input.supplyRate,
      phone: input.phone,
      memo: input.memo,
    })
    .eq('shop_id', shopId)
    .select(COLUMNS)
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!data) throw new AppError('이 서점을 고칠 권한이 없어요.')
  return toShop(data)
}

export async function deleteShop(shopId: number): Promise<void> {
  const { data, error } = await supabase.from('shops').delete().eq('shop_id', shopId).select('shop_id')
  // 입고·정산 기록이 이 서점을 가리키고 있으면 DB가 막아요.
  if (error?.code === '23503') throw new AppError('입고·정산 기록이 있는 서점은 지울 수 없어요.')
  if (error) throw toAppError(error)
  if (!data?.length) throw new AppError('이 서점을 지울 권한이 없어요.')
}
