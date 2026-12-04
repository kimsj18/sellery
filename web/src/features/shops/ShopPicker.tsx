import { useState } from 'react'
import type { Shop } from '../../api/types'
import { DEAL_LABEL } from '../../lib/format'
import { useShops } from './hooks'
import { ShopForm } from './ShopForm'

const NEW = 'new'

/** 입고하기 화면에서 서점 고르기. 처음이면 그 자리에서 서점을 추가해요. */
export function ShopPicker({ value, onChange }: { value: Shop | null; onChange: (shop: Shop) => void }) {
  const { data: shops, isPending } = useShops()
  const [adding, setAdding] = useState(false)
  const noShops = shops?.length === 0

  if (adding || noShops) {
    return (
      <div className="field">
        {noShops && !adding && <span className="label">아직 등록한 서점이 없어요. 먼저 서점을 추가해요.</span>}
        <ShopForm
          onCreated={(shop) => {
            onChange(shop)
            setAdding(false)
          }}
          onCancel={noShops ? undefined : () => setAdding(false)}
        />
      </div>
    )
  }

  return (
    <div className="field">
      <label htmlFor="shop-picker">서점</label>
      <select
        id="shop-picker"
        className="input book-title"
        style={{ fontSize: 18, minHeight: 56 }}
        disabled={isPending}
        value={value?.shopId ?? ''}
        onChange={(e) => {
          if (e.target.value === NEW) return setAdding(true)
          const shop = shops?.find((s) => s.shopId === Number(e.target.value))
          if (shop) onChange(shop)
        }}
      >
        <option value="" disabled>
          {isPending ? '불러오는 중…' : '서점을 골라요'}
        </option>
        {shops?.map((s) => (
          <option key={s.shopId} value={s.shopId}>
            {s.name}
          </option>
        ))}
        <option value={NEW}>+ 새 서점 추가</option>
      </select>
      {value && (
        <span className="hint">
          기본 {DEAL_LABEL[value.dealType]}
          {value.supplyRate !== null ? ` · 공급률 ${value.supplyRate}%` : ' · 공급률 없음'}
        </span>
      )}
    </div>
  )
}
