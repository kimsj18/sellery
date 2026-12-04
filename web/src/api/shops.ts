import { supabase } from './client'
import { check } from './errors'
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
