import { Link } from 'react-router'
import type { Goods } from '../../api/types'
import { num, won } from '../../lib/format'
import { ItemThumb } from '../fairs/ItemThumb'

/** 리스트 보기의 굿즈 한 줄: 작은 사진 + 이름 + 가격·재고 */
export function GoodsRow({ goods }: { goods: Goods }) {
  return (
    <Link to={`/goods/${goods.goodsId}/edit`} className="card card-link item-row">
      <ItemThumb kind="goods" url={goods.photoUrl} />
      <span className="goods-name" style={{ flex: 1, minWidth: 0 }}>
        {goods.name}
      </span>
      <span className="num" style={{ textAlign: 'right', fontSize: 14, flexShrink: 0 }}>
        {won(goods.price)}
        {goods.stock !== undefined && (
          <>
            <br />
            <span className="muted" style={{ fontSize: 12 }}>
              재고 {num(goods.stock)}
            </span>
          </>
        )}
      </span>
    </Link>
  )
}
