import { useState } from 'react'
import { Link } from 'react-router'
import { toAppError } from '../../api/errors'
import { Icon } from '../../components/Icon'
import { DeliveryTabs } from '../../app/SectionTabs'
import { PageHeader } from '../../components/PageHeader'
import { DEAL_LABEL } from '../../lib/format'
import { useShops } from './hooks'
import { ShopForm } from './ShopForm'

/** 서점 목록 (/shops): 이름과 거래 방식만. 누르면 서점 화면에서 자세히 봐요. */
export function ShopsPage() {
  const { data: shops, isPending, error } = useShops()
  const [adding, setAdding] = useState(false)

  function startAdding() {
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

      {shops?.map((shop) => (
        <Link
          key={shop.shopId}
          to={`/shops/${shop.shopId}`}
          className="card card-link"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
        >
          <span className="book-title" style={{ fontSize: 18, minWidth: 0, overflowWrap: 'anywhere' }}>
            {shop.name}
          </span>
          <span className="muted" style={{ fontSize: 13, flexShrink: 0 }}>
            {DEAL_LABEL[shop.dealType]}
          </span>
        </Link>
      ))}
    </div>
  )
}
