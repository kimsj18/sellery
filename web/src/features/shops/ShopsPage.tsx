import { useState } from 'react'
import { toAppError } from '../../api/errors'
import { Icon } from '../../components/Icon'
import { DeliveryTabs } from '../../app/SectionTabs'
import { PageHeader } from '../../components/PageHeader'
import { DEAL_LABEL } from '../../lib/format'
import { useShops } from './hooks'
import { ShopForm } from './ShopForm'

export function ShopsPage() {
  const { data: shops, isPending, error } = useShops()
  const [adding, setAdding] = useState(false)
  /** 고치는 중인 서점. 한 번에 하나만 열려요. */
  const [editingId, setEditingId] = useState<number | null>(null)

  function startAdding() {
    setEditingId(null)
    setAdding(true)
  }

  return (
    <div className="page">
      <PageHeader
        title="입고"
        action={
          !adding && (
            <button type="button" className="btn btn-primary" onClick={startAdding}>
              <Icon name="plus" size={18} strokeWidth={2} />
              서점 추가
            </button>
          )
        }
      />
      <DeliveryTabs />

      {adding && <ShopForm onSaved={() => setAdding(false)} onCancel={() => setAdding(false)} />}

      {isPending && <p className="muted">불러오는 중…</p>}
      {error && (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      )}

      {shops && shops.length === 0 && !adding && (
        <div className="card empty">
          <p>책을 보내는 서점을 등록해 두면 입고할 때 골라 쓸 수 있어요.</p>
          <button type="button" className="btn btn-primary" onClick={startAdding}>
            첫 서점 추가하기
          </button>
        </div>
      )}

      {shops?.map((shop) =>
        shop.shopId === editingId ? (
          <ShopForm
            key={shop.shopId}
            shop={shop}
            onSaved={() => setEditingId(null)}
            onCancel={() => setEditingId(null)}
            onDeleted={() => setEditingId(null)}
          />
        ) : (
          <button
            key={shop.shopId}
            type="button"
            className="card card-link"
            style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
            onClick={() => {
              setAdding(false)
              setEditingId(shop.shopId)
            }}
          >
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, width: '100%' }}>
              <span className="book-title" style={{ fontSize: 18 }}>
                {shop.name}
              </span>
              <span className="badge">
                {DEAL_LABEL[shop.dealType]}
                {shop.supplyRate !== null && ` · ${shop.supplyRate}%`}
              </span>
            </span>
            {(shop.phone || shop.memo) && (
              <span className="muted" style={{ fontSize: 13 }}>
                {[shop.phone, shop.memo].filter(Boolean).join(' · ')}
              </span>
            )}
          </button>
        ),
      )}
    </div>
  )
}
