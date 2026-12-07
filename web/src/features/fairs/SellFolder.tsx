import type { FairItem } from '../../api/types'
import { Icon } from '../../components/Icon'
import { num, won } from '../../lib/format'
import { ItemThumb } from './ItemThumb'
import { leftOf } from './sellGroups'

/**
 * 판매 화면의 카테고리 폴더(예: 엽서 4종). 누르면 열려서 4종 중에 골라 담아요.
 * 갤러리에서는 타일, 리스트에서는 한 줄이에요.
 */
export function SellFolder({
  category,
  items,
  view,
  inCart,
  giftInCart,
  showOwner,
  onOpen,
}: {
  category: string
  items: FairItem[]
  view: 'gallery' | 'list'
  /** 이 폴더에서 이번 판매에 담은 개수 */
  inCart: number
  /** 이 폴더에서 증정으로 담은 개수 */
  giftInCart: number
  showOwner: boolean
  onOpen: () => void
}) {
  const left = items.reduce((sum, i) => sum + leftOf(i), 0)
  const sold = items.reduce((sum, i) => sum + i.sold, 0)
  const gift = items.reduce((sum, i) => sum + i.gift, 0)
  const soldOut = left === 0
  const prices = items.map((i) => i.unitPrice)
  const low = Math.min(...prices)
  const price = low === Math.max(...prices) ? won(low) : `${won(low)}~`
  const owners = showOwner ? [...new Set(items.map((i) => i.ownerNickname).filter(Boolean))].join(', ') : ''
  const leftText = soldOut ? (gift > 0 ? '다 나감' : '다 팔림') : `남은 ${num(Math.max(0, left - inCart - giftInCart))}`
  const label = `${category} ${items.length}종 열기${inCart > 0 ? `, 지금 ${inCart}개 담음` : ''}`

  if (view === 'list') {
    return (
      <li className={soldOut ? 'sell-row sold-out' : inCart > 0 ? 'sell-row in-cart' : 'sell-row'}>
        <button type="button" className="sell-row-main sell-folder-row" onClick={onOpen} aria-label={label}>
          <span className="sell-folder-thumb">
            <ItemThumb kind="goods" url={items.find((i) => i.photoUrl)?.photoUrl ?? null} />
            <span className="sell-folder-n num">{items.length}</span>
          </span>
          <span className="sell-row-text">
            <span className="sell-row-name">
              {category} <span className="muted">· {num(items.length)}종</span>
            </span>
            <span className="sell-row-meta num">
              {owners && `${owners} · `}
              <span className={soldOut ? 'warn-text' : undefined}>{leftText}</span>
              {` · 팔림 ${num(sold)}`}
              {gift > 0 && ` · 증정 ${num(gift)}`}
            </span>
          </span>
          <span className="num sell-row-price">{price}</span>
          {(inCart > 0 || giftInCart > 0) && (
            <span className="sell-row-cart" aria-hidden="true">
              {giftInCart > 0 && <span className="sell-gift-count num">증정 {giftInCart}</span>}
              {inCart > 0 && <span className="sell-row-count num">{inCart}</span>}
            </span>
          )}
          <Icon name="next" size={18} />
        </button>
      </li>
    )
  }

  return (
    <div className={soldOut ? 'sell-tile sold-out' : inCart > 0 ? 'sell-tile in-cart' : 'sell-tile'}>
      <button type="button" className="sell-main" onClick={onOpen} aria-label={label}>
        <span className="sell-photo sell-folder-photos" data-count={Math.min(items.length, 4)}>
          {items.slice(0, 4).map((i) =>
            i.photoUrl ? (
              <img key={i.itemId} src={i.photoUrl} alt="" loading="lazy" decoding="async" />
            ) : (
              <span key={i.itemId} className="sell-folder-blank">
                <Icon name="goods" size={18} />
              </span>
            ),
          )}
        </span>
        <span className="sell-name sell-folder-name">
          {category}
          <Icon name="next" size={16} />
        </span>
        <span className="sell-owner">
          {num(items.length)}종{owners && ` · ${owners}`}
        </span>
        <span className="sell-meta">
          <span className="num">{price}</span>
          <span className={soldOut ? 'num warn-text' : 'num'}>{leftText}</span>
        </span>
        <span className="sell-sold num">
          팔림 {num(sold)}
          {gift > 0 && <span className="muted"> · 증정 {num(gift)}</span>}
        </span>
      </button>
      {(inCart > 0 || giftInCart > 0) && (
        <span className="sell-badges" aria-hidden="true">
          {inCart > 0 && <span className="sell-count num">{inCart}</span>}
          {giftInCart > 0 && <span className="sell-gift-count num">증정 {giftInCart}</span>}
        </span>
      )}
    </div>
  )
}
