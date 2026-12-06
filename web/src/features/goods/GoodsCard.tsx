import { Link } from 'react-router'
import type { Goods } from '../../api/types'
import { Icon } from '../../components/Icon'
import { won } from '../../lib/format'

/** 굿즈 타일: 사진 + 이름 + 가격. 누르면 고치기 화면 */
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
        <span className="num muted">{won(goods.price)}</span>
      </div>
    </Link>
  )
}
