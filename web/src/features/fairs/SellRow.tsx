import type { FairItem } from '../../api/types'
import { num, won } from '../../lib/format'
import { ItemThumb } from './ItemThumb'

/**
 * 판매 화면 리스트 보기의 한 줄. 타일과 똑같이 줄을 누르면 '이번 판매'에 하나 담고, 오른쪽 −로 하나 빼요.
 * 2026-12-08 사용자: "판매등록 들어갔을때 책이랑 굿즈도 리스트형식으로 볼수있게"
 */
export function SellRow({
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
  const className = soldOut ? 'sell-row sold-out' : inCart > 0 ? 'sell-row in-cart' : 'sell-row'

  return (
    <li className={className}>
      <button
        type="button"
        className="sell-row-main"
        disabled={inCart + giftInCart >= left}
        onClick={onAdd}
        aria-label={inCart > 0 ? `${item.name} 하나 더 담기, 지금 ${inCart}개` : `${item.name} 담기`}
      >
        <ItemThumb kind={item.kind} url={item.photoUrl} />
        <span className="sell-row-text">
          <span className={item.kind === 'book' ? 'sell-row-name book-title' : 'sell-row-name'}>{item.name}</span>
          <span className="sell-row-meta num">
            {item.category && `${item.category} · `}
            {showOwner && `${item.ownerNickname ?? ''} · `}
            <span className={soldOut ? 'warn-text' : undefined}>
              {soldOut ? (item.gift > 0 ? '다 나감' : '다 팔림') : `남은 ${num(Math.max(0, left - inCart - giftInCart))}`}
            </span>
            {` · 팔림 ${num(item.sold)}`}
            {item.gift > 0 && ` · 증정 ${num(item.gift)}`}
          </span>
        </span>
        <span className="num sell-row-price">{won(item.unitPrice)}</span>
      </button>
      {(inCart > 0 || giftInCart > 0) && (
        <span className="sell-row-cart">
          {giftInCart > 0 && (
            <span className="sell-gift-count num" aria-hidden="true">
              증정 {giftInCart}
            </span>
          )}
          {inCart > 0 && (
            <>
              <span className="sell-row-count num" aria-hidden="true">
                {inCart}
              </span>
              <button type="button" className="sell-row-undo" onClick={onRemove} aria-label={`${item.name} 하나 빼기`}>
                −
              </button>
            </>
          )}
        </span>
      )}
    </li>
  )
}
