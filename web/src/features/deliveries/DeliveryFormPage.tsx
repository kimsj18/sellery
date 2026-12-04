import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toAppError } from '../../api/errors'
import type { DealType, DeliveryType, Shop } from '../../api/types'
import { Field } from '../../components/Field'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { Segmented } from '../../components/Segmented'
import { DELIVERY_LABEL, num, numberOrNull, textOrNull, today } from '../../lib/format'
import { useBooks } from '../books/hooks'
import { ShopPicker } from '../shops/ShopPicker'
import { useCreateDeliveries } from './hooks'
import { ItemRow, type DeliveryItem } from './ItemRow'

let nextKey = 1
const newItem = (): DeliveryItem => ({ key: nextKey++, bookId: null, quantity: 1 })

export function DeliveryFormPage() {
  const navigate = useNavigate()
  const { data: books, isPending: booksPending } = useBooks()
  const createDeliveries = useCreateDeliveries()

  const [deliveryType, setDeliveryType] = useState<DeliveryType>('IN')
  const [shop, setShop] = useState<Shop | null>(null)
  const [dealType, setDealType] = useState<DealType>('CONSIGN')
  const [deliveredOn, setDeliveredOn] = useState(today)
  const [supplyRate, setSupplyRate] = useState('')
  const [items, setItems] = useState<DeliveryItem[]>(() => [newItem()])
  const [memo, setMemo] = useState('')
  const [error, setError] = useState<string | null>(null)

  // 서점을 고르면 그 서점의 기본 거래 방식·공급률로 채워요.
  function pickShop(s: Shop) {
    setShop(s)
    setDealType(s.dealType)
    setSupplyRate(s.supplyRate === null ? '' : String(s.supplyRate))
  }

  const chosen = items.filter((i) => i.bookId !== null)
  const totalQuantity = chosen.reduce((sum, i) => sum + i.quantity, 0)
  const rate = numberOrNull(supplyRate)
  const supplyTotal =
    rate !== null && !Number.isNaN(rate) && books
      ? chosen.reduce((sum, i) => {
          const price = books.find((b) => b.bookId === i.bookId)?.price ?? 0
          return sum + Math.round((i.quantity * price * rate) / 100)
        }, 0)
      : null
  const label = DELIVERY_LABEL[deliveryType]

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!shop) return setError('서점을 골라 주세요.')
    if (chosen.length === 0) return setError('보낼 책을 골라 주세요.')
    if (chosen.some((i) => !Number.isInteger(i.quantity) || i.quantity <= 0)) return setError('부수는 1 이상이에요.')
    if (rate !== null && (Number.isNaN(rate) || rate < 0 || rate > 100)) return setError('공급률은 0~100 사이 숫자예요.')

    try {
      await createDeliveries.mutateAsync({
        shopId: shop.shopId,
        deliveryType,
        dealType,
        deliveredOn,
        supplyRate: rate,
        memo: textOrNull(memo),
        items: chosen.map((i) => ({ bookId: i.bookId!, quantity: i.quantity })),
      })
      navigate('/deliveries', { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  if (!booksPending && books?.length === 0) {
    return (
      <div className="page">
        <PageHeader title="입고하기" back="/deliveries" />
        <div className="card empty">
          <p>입고하려면 먼저 책을 등록해 주세요.</p>
          <Link to="/books/new" className="btn btn-primary">
            책 등록하기
          </Link>
        </div>
      </div>
    )
  }

  const takenIds = new Set(chosen.map((i) => i.bookId!))

  return (
    <div className="page">
      <PageHeader title={`${label}하기`} back="/deliveries" />

      <form className="form" onSubmit={onSubmit}>
        <Segmented
          label="구분"
          value={deliveryType}
          onChange={setDeliveryType}
          options={[
            { value: 'IN', label: '입고' },
            { value: 'RETURN', label: '반품' },
          ]}
        />

        <ShopPicker value={shop} onChange={pickShop} />

        <div className="grid-2">
          <div className="field">
            <span className="label">거래 방식</span>
            <Segmented
              label="거래 방식"
              variant="pills"
              value={dealType}
              onChange={setDealType}
              options={[
                { value: 'CONSIGN', label: '위탁' },
                { value: 'CASH', label: '현매' },
              ]}
            />
          </div>
          <Field label={deliveryType === 'IN' ? '보낸 날' : '돌려받은 날'} required>
            {(id) => (
              <input
                id={id}
                className="input num"
                type="date"
                required
                value={deliveredOn}
                onChange={(e) => setDeliveredOn(e.target.value)}
              />
            )}
          </Field>
        </div>

        <section className="card" style={{ paddingTop: 10, paddingBottom: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 className="section-title">{deliveryType === 'IN' ? '보낼 책' : '돌려받은 책'}</h2>
            <div className="input-suffix" style={{ width: 120 }}>
              <label htmlFor="supply-rate" className="sr-only">
                공급률
              </label>
              <input
                id="supply-rate"
                className="input num"
                inputMode="decimal"
                placeholder="공급률"
                style={{ minHeight: 40 }}
                value={supplyRate}
                onChange={(e) => setSupplyRate(e.target.value)}
              />
              <span>%</span>
            </div>
          </div>
          {items.map((item) => (
            <ItemRow
              key={item.key}
              item={item}
              books={books ?? []}
              takenIds={takenIds}
              deliveryType={deliveryType}
              onChange={(next) => setItems((list) => list.map((i) => (i.key === next.key ? next : i)))}
              onRemove={items.length > 1 ? () => setItems((list) => list.filter((i) => i.key !== item.key)) : undefined}
            />
          ))}
          <button
            type="button"
            className="btn btn-ghost btn-block"
            disabled={books !== undefined && takenIds.size >= books.length}
            onClick={() => setItems((list) => [...list, newItem()])}
          >
            <Icon name="plus" size={18} strokeWidth={2} />책 더하기
          </button>
        </section>

        <Field label="메모">
          {(id) => (
            <input
              id={id}
              className="input"
              placeholder="담당자, 송장 번호 등"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          )}
        </Field>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="sticky-footer">
          <div className="summary">
            <span>
              {chosen.length}종 · <strong>{num(totalQuantity)}</strong>부
            </span>
            {supplyTotal !== null && (
              <span>
                공급가 <strong style={{ fontSize: 17 }}>{num(supplyTotal)}</strong>원
              </span>
            )}
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={createDeliveries.isPending}>
            {createDeliveries.isPending ? '저장하는 중…' : `${label} 기록하기`}
          </button>
        </div>
      </form>
    </div>
  )
}
