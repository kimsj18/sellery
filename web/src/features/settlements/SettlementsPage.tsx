import { Link } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Settlement, Shop, ShopStock } from '../../api/types'
import { DeliveryTabs } from '../../app/SectionTabs'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { num, won } from '../../lib/format'
import { useShops, useShopStock } from '../shops/hooks'
import { shortDate } from './calc'
import { useSettlements } from './hooks'

/** 정산 탭 한 줄 = 위탁으로 넣은 서점 하나 */
interface ShopSettle {
  shop: Shop
  /** 위탁으로 넣은 권수 */
  sent: number
  returned: number
  settled: number
  /** 아직 서점에서 판매중 */
  left: number
  /** 받은 돈 합계 */
  paid: number
  /** 마지막으로 받은 날 */
  lastOn: string | null
}

/** 서점 순서대로, 위탁으로 넣은 적이 있는 서점만 */
function summarize(shops: Shop[], stock: ShopStock[], settlements: Settlement[]): ShopSettle[] {
  return shops
    .map((shop) => {
      const rows = stock.filter((r) => r.shopId === shop.shopId)
      const mine = settlements.filter((s) => s.shopId === shop.shopId)
      return {
        shop,
        sent: rows.reduce((sum, r) => sum + r.consignIn, 0),
        returned: rows.reduce((sum, r) => sum + r.returned, 0),
        settled: rows.reduce((sum, r) => sum + r.settled, 0),
        left: rows.reduce((sum, r) => sum + (r.consignIn > 0 ? Math.max(0, r.remaining) : 0), 0),
        paid: mine.reduce((sum, s) => sum + (s.paidOn ? s.amount : 0), 0),
        lastOn: mine.reduce<string | null>((max, s) => (s.paidOn && (!max || s.paidOn > max) ? s.paidOn : max), null),
      }
    })
    .filter((r) => r.sent > 0)
}

/**
 * 정산 탭 (/settlements): 위탁으로 넣은 서점마다 정산 완료·판매중 권수와 받은 돈.
 * 서점을 누르면 받은 금액을 적는 화면으로 가요.
 * 2026-12-08 사용자: "정산탭에는 내가 입고한 서점이 쭉 뜨면서 얼마를 받았다고 입력하면"
 */
export function SettlementsPage() {
  const { data: shops, isPending, error } = useShops()
  const { data: stock } = useShopStock({})
  const { data: settlements } = useSettlements()
  const rows = shops && stock && settlements ? summarize(shops, stock, settlements) : null
  const total = (rows ?? []).reduce(
    (t, r) => ({ left: t.left + r.left, settled: t.settled + r.settled, paid: t.paid + r.paid }),
    { left: 0, settled: 0, paid: 0 },
  )

  return (
    <div className="page">
      <PageHeader title="입고" />
      <DeliveryTabs />

      {isPending && <p className="muted">불러오는 중…</p>}
      {error && (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      )}

      {rows && rows.length === 0 && (
        <div className="card empty">
          <p>
            위탁으로 입고한 서점이 아직 없어요.
            <br />
            위탁으로 입고하면 여기서 정산해요.
          </p>
          <Link to="/deliveries/new" className="btn btn-primary">
            입고하기
          </Link>
        </div>
      )}

      {rows && rows.length > 0 && (
        <>
          <section className="card" aria-label="위탁 판매 모두">
            <div className="card-meta">
              <span>위탁 판매 모두</span>
              <span>서점 {num(rows.length)}곳</span>
            </div>
            <div className="stats settle-money-stats">
              <div>
                <span className="label">판매중</span>
                <span className="value settle-big settle-left">{num(total.left)}권</span>
              </div>
              <div>
                <span className="label">정산 완료</span>
                <span className="value settle-big">{num(total.settled)}권</span>
              </div>
              <div>
                <span className="label">받은 돈</span>
                <span className="value settle-money">{won(total.paid)}</span>
              </div>
            </div>
          </section>

          <p className="muted" style={{ fontSize: 13 }}>
            서점을 누르고 받은 금액을 적으면, 공급률로 몇 권 팔렸는지 계산해요.
          </p>

          {rows.map((r) => (
            <ShopCard key={r.shop.shopId} row={r} />
          ))}
        </>
      )}
    </div>
  )
}

function ShopCard({ row: r }: { row: ShopSettle }) {
  const id = r.shop.shopId
  const meta = [
    '위탁',
    r.shop.supplyRate !== null ? `공급률 ${r.shop.supplyRate}%` : null,
    r.returned > 0 ? `반품 ${num(r.returned)}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Link to={r.left > 0 ? `/settlements/new?shop=${id}` : `/shops/${id}`} className="card card-link settle-shop">
      <div className="card-meta">
        <span>{meta}</span>
        <span>{r.lastOn ? `마지막 정산 ${shortDate(r.lastOn)}` : '정산 아직 없음'}</span>
      </div>
      <div className="settle-shop-name">
        <span className="book-title">{r.shop.name}</span>
        {r.left === 0 && r.settled > 0 && <span className="settle-done">다 팔렸어요</span>}
      </div>
      <div className="stats">
        <div>
          <span className="label">입고</span>
          <span className="value settle-big">{num(r.sent)}권</span>
        </div>
        <div>
          <span className="label">정산 완료</span>
          <span className="value settle-big">{num(r.settled)}권</span>
        </div>
        <div>
          <span className="label">판매중</span>
          <span className="value settle-big settle-left">{num(r.left)}권</span>
        </div>
      </div>
      <div className="settle-shop-foot">
        <span>
          받은 돈 <span className="num settle-paid">{won(r.paid)}</span>
        </span>
        <span className="settle-go">
          {r.left > 0 ? '정산 입력' : '기록 보기'}
          <Icon name="next" size={16} strokeWidth={2} />
        </span>
      </div>
    </Link>
  )
}
