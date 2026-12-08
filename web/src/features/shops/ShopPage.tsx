import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Shop } from '../../api/types'
import { MemoText } from '../../components/MemoField'
import { PageHeader } from '../../components/PageHeader'
import { DEAL_LABEL, num } from '../../lib/format'
import { DeliveryList } from '../deliveries/DeliveryList'
import { useDeliveries } from '../deliveries/hooks'
import { useSettlements } from '../settlements/hooks'
import type { SettledState } from '../settlements/SettlementFormPage'
import { SettlementList } from '../settlements/SettlementList'
import { useShops, useShopStock } from './hooks'
import { ShopForm } from './ShopForm'

/**
 * 서점 보기 (/shops/:shopId): 서점 정보, 이 서점에 있는 책, 정산 기록, 입고 기록.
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
  const { data: settlements } = useSettlements({ shopId: shop.shopId })
  // 정산을 막 저장하고 왔으면 무엇이 바뀌었는지 알려 줘요
  const settled = (useLocation().state as SettledState | null)?.settled
  // 정산 입력 화면 아래쪽에서 저장해도 안내가 보이게 맨 위로
  useEffect(() => {
    if (settled) window.scrollTo({ top: 0 })
  }, [settled])
  const filteredTitle = bookId ? stock?.find((r) => r.bookId === bookId)?.itemName : undefined
  // 위탁으로 남아 있거나 현매로 보낸 적이 있는 것만
  const items = (stock ?? []).filter((r) => r.remaining > 0 || r.cashIn > 0)
  const consign = (stock ?? []).filter((r) => r.consignIn > 0)
  const total = {
    sent: consign.reduce((sum, r) => sum + r.consignIn, 0),
    settled: consign.reduce((sum, r) => sum + r.settled, 0),
    left: consign.reduce((sum, r) => sum + Math.max(0, r.remaining), 0),
  }
  // 현매: 서점이 산 권수와 그중 정산(값을 받은) 권수
  const cash = {
    sent: (stock ?? []).reduce((sum, r) => sum + r.cashIn, 0),
    settled: (stock ?? []).reduce((sum, r) => sum + r.cashSettled, 0),
  }
  const cashLeft = (stock ?? []).reduce((sum, r) => sum + Math.max(0, r.cashIn - r.cashSettled), 0)

  return (
    <div className="page">
      <PageHeader
        title={shop.name}
        back="/shops"
        action={
          !editing && (
            <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>
              수정
            </button>
          )
        }
      />

      {settled && !editing && (
        <p className="form-notice" role="status">
          정산을 저장했어요.
          {settled.consign && ` 판매중 ${num(settled.consign.before)}권 → ${num(settled.consign.after)}권`}
          {settled.cash !== undefined && ` 현매 ${num(settled.cash)}권 정산`}
        </p>
      )}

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
          {total.sent > 0 && (
            <div className="stats settle-shop-stats" aria-label="위탁 판매">
              <div>
                <span className="label">위탁 입고</span>
                <span className="value settle-big">{num(total.sent)}권</span>
              </div>
              <div>
                <span className="label">정산 완료</span>
                <span className="value settle-big">{num(total.settled)}권</span>
              </div>
              <div>
                <span className="label">판매중</span>
                <span className="value settle-big settle-left">{num(total.left)}권</span>
              </div>
            </div>
          )}
          {cash.sent > 0 && (
            <div className="stats settle-shop-stats" aria-label="현매">
              <div>
                <span className="label">현매 입고</span>
                <span className="value settle-big">{num(cash.sent)}권</span>
              </div>
              <div>
                <span className="label">정산 완료</span>
                <span className="value settle-big">{num(cash.settled)}권</span>
              </div>
            </div>
          )}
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
                    {r.consignIn > 0 && <span>판매중 {num(r.remaining)}권</span>}
                    {r.consignIn > 0 && r.settled > 0 && (
                      <>
                        <br />
                        <span className="muted">정산 {num(r.settled)}권</span>
                      </>
                    )}
                    {r.consignIn > 0 && r.cashIn > 0 && <br />}
                    {r.cashIn > 0 && <span className="muted">현매 {num(r.cashIn)}부</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {(total.sent > 0 || cash.sent > 0) && (
        <section className="form" aria-label="정산 기록">
          <div className="section-head">
            <h2 className="section-title">정산 기록</h2>
            {(total.left > 0 || cashLeft > 0) && (
              <Link to={`/settlements/new?shop=${shop.shopId}`} className="btn btn-ghost">
                정산 입력
              </Link>
            )}
          </div>
          {settlements && settlements.length === 0 && (
            <div className="card empty">
              <p>아직 정산한 적이 없어요.</p>
            </div>
          )}
          {settlements && <SettlementList rows={settlements} />}
        </section>
      )}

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
