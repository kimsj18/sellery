import { supabase } from './client'
import { check } from './errors'
import type { DealType, Delivery, DeliveryType, NewDelivery } from './types'

/** 최근 입고·반품 기록 (최근 날짜가 위) */
export async function listDeliveries(limit = 200): Promise<Delivery[]> {
  const rows = check(
    await supabase
      .from('deliveries')
      .select(
        'delivery_id, shop_id, book_id, goods_id, delivery_type, deal_type, delivered_on, quantity, supply_rate, paid_on, memo, shops(name), books(title), goods(name)',
      )
      .order('delivered_on', { ascending: false })
      .order('delivery_id', { ascending: false })
      .limit(limit),
  )

  return rows.map((r) => {
    const shop = r.shops
    const book = r.books
    const goods = r.goods
    return {
      deliveryId: r.delivery_id,
      shopId: r.shop_id,
      shopName: shop?.name ?? '',
      bookId: r.book_id,
      goodsId: r.goods_id,
      itemName: book?.title ?? goods?.name ?? '',
      deliveryType: r.delivery_type as DeliveryType,
      dealType: r.deal_type as DealType,
      deliveredOn: r.delivered_on,
      quantity: r.quantity,
      supplyRate: r.supply_rate === null ? null : Number(r.supply_rate),
      paidOn: r.paid_on,
      memo: r.memo,
    }
  })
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
