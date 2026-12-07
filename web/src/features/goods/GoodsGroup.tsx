import type { ReactNode } from 'react'
import type { Goods } from '../../api/types'
import { num } from '../../lib/format'

/** 굿즈 목록의 카테고리 묶음: 머리줄(이름 · 몇 종 · 재고 합계) + 그 아래 굿즈들 */
export function GoodsGroup({
  category,
  goods,
  children,
}: {
  /** null이면 '카테고리 없음' */
  category: string | null
  goods: Goods[]
  children: ReactNode
}) {
  const title = category ?? '카테고리 없음'
  const stock = goods.reduce((sum, g) => sum + (g.stock ?? 0), 0)
  return (
    <section className="goods-group" aria-label={title}>
      <div className="goods-group-head">
        <h2 className={category ? 'goods-group-title' : 'goods-group-title muted'}>{title}</h2>
        <span className="num">
          {num(goods.length)}종 · 재고 총 {num(stock)}개
        </span>
      </div>
      {children}
    </section>
  )
}
