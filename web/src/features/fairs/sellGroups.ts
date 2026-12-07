import type { FairItem } from '../../api/types'

// 페어 화면에서 같은 카테고리 굿즈 묶기. 페어에는 굿즈마다 한 줄씩 저장되고, 묶음은 화면에서만 해요.
// 2026-12-08 사용자: "카테고리를 등록하면 하위4개는 다같이 등록되는거고 선택할때도 카테고리 누르고 4개중 선택할수 있게"

/** 하나짜리 또는 카테고리 묶음 */
export type Grouped<T> = { type: 'one'; item: T } | { type: 'group'; category: string; items: T[] }

/**
 * 같은 카테고리가 2개 이상이면 하나로 묶어요. 묶음은 그 카테고리가 처음 나온 자리에 둬요.
 * 1개뿐인 카테고리는 묶지 않아요(폴더를 열어 하나만 보는 건 번거로워서).
 */
export function groupInPlace<T>(list: T[], categoryOf: (item: T) => string | null): Grouped<T>[] {
  const count = new Map<string, number>()
  for (const item of list) {
    const c = categoryOf(item)
    if (c) count.set(c, (count.get(c) ?? 0) + 1)
  }
  const placed = new Set<string>()
  const result: Grouped<T>[] = []
  for (const item of list) {
    const c = categoryOf(item)
    if (!c || (count.get(c) ?? 0) < 2) {
      result.push({ type: 'one', item })
    } else if (!placed.has(c)) {
      placed.add(c)
      result.push({ type: 'group', category: c, items: list.filter((i) => categoryOf(i) === c) })
    }
  }
  return result
}

/** 페어 품목의 카테고리 (책은 없어요) */
export const fairCategory = (item: FairItem) => (item.kind === 'goods' ? item.category : null)

/** 아직 안 나간 개수 (가져감 − 팔림 − 증정) */
export const leftOf = (item: FairItem) => Math.max(0, item.brought - item.sold - item.gift)
