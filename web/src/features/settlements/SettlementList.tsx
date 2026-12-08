import type { Settlement } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { dateLabel, num, won } from '../../lib/format'
import { groupSettlements, shortDate } from './calc'
import { useDeleteSettlements } from './hooks'

/**
 * 서점 화면의 정산 기록. 같이 저장한 책들은 정산 한 번으로 묶어 보여 줘요.
 * 잘못 넣었으면 지우고 다시 넣어요 (지우면 위탁은 다시 판매중으로, 현매는 정산 안 한 것으로 돌아가요).
 */
export function SettlementList({ rows }: { rows: Settlement[] }) {
  const remove = useDeleteSettlements()

  return (
    <>
      {groupSettlements(rows).map((g) => {
        const consign = g.lines.some((s) => s.dealType === 'CONSIGN')
        const cash = g.lines.some((s) => s.dealType === 'CASH')
        return (
          <article key={g.key} className="card settle-record">
            <h3 className="card-meta" style={{ fontWeight: 500 }}>
              <span>{g.paidOn ? `${dateLabel(g.paidOn)} 받음` : '아직 안 받음'}</span>
              <span>
                {consign ? `${shortDate(g.periodStart)} – ${shortDate(g.periodEnd)}분` : '현매'}
              </span>
            </h3>
            <div className="settle-record-total">
              <span className="muted">{consign && !cash ? `${num(g.sold)}권 팔림` : `${num(g.sold)}권 정산`}</span>
              <span className="num">{won(g.amount)}</span>
            </div>
            <ul className="plain-list">
              {g.lines.map((s) => (
                <li key={s.settlementId} className="list-row settle-record-line">
                  <span className="book-title" style={{ flex: 1, minWidth: 0 }}>
                    {s.itemName}
                    {consign && cash && <span className="settle-book-tag">{s.dealType === 'CASH' ? '현매' : '위탁'}</span>}
                  </span>
                  <span className="num">{num(s.soldQuantity)}권</span>
                  {g.lines.length > 1 && <span className="num muted">{won(s.amount)}</span>}
                </li>
              ))}
            </ul>
            <DeleteButton
              label="이 정산 지우기"
              warning={
                consign
                  ? '지우면 이 정산으로 팔린 권수가 다시 판매중으로 돌아가요.'
                  : '지우면 이 권수가 다시 정산 안 한 현매로 돌아가요.'
              }
              onDelete={() => remove.mutateAsync(g.lines.map((s) => s.settlementId))}
            />
          </article>
        )
      })}
    </>
  )
}
