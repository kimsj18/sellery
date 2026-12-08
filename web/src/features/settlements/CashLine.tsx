import { num, won } from '../../lib/format'
import type { cashSummary } from './calc'

/** 서점 카드의 현매 한 줄: "현매 5권 · 입금 대기 52,500원" (다 받았으면 "모두 입금") */
export function CashLine({ sum }: { sum: ReturnType<typeof cashSummary> }) {
  return (
    <p className="settle-cash-line">
      <span>
        현매 <span className="num">{num(sum.quantity)}권</span>
      </span>
      {sum.unpaidCount > 0 ? (
        <span className="warn-text">
          입금 대기 <span className="num">{won(sum.unpaid)}</span>
          {sum.unpaidUnknown > 0 && ' (금액 모르는 입고 있음)'}
        </span>
      ) : (
        <span className="muted">모두 입금</span>
      )}
    </p>
  )
}
