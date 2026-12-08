import { useId, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { DealType, Delivery, Settlement, Shop, ShopStock } from '../../api/types'
import { Field } from '../../components/Field'
import { PageHeader } from '../../components/PageHeader'
import { Stepper } from '../../components/Stepper'
import { num, numberOrNull, today, won } from '../../lib/format'
import { useDeliveries } from '../deliveries/hooks'
import { useShops, useShopStock } from '../shops/hooks'
import { findCounts, periodStartFor, rateFor, splitAmount, unitPrice } from './calc'
import { useCreateSettlement, useSettlements } from './hooks'

/** 정산 저장 뒤 서점 화면에 띄울 안내 (location.state) */
export interface SettledState {
  settled: {
    /** 위탁: 판매중 권수가 어떻게 바뀌었는지 (위탁 책을 정산했을 때만) */
    consign?: { before: number; after: number }
    /** 현매: 정산한 권수 (현매 책을 정산했을 때만) */
    cash?: number
  }
}

/** 정산 입력 (/settlements/new?shop=3) */
export function SettlementFormPage() {
  const [params] = useSearchParams()
  const shopId = Number(params.get('shop'))
  if (!Number.isInteger(shopId) || shopId <= 0) {
    return (
      <div className="page">
        <PageHeader title="정산" back="/settlements" />
        <p className="form-error" role="alert">
          정산할 서점을 골라 주세요.
        </p>
        <Link to="/settlements" className="btn btn-outline">
          정산 탭으로
        </Link>
      </div>
    )
  }
  return <SettlementLoader key={shopId} shopId={shopId} />
}

/** 서점·남은 책·입고 기록·지난 정산을 다 불러온 다음 입력칸을 보여 줘요. */
function SettlementLoader({ shopId }: { shopId: number }) {
  const { data: shops, error } = useShops()
  const { data: stock } = useShopStock({ shopId })
  const { data: deliveries } = useDeliveries({ shopId })
  const { data: settlements } = useSettlements({ shopId })
  const shop = shops?.find((s) => s.shopId === shopId)

  if (shop && stock && deliveries && settlements) {
    return <SettlementForm shop={shop} stock={stock} deliveries={deliveries} settlements={settlements} />
  }
  return (
    <div className="page">
      <PageHeader title="정산" back="/settlements" />
      {error ? (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      ) : shops && !shop ? (
        <p className="form-error" role="alert">
          서점을 찾을 수 없어요. 지워졌을 수 있어요.
        </p>
      ) : (
        <p className="muted">불러오는 중…</p>
      )}
    </div>
  )
}

/** 정산 입력칸 한 줄 = 이 서점에서 아직 정산 안 한 책 하나 (위탁·현매 따로) */
interface BookLine {
  /** "CONSIGN:4" / "CASH:4" (같은 책을 위탁·현매 둘 다 넣었을 수 있어요) */
  id: string
  bookId: number
  dealType: DealType
  title: string
  price: number
  /** 같은 방식으로 마지막 입고할 때 공급률 (없으면 서점 기본). 둘 다 없으면 null → 그 줄에서 적어요 */
  knownRate: number | null
  /** 정산할 수 있는 권수: 위탁은 판매중, 현매는 아직 정산 안 한 권수 */
  left: number
}

/** 서점에 남은 것 중 정산할 수 있는 책 (위탁 판매중, 현매 정산 안 한 것) */
function bookLines(shop: Shop, stock: ShopStock[], deliveries: Delivery[]): BookLine[] {
  const priceOf = (bookId: number) => deliveries.find((d) => d.bookId === bookId && d.price !== null)?.price ?? 0
  const lines: BookLine[] = []
  for (const r of stock) {
    if (r.bookId === null) continue
    const base = { bookId: r.bookId, title: r.itemName, price: priceOf(r.bookId) }
    if (r.consignIn > 0 && r.remaining > 0) {
      lines.push({
        ...base,
        id: `CONSIGN:${r.bookId}`,
        dealType: 'CONSIGN',
        knownRate: rateFor(r.bookId, 'CONSIGN', deliveries, shop.supplyRate),
        left: r.remaining,
      })
    }
    if (r.cashIn - r.cashSettled > 0) {
      lines.push({
        ...base,
        id: `CASH:${r.bookId}`,
        dealType: 'CASH',
        knownRate: rateFor(r.bookId, 'CASH', deliveries, shop.supplyRate),
        left: r.cashIn - r.cashSettled,
      })
    }
  }
  return lines
}

/**
 * 받은 금액을 적으면 공급가(정가 × 공급률)로 몇 권인지 채워요. 위탁은 팔린 권수, 현매는 값을 받은 권수예요.
 * 금액이 딱 맞는 조합이 하나면 그대로, 여러 개면 고르게, 없으면 가장 가까운 권수를 채우고 차이를 보여 줘요.
 * 권수는 [−][+]로 언제든 고칠 수 있어요. 저장하면 받은 금액 그대로 기록돼요.
 * 2026-12-09 사용자: "정산에 입금대기는 하지말자 내가 정산등록을 하는거야" → 위탁·현매 같은 화면
 */
function SettlementForm({
  shop,
  stock,
  deliveries,
  settlements,
}: {
  shop: Shop
  stock: ShopStock[]
  deliveries: Delivery[]
  settlements: Settlement[]
}) {
  const navigate = useNavigate()
  const create = useCreateSettlement()
  const [paidOn, setPaidOn] = useState(today())
  const [amountText, setAmountText] = useState('')
  /** 직접 고친 권수. null이면 금액으로 찾은 권수 */
  const [manual, setManual] = useState<Record<string, number> | null>(null)
  /** 공급률을 모르는 책에 적은 공급률 */
  const [rates, setRates] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const ratesHintId = useId()

  const books = bookLines(shop, stock, deliveries)
  // 같은 서점에 위탁·현매가 섞였을 때만 줄마다 표시해요 (보통은 한 가지)
  const mixed = books.some((b) => b.dealType === 'CONSIGN') && books.some((b) => b.dealType === 'CASH')

  const rateOf = (b: BookLine): number | null => {
    if (b.knownRate !== null) return b.knownRate
    const v = numberOrNull(rates[b.id] ?? '')
    return v !== null && Number.isFinite(v) && v > 0 && v <= 100 ? v : null
  }
  const lines = books.map((b) => {
    const rate = rateOf(b)
    return { ...b, rate, unit: rate === null ? 0 : unitPrice(b.price, rate) }
  })

  const amount = Number(amountText) || 0
  // 서점에 책이 많아도 찾는 횟수에 한도가 있어서 그릴 때마다 찾아도 빨라요
  const found = findCounts(amount, lines)
  const counts = manual ?? found.counts
  const countOf = (id: string) => counts[id] ?? 0
  const computed = lines.reduce((sum, l) => sum + countOf(l.id) * l.unit, 0)
  const sold = lines.reduce((sum, l) => sum + countOf(l.id), 0)
  const diff = amount - computed
  const sameCounts = (a: Record<string, number>) => lines.every((l) => (a[l.id] ?? 0) === countOf(l.id))
  // 정산하면 남은 권수가 어떻게 바뀌는지 (위탁 판매중 / 정산 안 한 현매)
  const leftOf = (type: DealType) => {
    const of = lines.filter((l) => l.dealType === type)
    const before = of.reduce((sum, l) => sum + l.left, 0)
    return of.length > 0 ? { before, after: before - of.reduce((sum, l) => sum + countOf(l.id), 0) } : null
  }
  const consignLeft = leftOf('CONSIGN')
  const cashLeft = leftOf('CASH')

  const tone = amount === 0 ? 'idle' : diff === 0 ? 'ok' : 'warn'
  const status =
    amount === 0
      ? '받은 금액을 적으면 권수를 채워요.'
      : diff === 0
        ? '받은 금액과 딱 맞아요.'
        : `받은 금액이 ${won(Math.abs(diff))} ${diff > 0 ? '많아요' : '적어요'}.`
  let note = ''
  if (amount > 0) {
    if (manual) note = '권수를 직접 고쳤어요.'
    else if (found.exact.length === 1) note = '금액에 맞는 권수를 찾아서 채웠어요.'
    else if (found.exact.length > 1) note = '금액이 맞는 조합이 여러 가지예요. 서점에서 받은 내역과 맞는 것을 골라 주세요.'
    else note = '딱 맞는 권수가 없어서 가장 가까운 권수를 채웠어요. 서점 수수료나 반올림 때문일 수 있어요.'
    if (diff !== 0 && sold > 0) note += ' 저장하면 받은 금액 그대로 기록돼요.'
  }

  function setCount(id: string, v: number) {
    setManual({ ...counts, [id]: v })
  }

  async function save() {
    setError(null)
    if (!paidOn) return setError('받은 날을 골라 주세요.')
    if (amount <= 0) return setError('받은 금액을 적어 주세요.')
    const soldLines = lines.filter((l) => countOf(l.id) > 0)
    if (soldLines.length === 0) return setError('정산할 책을 1권 이상 골라 주세요.')
    const noRate = soldLines.find((l) => l.rate === null)
    if (noRate) return setError(`${noRate.title} 공급률을 적어 주세요.`)
    const shares = splitAmount(
      amount,
      soldLines.map((l) => ({ id: l.id, computed: countOf(l.id) * l.unit })),
    )
    try {
      await create.mutateAsync({
        shopId: shop.shopId,
        paidOn,
        periodStart: periodStartFor(paidOn, settlements, deliveries),
        items: soldLines.map((l) => ({
          bookId: l.bookId,
          dealType: l.dealType,
          soldQuantity: countOf(l.id),
          amount: shares[l.id],
        })),
      })
      const cashSold = soldLines.filter((l) => l.dealType === 'CASH').reduce((sum, l) => sum + countOf(l.id), 0)
      const state: SettledState = {
        settled: {
          consign: soldLines.some((l) => l.dealType === 'CONSIGN') ? (consignLeft ?? undefined) : undefined,
          cash: cashSold > 0 ? cashSold : undefined,
        },
      }
      navigate(`/shops/${shop.shopId}`, { replace: true, state })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  if (lines.length === 0) {
    return (
      <div className="page">
        <PageHeader title={`${shop.name} 정산`} back="/settlements" />
        <div className="card empty">
          <p>이 서점은 정산할 책이 없어요.</p>
          <Link to={`/shops/${shop.shopId}`} className="btn btn-outline">
            서점 기록 보기
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader title={`${shop.name} 정산`} back="/settlements" />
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
              <input
                id={id}
                className="input num"
                type="date"
                required
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
              />
            )}
          </Field>
          <Field label="받은 금액" required hint="통장에 들어온 금액 그대로 적어요.">
            {(id) => (
              <div className="input-suffix">
                <input
                  id={id}
                  className="input num"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="예: 52,500"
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
          <h2 className="section-title">{consignLeft ? '팔린 책' : '정산할 책'}</h2>
          <span id={ratesHintId} className="muted" style={{ fontSize: 12 }}>
            공급가 = 정가 × 공급률
          </span>
        </div>
        <ul className="settle-books" aria-describedby={ratesHintId}>
          {lines.map((l) => {
            const n = countOf(l.id)
            const cash = l.dealType === 'CASH'
            return (
              <li key={l.id} className="card settle-book">
                <div className="settle-book-head">
                  <span className="book-title">
                    {l.title}
                    {mixed && <span className="settle-book-tag">{cash ? '현매' : '위탁'}</span>}
                  </span>
                  <Stepper label={l.title} min={0} max={l.left} value={n} onChange={(v) => setCount(l.id, v)} />
                </div>
                {l.knownRate !== null ? (
                  <span className="num muted settle-book-price">
                    {won(l.price)} × {l.knownRate}% = {won(l.unit)}
                  </span>
                ) : (
                  <div className="settle-rate">
                    <span className="num muted settle-book-price">{won(l.price)} ×</span>
                    <div className="input-suffix">
                      <input
                        aria-label={`${l.title} 공급률`}
                        className="input num"
                        inputMode="decimal"
                        placeholder="공급률"
                        value={rates[l.id] ?? ''}
                        onChange={(e) => setRates((r) => ({ ...r, [l.id]: e.target.value }))}
                      />
                      <span>%</span>
                    </div>
                    {l.rate !== null && <span className="num muted settle-book-price">= {won(l.unit)}</span>}
                  </div>
                )}
                <div className="settle-book-foot num">
                  <span>{cash ? `정산 안 한 현매 ${num(l.left)}권` : `남은 ${num(l.left)}권`}</span>
                  <span className={n > 0 ? undefined : 'muted'}>
                    {n > 0 ? `${num(n)}권 × ${num(l.unit)} = ${won(n * l.unit)}` : cash ? '정산 안 함' : '안 팔림'}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>

        <section className="card settle-sum" aria-live="polite">
          <div className="settle-sum-row">
            <span className="muted">
              계산한 금액 · <span className="num">{num(sold)}권</span>
            </span>
            <span className="num settle-sum-total">{won(computed)}</span>
          </div>
          <p className="settle-status" data-tone={tone}>
            {status}
          </p>
          {note && <p className="muted settle-note">{note}</p>}
          {found.exact.length > 1 && (
            <div className="chip-row" role="group" aria-label="금액이 맞는 조합">
              {found.exact.map((combo, i) => (
                <button
                  key={i}
                  type="button"
                  className="check-pill"
                  aria-pressed={sameCounts(combo)}
                  onClick={() => setManual(combo)}
                >
                  {lines
                    .filter((l) => (combo[l.id] ?? 0) > 0)
                    .map((l) => `${l.title} ${combo[l.id]}권`)
                    .join(' · ')}
                </button>
              ))}
            </div>
          )}
          {consignLeft && (
            <div className="settle-after">
              <span>정산하면 판매중</span>
              <span className="num">
                {num(consignLeft.before)}권 → <strong className="settle-left">{num(consignLeft.after)}권</strong>
              </span>
            </div>
          )}
          {cashLeft && (
            <div className="settle-after">
              <span>정산 안 한 현매</span>
              <span className="num">
                {num(cashLeft.before)}권 → <strong>{num(cashLeft.after)}권</strong>
              </span>
            </div>
          )}
        </section>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={create.isPending}>
          {create.isPending ? '저장하는 중…' : '정산 저장'}
        </button>
      </form>
    </div>
  )
}
