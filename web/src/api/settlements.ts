import type { QueryData } from '@supabase/supabase-js'
import { supabase } from './client'
import { AppError, check } from './errors'
import type { DealType, NewSettlement, Settlement } from './types'

const COLUMNS =
  'settlement_id, shop_id, book_id, goods_id, deal_type, period_start, period_end, sold_quantity, amount, paid_on, memo, created_at, books(title), goods(name)'

const selectSettlements = () => supabase.from('settlements').select(COLUMNS)
type SettlementRow = QueryData<ReturnType<typeof selectSettlements>>[number]

function toSettlement(r: SettlementRow): Settlement {
  return {
    settlementId: r.settlement_id,
    shopId: r.shop_id,
    bookId: r.book_id,
    goodsId: r.goods_id,
    itemName: r.books?.title ?? r.goods?.name ?? '',
    dealType: r.deal_type as DealType,
    periodStart: r.period_start,
    periodEnd: r.period_end,
    soldQuantity: r.sold_quantity,
    amount: r.amount,
    paidOn: r.paid_on,
    memo: r.memo,
    createdAt: r.created_at,
  }
}

/** 정산 기록 (최근에 받은 것이 위). 서점으로 좁힐 수 있어요. */
export async function listSettlements(filter: { shopId?: number } = {}): Promise<Settlement[]> {
  let query = selectSettlements()
  if (filter.shopId !== undefined) query = query.eq('shop_id', filter.shopId)
  const rows = check(
    await query
      .order('paid_on', { ascending: false, nullsFirst: true })
      .order('created_at', { ascending: false })
      .order('settlement_id', { ascending: true }),
  )
  return rows.map(toSettlement)
}

/** 정산 한 번을 책마다 한 줄로 저장해요. 한 번의 요청이라 전부 저장되거나 전부 실패해요. */
export async function createSettlement(input: NewSettlement): Promise<void> {
  const rows = input.items.map((item) => ({
    shop_id: input.shopId,
    book_id: item.bookId,
    deal_type: item.dealType,
    period_start: input.periodStart,
    period_end: input.paidOn,
    sold_quantity: item.soldQuantity,
    amount: item.amount,
    paid_on: input.paidOn,
  }))
  if (rows.length === 0) throw new AppError('정산할 책을 1권 이상 골라 주세요.')
  check(await supabase.from('settlements').insert(rows))
}

/** 정산 한 번(같이 저장한 줄들)을 지워요. 그 권수는 다시 서점에 남은 것으로 돌아가요. */
export async function deleteSettlements(settlementIds: number[]): Promise<void> {
  const deleted = check(
    await supabase.from('settlements').delete().in('settlement_id', settlementIds).select('settlement_id'),
  )
  if (deleted.length === 0) throw new AppError('이 정산을 지울 권한이 없어요.')
}
