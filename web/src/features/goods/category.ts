import type { Goods } from '../../api/types'

// 굿즈 카테고리 묶기. 2026-12-08 사용자: "엽서야 근데 종류가 4개야 ... 카테고리별로 모아서 볼수있음 좋겠어"

/** 이미 쓴 카테고리. 굿즈 순서대로, 겹치지 않게 */
export function categoriesOf(goods: Goods[]): string[] {
  return [...new Set(goods.flatMap((g) => (g.category ? [g.category] : [])))]
}

export interface CategoryGroup {
  /** null이면 '카테고리 없음' */
  category: string | null
  goods: Goods[]
}

/** 카테고리별로 묶어요. 굿즈 순서에서 먼저 나온 카테고리가 위, '카테고리 없음'은 맨 끝 */
export function groupByCategory(goods: Goods[]): CategoryGroup[] {
  const groups = categoriesOf(goods).map((category) => ({
    category,
    goods: goods.filter((g) => g.category === category),
  }))
  const rest = goods.filter((g) => !g.category)
  return rest.length > 0 ? [...groups, { category: null, goods: rest }] : groups
}
