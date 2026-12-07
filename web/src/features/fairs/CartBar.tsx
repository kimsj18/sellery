import { num, won } from '../../lib/format'
import { lineAmount, type CartLine } from './cart'

/** 판매 화면 아래 막대: 담은 개수·합계와 [판매 등록](확인 창 열기) */
export function CartBar({ lines, onOpen, onClear }: { lines: CartLine[]; onOpen: () => void; onClear: () => void }) {
  const count = lines.reduce((sum, l) => sum + l.quantity, 0)
  const gifts = lines.filter((l) => l.gift).reduce((sum, l) => sum + l.quantity, 0)
  const amount = lines.reduce((sum, l) => sum + lineAmount(l), 0)

  return (
    <section className="cart-bar" aria-label="이번 판매">
      <div className="cart-sum">
        <span>
          <span className="muted" style={{ fontSize: 13 }}>
            담은 것 {num(count)}개{gifts > 0 && ` · 증정 ${num(gifts)}`}
          </span>
          <strong className="num cart-amount">{won(amount)}</strong>
        </span>
        <button type="button" className="btn btn-ghost cart-clear" onClick={onClear}>
          비우기
        </button>
        <button type="button" className="btn btn-primary cart-open" onClick={onOpen}>
          판매 등록
        </button>
      </div>
    </section>
  )
}
