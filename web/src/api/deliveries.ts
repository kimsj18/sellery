import type { QueryData } from '@supabase/supabase-js'
import { supabase } from './client'
import { AppError, check, toAppError } from './errors'
import type { DealType, Delivery, DeliveryType, DeliveryUpdate, NewDelivery } from './types'

const COLUMNS =
  'delivery_id, shop_id, book_id, goods_id, delivery_type, deal_type, delivered_on, quantity, supply_rate, paid_on, memo, shops(name), books(title), goods(name)'

const selectDeliveries = () => supabase.from('deliveries').select(COLUMNS)
type DeliveryRow = QueryData<ReturnType<typeof selectDeliveries>>[number]

function toDelivery(r: DeliveryRow): Delivery {
  return {
    deliveryId: r.delivery_id,
    shopId: r.shop_id,
    shopName: r.shops?.name ?? '',
    bookId: r.book_id,
    goodsId: r.goods_id,
    itemName: r.books?.title ?? r.goods?.name ?? '',
    deliveryType: r.delivery_type as DeliveryType,
    dealType: r.deal_type as DealType,
    deliveredOn: r.delivered_on,
    quantity: r.quantity,
    supplyRate: r.supply_rate === null ? null : Number(r.supply_rate),
    paidOn: r.paid_on,
    memo: r.memo,
  }
}

/** 최근 입고·반품 기록 (최근 날짜가 위) */
export async function listDeliveries(limit = 200): Promise<Delivery[]> {
  const rows = check(
    await selectDeliveries()
      .order('delivered_on', { ascending: false })
      .order('delivery_id', { ascending: false })
      .limit(limit),
  )
  return rows.map(toDelivery)
}

/** 입고·반품 한 줄. 고치기 화면에서 써요. */
export async function getDelivery(deliveryId: number): Promise<Delivery> {
  if (!Number.isInteger(deliveryId)) throw new AppError('기록을 찾을 수 없어요.')
  const { data, error } = await selectDeliveries().eq('delivery_id', deliveryId).maybeSingle()
  if (error) throw toAppError(error)
  if (!data) throw new AppError('기록을 찾을 수 없어요. 지워졌을 수 있어요.')
  return toDelivery(data)
}

/** 한 번에 받은 여러 책을 책마다 한 줄로 저장해요. 한 번의 요청이라 전부 저장되거나 전부 실패해요. */
export async function createDeliveries(input: NewDelivery): Promise<number> {
  const rows = input.items.map((item) => ({
    shop_id: input.shopId,
    book_id: item.bookId,
    delivery_type: input.deliveryType,
    deal_type: input.dealType,
    delivered_on: input.deliveredOn,
    quantity: item.quantity,
    supply_rate: input.supplyRate,
    memo: input.memo,
  }))
  check(await supabase.from('deliveries').insert(rows))
  return rows.length
}

/** 입고·반품 한 줄을 고쳐요. 재고·서점 수량은 보기(view)가 다시 계산해요. */
export async function updateDelivery(input: DeliveryUpdate): Promise<void> {
  const updated = check(
    await supabase
      .from('deliveries')
      .update({
        shop_id: input.shopId,
        book_id: input.bookId,
        delivery_type: input.deliveryType,
        deal_type: input.dealType,
        delivered_on: input.deliveredOn,
        quantity: input.quantity,
        supply_rate: input.supplyRate,
        memo: input.memo,
      })
      .eq('delivery_id', input.deliveryId)
      .select('delivery_id'),
  )
  if (updated.length === 0) throw new AppError('이 기록을 고칠 권한이 없어요.')
}

export async function deleteDelivery(deliveryId: number): Promise<void> {
  const deleted = check(await supabase.from('deliveries').delete().eq('delivery_id', deliveryId).select('delivery_id'))
  if (deleted.length === 0) throw new AppError('이 기록을 지울 권한이 없어요.')
}
