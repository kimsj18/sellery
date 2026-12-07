import { useEffect, useRef, useState } from 'react'
import type { PaymentMethod } from '../../api/types'
import { Icon } from '../../components/Icon'
import { Stepper } from '../../components/Stepper'
import { num, PAYMENT_LABEL, timeLabel, won } from '../../lib/format'
import { lineAmount, type CartLine } from './cart'
import { ItemThumb } from './ItemThumb'

/**
 * 판매 등록 확인 창(아래에서 올라와요): 담은 것을 영수증처럼 보여 주고, 개수·증정을 고친 뒤
 * 결제 방법을 골라 [등록]. 증정만 있으면 결제 방법은 안 물어봐요.
 * 2026-12-07 사용자: "판매등록이 너무 이상해... 저게 맞나" → 결제 버튼=등록이던 것을 확인 창으로
 */
export function SaleSheet({
  lines,
  paymentMethods,
  maxOf,
  reasonOf,
  warnings,
  pending,
  error,
  onChange,
  onRemove,
  onRegister,
  onClose,
}: {
  lines: CartLine[]
  /** 페어에서 받는 결제 방법 (없으면 안 물어봐요) */
  paymentMethods: PaymentMethod[]
  /** 이 줄을 늘릴 수 있는 최대 개수 (남은 수량 안에서) */
  maxOf: (line: CartLine) => number
  /** 증정 줄이 왜 담겼는지 ("테스트 사면") */
  reasonOf: (line: CartLine) => string | null
  /** 사면 증정을 다 못 담은 것 */
  warnings: string[]
  pending: boolean
  error: string | null
  onChange: (line: CartLine, patch: { quantity?: number; gift?: boolean }) => void
  onRemove: (line: CartLine) => void
  onRegister: (paymentMethod: PaymentMethod | null) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // 결제 방법이 하나뿐이면 골라 둬요.
  const [payment, setPayment] = useState<PaymentMethod | null>(paymentMethods.length === 1 ? paymentMethods[0] : null)
  const [openedAt] = useState(() => new Date().toISOString())

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])

  const hasSale = lines.some((l) => !l.gift)
  const needPayment = hasSale && paymentMethods.length > 0
  const amount = lines.reduce((sum, l) => sum + lineAmount(l), 0)
  const gifts = lines.filter((l) => l.gift).reduce((sum, l) => sum + l.quantity, 0)
  const canRegister = lines.length > 0 && !pending && (!needPayment || payment !== null)

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sale-sheet-title"
      onCancel={(e) => {
        e.preventDefault() // Esc: 부모가 닫아요
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()} // 바깥(어두운 곳)을 누르면 닫기
    >
      <div className="sheet-body">
        <div className="sheet-head">
          <h2 id="sale-sheet-title" className="section-title">
            판매 등록 <span className="muted num" style={{ fontWeight: 400 }}>· {timeLabel(openedAt)}</span>
          </h2>
          <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}>
            <Icon name="close" size={20} />
          </button>
        </div>

        <ul className="plain-list">
          {lines.map((line) => {
            const key = `${line.item.kind}-${line.item.itemId}-${line.gift ? 'gift' : 'sale'}`
            const giftId = `gift-${key}`
            const reason = reasonOf(line)
            return (
              <li key={key} className="sheet-line">
                <div className="sheet-line-head">
                  <ItemThumb kind={line.item.kind} url={line.item.photoUrl} />
                  <span className="sheet-name">
                    <span className={line.item.kind === 'book' ? 'book-title' : undefined}>{line.item.name}</span>
                    <span className="muted num sheet-unit">
                      {line.gift ? `증정 · 0원${reason ? ` · ${reason}` : ''}` : `${won(line.item.unitPrice)} × ${num(line.quantity)}`}
                    </span>
                  </span>
                  <span className="num sheet-amount">{line.gift ? '증정' : won(lineAmount(line))}</span>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`${line.item.name} 빼기`}
                    onClick={() => onRemove(line)}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>
                <div className="sheet-line-body">
                  <label htmlFor={giftId} className="check-pill">
                    <input
                      id={giftId}
                      type="checkbox"
                      checked={line.gift}
                      onChange={(e) => onChange(line, { gift: e.target.checked })}
                    />
                    증정
                  </label>
                  <Stepper
                    label={line.item.name}
                    min={1}
                    max={maxOf(line)}
                    value={line.quantity}
                    onChange={(quantity) => onChange(line, { quantity })}
                  />
                </div>
              </li>
            )
          })}
        </ul>

        {warnings.map((w) => (
          <p key={w} className="warn-text sheet-warning">
            {w}
          </p>
        ))}

        {needPayment && (
          <div className="field">
            <span id="sale-payment-label" className="label">
              결제 방법
            </span>
            <div className="segmented" role="group" aria-labelledby="sale-payment-label">
              {paymentMethods.map((m) => (
                <button key={m} type="button" aria-pressed={payment === m} onClick={() => setPayment(m)}>
                  {PAYMENT_LABEL[m]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="sheet-total">
          <span className="muted">합계{gifts > 0 && ` · 증정 ${num(gifts)}개`}</span>
          <strong className="num">{won(amount)}</strong>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="button"
          className="btn btn-primary btn-block sheet-submit"
          disabled={!canRegister}
          onClick={() => onRegister(hasSale ? payment : null)}
        >
          {pending ? '등록하는 중…' : hasSale ? '등록' : '증정 등록'}
        </button>
        {needPayment && payment === null && <p className="sheet-hint">결제 방법을 골라 주세요</p>}
      </div>
    </dialog>
  )
}
