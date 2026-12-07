import { Link } from 'react-router'
import type { Delivery } from '../../api/types'
import { dateLabel, num } from '../../lib/format'

/** 날짜별로 묶어요 (이미 최근 날짜 순으로 와요) */
function groupByDate(rows: Delivery[]): [string, Delivery[]][] {
  const groups = new Map<string, Delivery[]>()
  for (const row of rows) {
    const list = groups.get(row.deliveredOn) ?? []
    list.push(row)
    groups.set(row.deliveredOn, list)
  }
  return [...groups.entries()]
}

/**
 * 날짜별 입고 목록. 목록에는 간단히(이름·부수)만, 자세한 건 눌러서 봐요.
 * 입고 화면·서점 화면·책 화면이 같이 써요.
 * - title: 큰 글씨로 보여 줄 것 (책 화면에서는 서점 이름이 커요)
 * - sub: 작은 글씨로 보여 줄 것. 없으면 안 보여요
 */
export function DeliveryList({
  rows,
  title = 'item',
  sub = 'shop',
}: {
  rows: Delivery[]
  title?: 'item' | 'shop'
  sub?: 'item' | 'shop' | null
}) {
  const text = (d: Delivery, what: 'item' | 'shop') => (what === 'item' ? d.itemName : d.shopName)

  return (
    <>
      {groupByDate(rows).map(([date, list]) => (
        <section key={date} className="card" style={{ paddingTop: 10, paddingBottom: 4 }}>
          <h2 className="card-meta" style={{ marginBottom: 0, fontWeight: 500 }}>
            <span>{dateLabel(date)}</span>
            <span>{list.length}건</span>
          </h2>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {list.map((d) => (
              <li key={d.deliveryId}>
                <Link to={`/deliveries/${d.deliveryId}`} className="row-link">
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span className={title === 'item' ? 'book-title' : undefined} style={{ fontSize: 16, fontWeight: 600 }}>
                      {text(d, title)}
                    </span>
                    {sub && (
                      <span className="muted" style={{ fontSize: 13 }}>
                        {text(d, sub)}
                      </span>
                    )}
                  </div>
                  {d.deliveryType === 'RETURN' && <span className="badge badge-warn">반품</span>}
                  <span className="num" style={{ fontSize: 16, minWidth: 48, textAlign: 'right' }}>
                    {num(d.quantity)}부
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
