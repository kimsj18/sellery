import { useState } from 'react'
import { toAppError } from '../../api/errors'
import type { FairSale } from '../../api/types'
import { num, PAYMENT_LABEL, timeLabel, won } from '../../lib/format'
import { useCancelFairSale } from './hooks'

/** 판매 기록 한 건: 시간 · 결제 방법 · (팀이면) 등록한 사람 · 합계, 아래에 판 것들(증정은 0원). 잘못 등록했으면 지워요. */
export function SaleRow({ fairId, sale, seller }: { fairId: number; sale: FairSale; seller: string | null }) {
  const cancel = useCancelFairSale(fairId)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setError(null)
    try {
      await cancel.mutateAsync(sale.saleId)
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <li className="sale-row">
      <div className="sale-top">
        <span className="num sale-time">{timeLabel(sale.soldAt)}</span>
        {sale.paymentMethod && <span className="badge">{PAYMENT_LABEL[sale.paymentMethod]}</span>}
        {seller && <span className="muted sale-seller">{seller}</span>}
        <strong className="num sale-amount">{sale.lines.every((l) => l.gift) ? '증정' : won(sale.amount)}</strong>
      </div>

      <ul className="plain-list sale-lines">
        {sale.lines.map((line) => (
          <li key={`${line.kind}-${line.itemId}`}>
            <span className={line.kind === 'book' ? 'book-title sale-name' : 'sale-name'}>
              {line.name}
              {line.gift && <span className="badge badge-soft sale-gift">증정</span>}
            </span>
            <span className="muted num">× {num(line.quantity)}</span>
            <span className="num">{line.gift ? '0원' : won(line.quantity * line.unitPrice)}</span>
          </li>
        ))}
      </ul>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {confirming ? (
        <div className="sale-confirm">
          <span>이 기록을 지울까요? 판 수량·증정 수량이 다시 돌아와요.</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-outline" disabled={cancel.isPending} onClick={() => setConfirming(false)}>
              아니요
            </button>
            <button type="button" className="btn btn-danger" disabled={cancel.isPending} onClick={remove}>
              {cancel.isPending ? '지우는 중…' : '지우기'}
            </button>
          </div>
        </div>
      ) : (
        <div className="sale-actions">
          <button type="button" className="btn btn-danger-ghost sale-delete" onClick={() => setConfirming(true)}>
            지우기
          </button>
        </div>
      )}
    </li>
  )
}
