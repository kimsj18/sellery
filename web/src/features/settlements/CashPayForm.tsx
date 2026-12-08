import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Delivery, Shop } from '../../api/types'
import { Field } from '../../components/Field'
import { num, today, won } from '../../lib/format'
import { cashAmount, findCounts, shortDate } from './calc'
import type { SettledState } from './SettlementFormPage'
import { useMarkCashPaid } from './hooks'

/**
 * 현매 입금 확인. 현매는 입고할 때 받을 돈이 정해져서(부수 × 정가 × 공급률), 입금 대기 중에 받은 것을 체크해요.
 * 받은 금액을 적으면 합계가 딱 맞는 입고를 찾아 체크해 줘요. 직접 체크해도 돼요.
 * 2026-12-09 사용자: "현매도 정산에 들어가야지"
 */
export function CashPayForm({ shop, unpaid }: { shop: Shop; unpaid: Delivery[] }) {
  const navigate = useNavigate()
  const mark = useMarkCashPaid()
  const [paidOn, setPaidOn] = useState(today())
  const [amountText, setAmountText] = useState('')
  /** 직접 고른 입고. null이면 금액으로 찾은 것 */
  const [manual, setManual] = useState<Set<number> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const items = unpaid.map((d) => ({ d, amount: cashAmount(d, shop.supplyRate) }))
  const amount = Number(amountText) || 0
  // 입고 하나 = 한 번에 다 받거나 안 받거나 (권수 1)
  const found = findCounts(
    amount,
    items.filter((i) => i.amount !== null).map((i) => ({ id: i.d.deliveryId, unit: i.amount!, left: 1 })),
  )
  const auto = new Set(amount > 0 ? items.filter((i) => found.counts[i.d.deliveryId] === 1).map((i) => i.d.deliveryId) : [])
  const checked = manual ?? auto
  const picked = items.filter((i) => checked.has(i.d.deliveryId))
  const total = picked.reduce((sum, i) => sum + (i.amount ?? 0), 0)
  const diff = amount - total

  const tone = amount === 0 ? 'idle' : diff === 0 ? 'ok' : 'warn'
  const status =
    amount === 0
      ? picked.length > 0
        ? `${num(picked.length)}건을 입금 확인해요.`
        : '받은 금액을 적거나, 받은 입고를 체크해 주세요.'
      : diff === 0
        ? '받은 금액과 딱 맞아요.'
        : `받은 금액이 ${won(Math.abs(diff))} ${diff > 0 ? '많아요' : '적어요'}.`
  let note = ''
  if (amount > 0) {
    if (manual) note = '직접 골랐어요.'
    else if (found.exact.length === 1) note = '금액에 맞는 입고를 찾아서 체크했어요.'
    else if (found.exact.length > 1) note = '금액이 맞는 조합이 여러 가지예요. 서점에서 받은 내역과 맞게 체크해 주세요.'
    else note = '딱 맞는 조합이 없어서 가장 가까운 입고를 체크했어요.'
    if (diff !== 0 && picked.length > 0) note += ' 현매는 계산한 금액으로 기록돼요.'
  }

  function toggle(id: number) {
    const next = new Set(checked)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setManual(next)
  }

  async function save() {
    setError(null)
    if (!paidOn) return setError('받은 날을 골라 주세요.')
    if (picked.length === 0) return setError('받은 입고를 1건 이상 체크해 주세요.')
    try {
      await mark.mutateAsync({ ids: picked.map((i) => i.d.deliveryId), paidOn })
      const state: SettledState = { cashPaid: { count: picked.length, amount: total } }
      navigate(`/shops/${shop.shopId}`, { replace: true, state })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <section className="card form">
        <Field label="받은 날" required>
          {(id) => (
            <input id={id} className="input num" type="date" required value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
          )}
        </Field>
        <Field label="받은 금액" hint="적으면 금액이 맞는 입고를 체크해 줘요. 비워 두고 직접 체크해도 돼요.">
          {(id) => (
            <div className="input-suffix">
              <input
                id={id}
                className="input num"
                inputMode="numeric"
                autoComplete="off"
                placeholder="예: 77,000"
                value={amount ? num(amount) : ''}
                onChange={(e) => {
                  setAmountText(e.target.value.replace(/\D/g, '').slice(0, 10))
                  setManual(null)
                }}
              />
              <span>원</span>
            </div>
          )}
        </Field>
      </section>

      <div className="section-head">
        <h2 className="section-title">입금 대기 현매</h2>
        <span className="muted" style={{ fontSize: 12 }}>
          부수 × 정가 × 공급률
        </span>
      </div>
      <ul className="settle-books">
        {items.map(({ d, amount: a }) => (
          <li key={d.deliveryId} className="card cash-pay-item">
            <label className="cash-pay-row">
              <input type="checkbox" checked={checked.has(d.deliveryId)} onChange={() => toggle(d.deliveryId)} />
              <span className="cash-pay-text">
                <span className="book-title">{d.itemName}</span>
                <span className="num muted settle-book-price">
                  {shortDate(d.deliveredOn)} 입고 · {num(d.quantity)}권
                  {a !== null && d.price !== null && ` × ${won(d.price)} × ${d.supplyRate ?? shop.supplyRate}%`}
                </span>
              </span>
              <span className={a === null ? 'num muted' : 'num cash-pay-amount'}>{a === null ? '금액 모름' : won(a)}</span>
            </label>
          </li>
        ))}
      </ul>

      <section className="card settle-sum" aria-live="polite">
        <div className="settle-sum-row">
          <span className="muted">
            체크한 입고 · <span className="num">{num(picked.length)}건</span>
          </span>
          <span className="num settle-sum-total">{won(total)}</span>
        </div>
        <p className="settle-status" data-tone={tone}>
          {status}
        </p>
        {note && <p className="muted settle-note">{note}</p>}
      </section>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-block" disabled={mark.isPending}>
        {mark.isPending ? '저장하는 중…' : '입금 확인'}
      </button>
    </form>
  )
}
