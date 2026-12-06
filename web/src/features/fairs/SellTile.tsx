import type { FairItem } from '../../api/types'
import { Icon } from '../../components/Icon'
import { num, won } from '../../lib/format'

/** 판매 화면의 타일 한 칸. 누르면 +1 팔림, 구석의 −1은 되돌리기. 다 팔리면 흐려져요. */
export function SellTile({
  item,
  showOwner,
  onSell,
  onUndo,
}: {
  item: FairItem
  /** 전체 보기에서 누구 것인지 보여 줘요 */
  showOwner: boolean
  onSell: () => void
  onUndo: () => void
}) {
  const remaining = Math.max(0, item.brought - item.sold)
  const soldOut = remaining === 0

  return (
    <div className={soldOut ? 'sell-tile sold-out' : 'sell-tile'}>
      <button type="button" className="sell-main" disabled={soldOut} onClick={onSell} aria-label={`${item.name} 1개 팔림`}>
        <span className={item.kind === 'book' ? 'sell-photo sell-photo-book' : 'sell-photo'}>
          {item.photoUrl ? (
            <img src={item.photoUrl} alt="" loading="lazy" decoding="async" />
          ) : (
            <Icon name={item.kind === 'book' ? 'book' : 'goods'} size={28} />
          )}
        </span>
        <span className={item.kind === 'book' ? 'sell-name book-title' : 'sell-name'}>{item.name}</span>
        {showOwner && <span className="sell-owner">{item.ownerNickname}</span>}
        <span className="sell-meta">
          <span className="num">{won(item.unitPrice)}</span>
          <span className={soldOut ? 'num warn-text' : 'num'}>{soldOut ? '다 팔림' : `남은 ${num(remaining)}`}</span>
        </span>
        <span className="sell-sold num">팔림 {num(item.sold)}</span>
      </button>
      {item.sold > 0 && (
        <button type="button" className="sell-undo" onClick={onUndo} aria-label={`${item.name} 1개 되돌리기`}>
          −1
        </button>
      )}
    </div>
  )
}
