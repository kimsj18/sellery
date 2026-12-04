import { useState } from 'react'
import { toAppError } from '../../api/errors'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { DEAL_LABEL } from '../../lib/format'
import { useShops } from './hooks'
import { ShopForm } from './ShopForm'

export function ShopsPage() {
  const { data: shops, isPending, error } = useShops()
  const [adding, setAdding] = useState(false)

  return (
    <div className="page">
      <PageHeader
        title="서점"
        action={
          !adding && (
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              <Icon name="plus" size={18} strokeWidth={2} />
              서점 추가
            </button>
          )
        }
      />

      {adding && <ShopForm onCreated={() => setAdding(false)} onCancel={() => setAdding(false)} />}

      {isPending && <p className="muted">불러오는 중…</p>}
      {error && (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      )}

      {shops && shops.length === 0 && !adding && (
        <div className="card empty">
          <p>책을 보내는 서점을 등록해 두면 입고할 때 골라 쓸 수 있어요.</p>
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            첫 서점 추가하기
          </button>
        </div>
      )}

      {shops?.map((shop) => (
        <article key={shop.shopId} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 className="book-title" style={{ fontSize: 18 }}>
              {shop.name}
            </h2>
            <span className="badge">
              {DEAL_LABEL[shop.dealType]}
              {shop.supplyRate !== null && ` · ${shop.supplyRate}%`}
            </span>
          </div>
          {(shop.phone || shop.memo) && (
            <p className="muted" style={{ fontSize: 13 }}>
              {[shop.phone, shop.memo].filter(Boolean).join(' · ')}
            </p>
          )}
        </article>
      ))}
    </div>
  )
}
