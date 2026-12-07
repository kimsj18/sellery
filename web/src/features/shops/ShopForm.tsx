import { useState } from 'react'
import { toAppError } from '../../api/errors'
import type { DealType, Shop } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { Field } from '../../components/Field'
import { MemoField } from '../../components/MemoField'
import { Segmented } from '../../components/Segmented'
import { numberOrNull, textOrNull } from '../../lib/format'
import { useCreateShop, useDeleteShop, useUpdateShop } from './hooks'

/**
 * 서점 추가·고치기. 서점 화면과 입고하기 화면에서 같이 써요.
 * shop이 있으면 고치기예요. onDeleted를 넘기면 지우기 버튼도 보여요.
 * 입고하기 화면 안에 들어가기 때문에 <form>을 쓰지 않아요(폼 안에 폼은 안 돼요).
 */
export function ShopForm({
  shop,
  onSaved,
  onCancel,
  onDeleted,
}: {
  shop?: Shop
  onSaved: (shop: Shop) => void
  onCancel?: () => void
  onDeleted?: () => void
}) {
  const createShop = useCreateShop()
  const updateShop = useUpdateShop()
  const deleteShop = useDeleteShop()
  const [name, setName] = useState(shop?.name ?? '')
  const [dealType, setDealType] = useState<DealType>(shop?.dealType ?? 'CONSIGN')
  const [supplyRate, setSupplyRate] = useState(shop?.supplyRate == null ? '' : String(shop.supplyRate))
  const [taxInvoice, setTaxInvoice] = useState(shop?.taxInvoice ?? false)
  const [phone, setPhone] = useState(shop?.phone ?? '')
  const [memo, setMemo] = useState(shop?.memo ?? '')
  const [error, setError] = useState<string | null>(null)
  const saving = createShop.isPending || updateShop.isPending

  async function save() {
    setError(null)
    const rate = numberOrNull(supplyRate)
    if (!name.trim()) return setError('서점 이름을 적어 주세요.')
    if (rate !== null && (Number.isNaN(rate) || rate < 0 || rate > 100)) return setError('공급률은 0~100 사이 숫자예요.')
    const input = {
      name: name.trim(),
      dealType,
      supplyRate: rate,
      taxInvoice,
      phone: textOrNull(phone),
      memo: textOrNull(memo),
    }
    try {
      const saved = shop
        ? await updateShop.mutateAsync({ shopId: shop.shopId, input })
        : await createShop.mutateAsync(input)
      onSaved(saved)
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <div className="card form">
      <h2 className="section-title">{shop ? '서점 고치기' : '새 서점'}</h2>
      <Field label="서점 이름" required>
        {(id) => (
          <input
            id={id}
            className="input"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                save()
              }
            }}
          />
        )}
      </Field>
      <div className="grid-2">
        <div className="field">
          <span className="label">기본 거래 방식</span>
          <Segmented
            label="기본 거래 방식"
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
        <Field label="기본 공급률">
          {(id) => (
            <div className="input-suffix">
              <input
                id={id}
                className="input num"
                inputMode="decimal"
                placeholder="65"
                value={supplyRate}
                onChange={(e) => setSupplyRate(e.target.value)}
              />
              <span>%</span>
            </div>
          )}
        </Field>
      </div>
      <Field label="연락처">
        {(id) => (
          <input id={id} className="input" type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
        )}
      </Field>
      <Field label="메모">
        {(id) => <MemoField id={id} placeholder="담당자, 정산일, 입고 조건 등" value={memo} onChange={setMemo} />}
      </Field>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        {onCancel && (
          <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={onCancel}>
            취소
          </button>
        )}
        <button type="button" className="btn btn-primary" style={{ flex: 2 }} disabled={saving} onClick={save}>
          {saving ? '저장하는 중…' : '서점 저장'}
        </button>
      </div>
      {shop && onDeleted && (
        <DeleteButton
          label="이 서점 지우기"
          warning="입고·정산 기록이 있는 서점은 지울 수 없어요."
          onDelete={async () => {
            await deleteShop.mutateAsync(shop.shopId)
            onDeleted()
          }}
        />
      )}
    </div>
  )
}
