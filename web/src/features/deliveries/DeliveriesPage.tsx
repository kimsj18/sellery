import { Link } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Delivery } from '../../api/types'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { DEAL_LABEL, dateLabel, num } from '../../lib/format'
import { useDeliveries } from './hooks'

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

export function DeliveriesPage() {
  const { data: rows, isPending, error } = useDeliveries()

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

      {isPending && <p className="muted">불러오는 중…</p>}
      {error && (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      )}

      {rows && rows.length === 0 && (
        <div className="card empty">
          <p>아직 입고 기록이 없어요.</p>
          <Link to="/deliveries/new" className="btn btn-primary">
            첫 입고 기록하기
          </Link>
        </div>
      )}

      {rows &&
        groupByDate(rows).map(([date, list]) => (
          <section key={date} className="card" style={{ paddingTop: 10, paddingBottom: 4 }}>
            <h2 className="card-meta" style={{ marginBottom: 0, fontWeight: 500 }}>
              <span>{dateLabel(date)}</span>
              <span>{list.length}건</span>
            </h2>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {list.map((d) => (
                <li
                  key={d.deliveryId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 0',
                    borderTop: '1px dashed var(--line)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span className="book-title" style={{ fontSize: 16 }}>
                      {d.itemName}
                    </span>
                    <span className="muted" style={{ fontSize: 13 }}>
                      {d.shopName} · {DEAL_LABEL[d.dealType]}
                      {d.supplyRate !== null && ` ${d.supplyRate}%`}
                    </span>
                  </div>
                  {d.deliveryType === 'RETURN' && <span className="badge badge-warn">반품</span>}
                  <span className="num" style={{ fontSize: 16, minWidth: 48, textAlign: 'right' }}>
                    {num(d.quantity)}부
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  )
}
