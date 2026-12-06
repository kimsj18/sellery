import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { DealType, Delivery, DeliveryType, Shop } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { Field } from '../../components/Field'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { Segmented } from '../../components/Segmented'
import { DELIVERY_LABEL, num, numberOrNull, textOrNull, today } from '../../lib/format'
import { useBooks } from '../books/hooks'
import { useShops } from '../shops/hooks'
import { ShopPicker } from '../shops/ShopPicker'
import { useCreateDeliveries, useDeleteDelivery, useDelivery, useUpdateDelivery } from './hooks'
import { ItemRow, type DeliveryItem } from './ItemRow'

let nextKey = 1
const newItem = (bookId: number | null = null, quantity = 1): DeliveryItem => ({ key: nextKey++, bookId, quantity })

/** 입고하기(/deliveries/new)와 입고 고치기(/deliveries/:deliveryId/edit)를 같이 해요. */
export function DeliveryFormPage() {
  const { deliveryId } = useParams()
  return deliveryId === undefined ? <DeliveryForm /> : <DeliveryEditLoader key={deliveryId} deliveryId={Number(deliveryId)} />
}

/** 고칠 기록과 서점 목록을 불러온 다음 입력칸을 채워서 보여 줘요. */
function DeliveryEditLoader({ deliveryId }: { deliveryId: number }) {
  const { data: delivery, error } = useDelivery(deliveryId)
  const { data: shops, error: shopsError } = useShops()

  if (delivery && shops && delivery.bookId !== null) {
    return <DeliveryForm delivery={delivery} initialShop={shops.find((s) => s.shopId === delivery.shopId) ?? null} />
  }

  const problem = delivery?.bookId === null ? '굿즈 입고는 아직 고칠 수 없어요.' : error ?? shopsError
  return (
    <div className="page">
      <PageHeader title="입고 고치기" back="/deliveries" />
      {problem ? (
        <p className="form-error" role="alert">
          {typeof problem === 'string' ? problem : toAppError(problem).message}
        </p>
      ) : (
        <p className="muted">불러오는 중…</p>
      )}
    </div>
  )
}

/** delivery가 있으면 고치기예요. 고칠 때는 책 한 권(저장된 한 줄)만 다뤄요. */
function DeliveryForm({ delivery, initialShop = null }: { delivery?: Delivery; initialShop?: Shop | null }) {
  const navigate = useNavigate()
  const { data: books, isPending: booksPending } = useBooks()
  const createDeliveries = useCreateDeliveries()
  const updateDelivery = useUpdateDelivery()
  const deleteDelivery = useDeleteDelivery()
  const editing = delivery !== undefined

  const [deliveryType, setDeliveryType] = useState<DeliveryType>(delivery?.deliveryType ?? 'IN')
  const [shop, setShop] = useState<Shop | null>(initialShop)
  const [dealType, setDealType] = useState<DealType>(delivery?.dealType ?? 'CONSIGN')
  const [deliveredOn, setDeliveredOn] = useState(delivery?.deliveredOn ?? today())
  const [supplyRate, setSupplyRate] = useState(delivery?.supplyRate == null ? '' : String(delivery.supplyRate))
  const [items, setItems] = useState<DeliveryItem[]>(() => [
    delivery ? newItem(delivery.bookId, delivery.quantity) : newItem(),
  ])
  const [memo, setMemo] = useState(delivery?.memo ?? '')
  const [error, setError] = useState<string | null>(null)
  const saving = createDeliveries.isPending || updateDelivery.isPending

  // 서점을 고르면 그 서점의 기본 거래 방식·공급률로 채워요.
  function pickShop(s: Shop) {
    setShop(s)
    setDealType(s.dealType)
    setSupplyRate(s.supplyRate === null ? '' : String(s.supplyRate))
  }

  // 고칠 때 "내 재고"는 이 기록을 빼기 전 수량으로 보여 줘요. (이미 보낸 부수가 재고에서 빠져 있어서)
  const rowBooks = (books ?? []).map((b) =>
    delivery && b.bookId === delivery.bookId
      ? { ...b, stock: b.stock + (delivery.deliveryType === 'IN' ? delivery.quantity : -delivery.quantity) }
      : b,
  )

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

    const common = { shopId: shop.shopId, deliveryType, dealType, deliveredOn, supplyRate: rate, memo: textOrNull(memo) }
    try {
      if (delivery) {
        await updateDelivery.mutateAsync({
          ...common,
          deliveryId: delivery.deliveryId,
          bookId: chosen[0].bookId!,
          quantity: chosen[0].quantity,
        })
      } else {
        await createDeliveries.mutateAsync({
          ...common,
          items: chosen.map((i) => ({ bookId: i.bookId!, quantity: i.quantity })),
        })
      }
      navigate('/deliveries', { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  if (!editing && !booksPending && books?.length === 0) {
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
      <PageHeader title={editing ? `${label} 고치기` : `${label}하기`} back="/deliveries" />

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
              books={rowBooks}
              takenIds={takenIds}
              deliveryType={deliveryType}
              onChange={(next) => setItems((list) => list.map((i) => (i.key === next.key ? next : i)))}
              onRemove={items.length > 1 ? () => setItems((list) => list.filter((i) => i.key !== item.key)) : undefined}
            />
          ))}
          {editing ? (
            <p className="muted" style={{ fontSize: 13, padding: '10px 0' }}>
              한 번에 여러 권을 기록했어도 책마다 따로 고쳐요.
            </p>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-block"
              disabled={books !== undefined && takenIds.size >= books.length}
              onClick={() => setItems((list) => [...list, newItem()])}
            >
              <Icon name="plus" size={18} strokeWidth={2} />책 더하기
            </button>
          )}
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

        {delivery && (
          <DeleteButton
            label="이 기록 지우기"
            warning="지우면 재고와 서점 수량이 다시 계산돼요."
            onDelete={async () => {
              await deleteDelivery.mutateAsync(delivery.deliveryId)
              navigate('/deliveries', { replace: true })
            }}
          />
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
          <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
            {saving ? '저장하는 중…' : editing ? '고친 내용 저장' : `${label} 기록하기`}
          </button>
        </div>
      </form>
    </div>
  )
}
