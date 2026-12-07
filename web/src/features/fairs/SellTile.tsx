import type { FairItem } from '../../api/types'
import { Icon } from '../../components/Icon'
import { num, won } from '../../lib/format'

/**
 * 판매 화면의 타일 한 칸. 누르면 '이번 판매'에 하나 담고, 구석의 −로 하나 빼요.
 * 다 나가면(팔림 + 증정) 흐려져요. 팔림·증정 숫자는 판매 등록을 해야 올라가요.
 */
export function SellTile({
  item,
  inCart,
  giftInCart,
  showOwner,
  onAdd,
  onRemove,
}: {
  item: FairItem
  /** 이번 판매에 담은 개수 */
  inCart: number
  /** 이번 판매에 증정으로 담은 개수 (사면 증정 등) */
  giftInCart: number
  /** 전체 보기에서 누구 것인지 보여 줘요 */
  showOwner: boolean
  onAdd: () => void
  onRemove: () => void
}) {
  const left = Math.max(0, item.brought - item.sold - item.gift)
  const soldOut = left === 0
  const className = soldOut ? 'sell-tile sold-out' : inCart > 0 ? 'sell-tile in-cart' : 'sell-tile'

  return (
    <div className={className}>
      <button
        type="button"
        className="sell-main"
        disabled={inCart + giftInCart >= left}
        onClick={onAdd}
        aria-label={inCart > 0 ? `${item.name} 하나 더 담기, 지금 ${inCart}개` : `${item.name} 담기`}
      >
        <span className={item.kind === 'book' ? 'sell-photo sell-photo-book' : 'sell-photo'}>
          {item.photoUrl ? (
            <img src={item.photoUrl} alt="" loading="lazy" decoding="async" />
          ) : (
            <Icon name={item.kind === 'book' ? 'book' : 'goods'} size={28} />
          )}
        </span>
        <span className={item.kind === 'book' ? 'sell-name book-title' : 'sell-name'}>{item.name}</span>
        {(item.category || showOwner) && (
          <span className="sell-owner">
            {[item.category, showOwner ? item.ownerNickname : null].filter(Boolean).join(' · ')}
          </span>
        )}
        <span className="sell-meta">
          <span className="num">{won(item.unitPrice)}</span>
          <span className={soldOut ? 'num warn-text' : 'num'}>
            {soldOut ? (item.gift > 0 ? '다 나감' : '다 팔림') : `남은 ${num(Math.max(0, left - inCart - giftInCart))}`}
          </span>
        </span>
        <span className="sell-sold num">
          팔림 {num(item.sold)}
          {item.gift > 0 && <span className="muted"> · 증정 {num(item.gift)}</span>}
        </span>
      </button>
      {(inCart > 0 || giftInCart > 0) && (
        <span className="sell-badges" aria-hidden="true">
          {inCart > 0 && <span className="sell-count num">{inCart}</span>}
          {giftInCart > 0 && <span className="sell-gift-count num">증정 {giftInCart}</span>}
        </span>
      )}
      {inCart > 0 && (
        <button type="button" className="sell-undo" onClick={onRemove} aria-label={`${item.name} 하나 빼기`}>
          −
        </button>
      )}
    </div>
  )
}
