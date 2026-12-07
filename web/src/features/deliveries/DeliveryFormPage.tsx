import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { DealType, Delivery, DeliveryType, Shop } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { Field } from '../../components/Field'
import { Icon } from '../../components/Icon'
import { MemoField } from '../../components/MemoField'
import { PageHeader } from '../../components/PageHeader'
import { Segmented } from '../../components/Segmented'
import { DELIVERY_LABEL, num, textOrNull, today } from '../../lib/format'
import { useBooks } from '../books/hooks'
import { useShops } from '../shops/hooks'
import { ShopPicker } from '../shops/ShopPicker'
import { useCreateDeliveries, useDeleteDelivery, useDelivery, useUpdateDelivery } from './hooks'
import { ItemRow, type DeliveryItem } from './ItemRow'

let nextKey = 1
/** 샘플은 "샘플도 보냄"을 켜면 1부부터 시작해요. */
const newItem = (bookId: number | null = null, quantity = 1, sampleQuantity = 1): DeliveryItem => ({
  key: nextKey++,
  bookId,
  quantity,
  sampleQuantity,
})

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

  const problem = delivery?.bookId === null ? '굿즈 입고는 아직 수정할 수 없어요.' : error ?? shopsError
  return (
    <div className="page">
      <PageHeader title="입고 수정" back={`/deliveries/${deliveryId}`} />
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
  // 샘플은 보낼 때도 있고 안 보낼 때도 있어서 평소엔 꺼 둬요.
  const [withSample, setWithSample] = useState((delivery?.sampleQuantity ?? 0) > 0)
  const [items, setItems] = useState<DeliveryItem[]>(() => [
    delivery ? newItem(delivery.bookId, delivery.quantity, delivery.sampleQuantity || 1) : newItem(),
  ])
  // 세금계산서 발행 여부. 서점을 고르면 그 서점 기본값으로 채워요.
  const [taxInvoice, setTaxInvoice] = useState(delivery?.taxInvoice ?? initialShop?.taxInvoice ?? false)
  const [memo, setMemo] = useState(delivery?.memo ?? '')
  const [error, setError] = useState<string | null>(null)
  // 빠뜨린 칸: 빨갛게 보여 주고 그 칸으로 올라가요. (2026-12-07 사용자: "입력안한거 있으면 css적으로 보기 쉽게")
  const [missingShop, setMissingShop] = useState(false)
  const [missingItemKey, setMissingItemKey] = useState<number | null>(null)
  const saving = createDeliveries.isPending || updateDelivery.isPending

  // 서점을 고르면 그 서점의 기본 거래 방식·세금계산서 발행 여부로 채워요.
  function pickShop(s: Shop) {
    setShop(s)
    setDealType(s.dealType)
    setTaxInvoice(s.taxInvoice)
    setMissingShop(false)
  }

  /** 빠뜨린 칸으로 화면을 옮기고 커서를 둬요. */
  function showMissing(elementId: string) {
    const el = document.getElementById(elementId)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el?.focus({ preventScroll: true })
  }

  // 공급률은 입력받지 않고 서점 설정을 그대로 저장해요. (2026-12-07 사용자: "서점에서 공급률을 설정하기에 입고하기에는 굳이 입력 안해도됨")
  // 고칠 때 서점을 그대로 두면 그때 저장한 공급률을 지켜요. 나중에 서점 공급률을 바꿔도 지난 입고는 그대로예요.
  const rate =
    delivery && shop?.shopId === delivery.shopId
      ? (delivery.supplyRate ?? shop.supplyRate)
      : (shop?.supplyRate ?? null)

  // 샘플은 입고에만 있어요.
  const showSample = deliveryType === 'IN' && withSample

  // 고칠 때 "내 재고"는 이 기록을 빼기 전 수량으로 보여 줘요. (이미 보낸 부수·샘플이 재고에서 빠져 있어서)
  const rowBooks = (books ?? []).map((b) =>
    delivery && b.bookId === delivery.bookId
      ? {
          ...b,
          stock:
            b.stock +
            (delivery.deliveryType === 'IN' ? delivery.quantity + delivery.sampleQuantity : -delivery.quantity),
        }
      : b,
  )

  const chosen = items.filter((i) => i.bookId !== null)
  const totalQuantity = chosen.reduce((sum, i) => sum + i.quantity, 0)
  const totalSample = showSample ? chosen.reduce((sum, i) => sum + i.sampleQuantity, 0) : 0
  const supplyTotal =
    rate !== null && books
      ? chosen.reduce((sum, i) => {
          const price = books.find((b) => b.bookId === i.bookId)?.price ?? 0
          return sum + Math.round((i.quantity * price * rate) / 100)
        }, 0)
      : null
  const label = DELIVERY_LABEL[deliveryType]

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!shop) {
      setMissingShop(true)
      return showMissing('shop-picker')
    }
    if (chosen.length === 0) {
      setMissingItemKey(items[0].key)
      return showMissing(`item-${items[0].key}`)
    }
    if (chosen.some((i) => !Number.isInteger(i.quantity) || i.quantity <= 0)) return setError('부수는 1 이상이에요.')
    if (showSample && chosen.some((i) => !Number.isInteger(i.sampleQuantity) || i.sampleQuantity < 0))
      return setError('샘플은 0 이상이에요.')

    const common = {
      shopId: shop.shopId,
      deliveryType,
      dealType,
      deliveredOn,
      supplyRate: rate,
      taxInvoice,
      memo: textOrNull(memo),
    }
    try {
      if (delivery) {
        await updateDelivery.mutateAsync({
          ...common,
          deliveryId: delivery.deliveryId,
          bookId: chosen[0].bookId!,
          quantity: chosen[0].quantity,
          sampleQuantity: showSample ? chosen[0].sampleQuantity : 0,
        })
        // 고친 다음에는 그 기록 보기로 돌아가요.
        return navigate(`/deliveries/${delivery.deliveryId}`, { replace: true })
      } else {
        await createDeliveries.mutateAsync({
          ...common,
          items: chosen.map((i) => ({
            bookId: i.bookId!,
            quantity: i.quantity,
            sampleQuantity: showSample ? i.sampleQuantity : 0,
          })),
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
      <PageHeader
        title={editing ? `${label} 수정` : `${label}하기`}
        back={delivery ? `/deliveries/${delivery.deliveryId}` : '/deliveries'}
      />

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

        <ShopPicker value={shop} onChange={pickShop} invalid={missingShop} />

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
            <label className="check-pill" style={{ alignSelf: 'flex-start' }}>
              <input type="checkbox" checked={taxInvoice} onChange={(e) => setTaxInvoice(e.target.checked)} />
              세금계산서 발행
            </label>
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
            {deliveryType === 'IN' && (
              <label className="check-pill">
                <input type="checkbox" checked={withSample} onChange={(e) => setWithSample(e.target.checked)} />
                샘플도 보냄
              </label>
            )}
          </div>
          {items.map((item) => (
            <ItemRow
              key={item.key}
              item={item}
              books={rowBooks}
              takenIds={takenIds}
              deliveryType={deliveryType}
              withSample={showSample}
              invalid={item.key === missingItemKey}
              onChange={(next) => {
                if (next.bookId !== null && item.key === missingItemKey) setMissingItemKey(null)
                setItems((list) => list.map((i) => (i.key === next.key ? next : i)))
              }}
              onRemove={items.length > 1 ? () => setItems((list) => list.filter((i) => i.key !== item.key)) : undefined}
            />
          ))}
          {editing ? (
            <p className="muted" style={{ fontSize: 13, padding: '10px 0' }}>
              한 번에 여러 권을 기록했어도 책마다 따로 수정해요.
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
          {(id) => <MemoField id={id} placeholder="담당자, 송장 번호, 입고 조건 등" value={memo} onChange={setMemo} />}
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
              {totalSample > 0 && <span className="muted"> · 샘플 {num(totalSample)}부</span>}
            </span>
            {supplyTotal !== null ? (
              <span>
                <span className="muted num">{rate}%</span> 공급가 <strong style={{ fontSize: 17 }}>{num(supplyTotal)}</strong>원
              </span>
            ) : (
              shop && (
                <span className="muted" style={{ fontSize: 13 }}>
                  서점에 공급률을 정하면 공급가가 보여요
                </span>
              )
            )}
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
            {saving ? '저장하는 중…' : editing ? '수정한 내용 저장' : `${label} 기록하기`}
          </button>
        </div>
      </form>
    </div>
  )
}
