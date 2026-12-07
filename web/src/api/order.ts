import { supabase } from './client'
import { check } from './errors'

/** 순서를 바꿀 수 있는 목록 */
export type OrderKind = 'book' | 'goods' | 'shop'

/** 받은 순서대로 저장해요(맨 위가 1). 내 것만 바뀌어요. */
export async function reorderItems(kind: OrderKind, ids: number[]): Promise<void> {
  check(await supabase.rpc('reorder_items', { p_kind: kind, p_ids: ids }))
}

/** 저장한 순서대로 불러 둔 목록을 다시 줄 세워요. 새로 불러오기 전에 화면이 원래 순서로 튀지 않게요. */
export function sortByIds<T>(list: T[] | undefined, ids: number[], idOf: (item: T) => number): T[] | undefined {
  if (!list) return list
  const position = new Map(ids.map((id, i) => [id, i]))
  return [...list].sort((a, b) => (position.get(idOf(a)) ?? -1) - (position.get(idOf(b)) ?? -1))
}

/**
 * 목록 순서: 순서를 정하지 않은 것(새로 등록한 것)이 맨 위, 그다음 정한 순서.
 * 같으면 최근 등록이 위예요.
 */
export function compareListOrder(a: { order: number | null; id: number }, b: { order: number | null; id: number }): number {
  if (a.order === null && b.order !== null) return -1
  if (a.order !== null && b.order === null) return 1
  if (a.order !== null && b.order !== null && a.order !== b.order) return a.order - b.order
  return b.id - a.id
}
