import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Shop } from '../../api/types'
import { MemoText } from '../../components/MemoField'
import { PageHeader } from '../../components/PageHeader'
import { DEAL_LABEL, num } from '../../lib/format'
import { DeliveryList } from '../deliveries/DeliveryList'
import { useDeliveries } from '../deliveries/hooks'
import { useShops, useShopStock } from './hooks'
import { ShopForm } from './ShopForm'

/**
 * 서점 보기 (/shops/:shopId): 서점 정보, 이 서점에 있는 책, 입고 기록.
 * 고치기는 이 화면 안에서 열려요.
 */
export function ShopPage() {
  const { shopId } = useParams()
  const { data: shops, error } = useShops()
  const shop = shops?.find((s) => s.shopId === Number(shopId))

  if (!shop) {
    return (
      <div className="page">
        <PageHeader title="서점" back="/shops" />
        {error ? (
          <p className="form-error" role="alert">
            {toAppError(error).message}
          </p>
        ) : shops ? (
          <p className="form-error" role="alert">
            서점을 찾을 수 없어요. 지워졌을 수 있어요.
          </p>
        ) : (
          <p className="muted">불러오는 중…</p>
        )}
      </div>
    )
  }
  return <ShopView key={shop.shopId} shop={shop} />
}

function ShopView({ shop }: { shop: Shop }) {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  // 입고 기록에서 책을 골라 놓고 들어오면(?book=4) 그 책 기록만 보여요.
  const [params] = useSearchParams()
  const bookParam = Number(params.get('book'))
  const bookId = Number.isInteger(bookParam) && bookParam > 0 ? bookParam : undefined
  const { data: stock } = useShopStock({ shopId: shop.shopId })
  const { data: deliveries } = useDeliveries({ shopId: shop.shopId, bookId })
  const filteredTitle = bookId ? stock?.find((r) => r.bookId === bookId)?.itemName : undefined
  // 위탁으로 남아 있거나 현매로 보낸 적이 있는 것만
  const items = (stock ?? []).filter((r) => r.remaining > 0 || r.cashIn > 0)

  return (
    <div className="page">
      <PageHeader
        title={shop.name}
        back="/shops"
        action={
          !editing && (
            <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>
              고치기
            </button>
          )
        }
      />

      {editing ? (
        <ShopForm
          shop={shop}
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
          onDeleted={() => navigate('/shops', { replace: true })}
        />
      ) : (
        <section className="card">
          <div className="card-meta">
            <span>기본 {DEAL_LABEL[shop.dealType]}</span>
            <span>{shop.taxInvoice ? '세금계산서 발행' : '세금계산서 안 함'}</span>
          </div>
          <dl className="info-rows">
            <div>
              <dt>기본 공급률</dt>
              <dd className="num">{shop.supplyRate !== null ? `${shop.supplyRate}%` : '정하지 않음'}</dd>
            </div>
            <div>
              <dt>연락처</dt>
              <dd className="num">
                {shop.phone ? <a href={`tel:${shop.phone.replace(/[^0-9+]/g, '')}`}>{shop.phone}</a> : <span className="muted">없음</span>}
              </dd>
            </div>
            <div className="info-block">
              <dt>메모</dt>
              <dd>{shop.memo ? <MemoText text={shop.memo} /> : <span className="muted">없음</span>}</dd>
            </div>
          </dl>
        </section>
      )}

      <section className="form" aria-label="이 서점에 있는 책">
        <h2 className="section-title">이 서점에 있는 책</h2>
        {items.length === 0 ? (
          <div className="card empty">
            <p>이 서점에 남은 책이 없어요.</p>
          </div>
        ) : (
          <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
            <ul className="plain-list">
              {items.map((r) => (
                <li key={`${r.bookId ?? 'g'}-${r.goodsId ?? 'b'}`} className="list-row">
                  {r.bookId !== null ? (
                    <Link to={`/books/${r.bookId}`} className="book-title link-plain" style={{ flex: 1, minWidth: 0, fontWeight: 600 }}>
                      {r.itemName}
                    </Link>
                  ) : (
                    <span style={{ flex: 1, minWidth: 0, fontWeight: 600 }}>{r.itemName}</span>
                  )}
                  <span className="num" style={{ textAlign: 'right', fontSize: 14 }}>
                    {r.consignIn > 0 && <span>위탁 남음 {num(r.remaining)}부</span>}
                    {r.consignIn > 0 && r.cashIn > 0 && <br />}
                    {r.cashIn > 0 && <span className="muted">현매 {num(r.cashIn)}부</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="form" aria-label="입고 기록">
        <div className="section-head">
          <h2 className="section-title">입고 기록</h2>
          <Link to="/deliveries/new" className="btn btn-ghost">
            입고하기
          </Link>
        </div>
        {bookId && (
          <div className="info-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span>
              <strong className="book-title">{filteredTitle ?? '고른 책'}</strong> 기록만 보는 중
            </span>
            <Link to={`/shops/${shop.shopId}`} replace className="btn btn-ghost">
              전체 보기
            </Link>
          </div>
        )}
        {deliveries && deliveries.length === 0 && (
          <div className="card empty">
            <p>아직 이 서점에 입고한 기록이 없어요.</p>
          </div>
        )}
        {deliveries && <DeliveryList rows={deliveries} sub={null} />}
      </section>
    </div>
  )
}
