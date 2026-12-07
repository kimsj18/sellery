import { Link } from 'react-router'
import type { Goods } from '../../api/types'
import { Icon } from '../../components/Icon'
import { num, won } from '../../lib/format'

/** 굿즈 타일: 사진 + 이름 + 가격·재고. 누르면 수정 화면 */
export function GoodsCard({ goods }: { goods: Goods }) {
  return (
    <Link to={`/goods/${goods.goodsId}/edit`} className="card card-link goods-card">
      <div className="goods-photo">
        {goods.photoUrl ? (
          <img src={goods.photoUrl} alt="" loading="lazy" decoding="async" />
        ) : (
          <Icon name="goods" size={28} />
        )}
      </div>
      <div className="goods-info">
        <span className="goods-name">{goods.name}</span>
        <span className="goods-card-meta num muted">
          <span>{won(goods.price)}</span>
          {goods.stock !== undefined && <span>재고 {num(goods.stock)}</span>}
        </span>
      </div>
    </Link>
  )
}
