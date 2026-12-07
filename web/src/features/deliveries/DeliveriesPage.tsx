import { Link, useSearchParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Delivery, ShopStock } from '../../api/types'
import { DeliveryTabs } from '../../app/SectionTabs'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { dateLabel, num } from '../../lib/format'
import { useBooks } from '../books/hooks'
import { useShopStock } from '../shops/hooks'
import { useDeliveries } from './hooks'

/** 입고 기록 한 줄 = 서점 하나 */
interface ShopTotal {
  shopId: number
  shopName: string
  /** 보낸 부수 (위탁 + 현매) */
  sent: number
  returned: number
  /** 가장 최근 입고 날 */
  lastOn: string | null
}

/** 서점 × 품목 수량을 서점별로 더해요. 입고·반품이 없는 서점은 빼요. */
function totalsByShop(stock: ShopStock[], rows: Delivery[]): ShopTotal[] {
  const byShop = new Map<number, ShopTotal>()
  for (const r of stock) {
    const t = byShop.get(r.shopId) ?? { shopId: r.shopId, shopName: r.shopName, sent: 0, returned: 0, lastOn: null }
    t.sent += r.consignIn + r.cashIn
    t.returned += r.returned
    byShop.set(r.shopId, t)
  }
  // 입고 기록은 최근 날짜 순이라 서점마다 처음 나온 입고가 가장 최근이에요.
  for (const d of rows) {
    const t = byShop.get(d.shopId)
    if (t && t.lastOn === null && d.deliveryType === 'IN') t.lastOn = d.deliveredOn
  }
  return [...byShop.values()]
    .filter((t) => t.sent > 0 || t.returned > 0)
    .sort((a, b) => (b.lastOn ?? '').localeCompare(a.lastOn ?? '') || a.shopName.localeCompare(b.shopName))
}

/**
 * 입고 기록 (/deliveries): 서점마다 몇 부 들어갔는지. 날짜별 기록은 서점을 눌러서 봐요.
 * ?book=4면 그 책만 세요.
 * 2026-12-07 사용자: "지금은 이 서점에 몇개가 들어갔나를 보여주고 그 서점을 눌렀을때 상세정보에서 입고날짜 기록을 볼수있게"
 */
export function DeliveriesPage() {
  const [params, setParams] = useSearchParams()
  const bookParam = Number(params.get('book'))
  const bookId = Number.isInteger(bookParam) && bookParam > 0 ? bookParam : undefined
  const { data: books } = useBooks()
  const { data: stock, isPending, error } = useShopStock(bookId ? { bookId } : {})
  const { data: rows } = useDeliveries({ bookId })
  const totals = stock ? totalsByShop(stock, rows ?? []) : null

  return (
    <div className="page">
      <PageHeader
        title="입고"
        action={
          <Link to="/deliveries/new" className="btn btn-primary">
            <Icon name="plus" size={18} strokeWidth={2} />
            입고하기
          </Link>
        }
      />
      <DeliveryTabs />

      {books && books.length > 1 && (
        <div className="field">
          <label htmlFor="book-filter" className="sr-only">
            책별로 보기
          </label>
          <select
            id="book-filter"
            className="input book-title"
            value={bookId ?? ''}
            onChange={(e) => setParams(e.target.value ? { book: e.target.value } : {}, { replace: true })}
          >
            <option value="">전체 책</option>
            {books.map((b) => (
              <option key={b.bookId} value={b.bookId}>
                {b.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {isPending && <p className="muted">불러오는 중…</p>}
      {error && (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      )}

      {totals && totals.length === 0 && (
        <div className="card empty">
          {bookId ? (
            <p>이 책은 아직 서점에 보낸 적이 없어요.</p>
          ) : (
            <>
              <p>아직 입고 기록이 없어요.</p>
              <Link to="/deliveries/new" className="btn btn-primary">
                첫 입고 기록하기
              </Link>
            </>
          )}
        </div>
      )}

      {totals?.map((t) => (
        <Link
          key={t.shopId}
          to={bookId ? `/shops/${t.shopId}?book=${bookId}` : `/shops/${t.shopId}`}
          className="card card-link"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
        >
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <span className="book-title" style={{ fontSize: 18, overflowWrap: 'anywhere' }}>
              {t.shopName}
            </span>
            <span className="muted" style={{ fontSize: 13 }}>
              {t.lastOn ? `마지막 입고 ${dateLabel(t.lastOn)}` : '입고 기록'}
              {t.returned > 0 && ` · 반품 ${num(t.returned)}부`}
            </span>
          </span>
          <span className="num" style={{ fontSize: 20, fontWeight: 600, flexShrink: 0 }}>
            {num(t.sent)}
            <span style={{ fontSize: 14, fontWeight: 500 }}>부</span>
          </span>
        </Link>
      ))}
    </div>
  )
}
