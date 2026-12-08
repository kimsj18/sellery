import type { Delivery, Settlement } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { dateLabel, num, won } from '../../lib/format'
import { groupCashPaid, groupSettlements, shortDate, type CashPaidGroup, type SettlementGroup } from './calc'
import { useDeleteSettlements, useMarkCashPaid } from './hooks'

type Entry = { kind: 'consign'; date: string; g: SettlementGroup } | { kind: 'cash'; date: string; g: CashPaidGroup }

/**
 * 서점 화면의 정산 기록. 위탁 정산(같이 저장한 책들을 한 번으로)과 현매 입금(같은 날 확인한 입고를 한 번으로)을
 * 받은 날 순서로 같이 보여 줘요.
 * 위탁 정산은 지우면 그 권수가 다시 판매중으로, 현매 입금은 되돌리면 다시 입금 대기로 돌아가요.
 */
export function SettlementList({
  rows,
  cash = [],
  shopRate = null,
}: {
  rows: Settlement[]
  cash?: Delivery[]
  shopRate?: number | null
}) {
  const entries: Entry[] = [
    ...groupSettlements(rows).map((g): Entry => ({ kind: 'consign', date: g.paidOn ?? g.periodEnd, g })),
    ...groupCashPaid(cash, shopRate).map((g): Entry => ({ kind: 'cash', date: g.paidOn, g })),
  ]
  // 최근 받은 것이 위 (같은 날이면 위탁 정산 먼저, 그 안의 순서는 그대로)
  entries.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1))

  return (
    <>
      {entries.map((e) => (e.kind === 'consign' ? <ConsignRecord key={e.g.key} g={e.g} /> : <CashRecord key={e.g.key} g={e.g} />))}
    </>
  )
}

function ConsignRecord({ g }: { g: SettlementGroup }) {
  const remove = useDeleteSettlements()
  return (
    <article className="card settle-record">
      <h3 className="card-meta" style={{ fontWeight: 500 }}>
        <span>{g.paidOn ? `${dateLabel(g.paidOn)} 받음` : '아직 안 받음'}</span>
        <span>
          위탁 · {shortDate(g.periodStart)} – {shortDate(g.periodEnd)}분
        </span>
      </h3>
      <div className="settle-record-total">
        <span className="muted">{num(g.sold)}권 팔림</span>
        <span className="num">{won(g.amount)}</span>
      </div>
      <ul className="plain-list">
        {g.lines.map((s) => (
          <li key={s.settlementId} className="list-row settle-record-line">
            <span className="book-title" style={{ flex: 1, minWidth: 0 }}>
              {s.itemName}
            </span>
            <span className="num">{num(s.soldQuantity)}권</span>
            {g.lines.length > 1 && <span className="num muted">{won(s.amount)}</span>}
          </li>
        ))}
      </ul>
      <DeleteButton
        label="이 정산 지우기"
        warning="지우면 이 정산으로 팔린 권수가 다시 판매중으로 돌아가요."
        onDelete={() => remove.mutateAsync(g.lines.map((s) => s.settlementId))}
      />
    </article>
  )
}

function CashRecord({ g }: { g: CashPaidGroup }) {
  const mark = useMarkCashPaid()
  return (
    <article className="card settle-record">
      <h3 className="card-meta" style={{ fontWeight: 500 }}>
        <span>{dateLabel(g.paidOn)} 받음</span>
        <span>현매 입금</span>
      </h3>
      <div className="settle-record-total">
        <span className="muted">
          {num(g.lines.length)}건 · {num(g.quantity)}권
        </span>
        <span className="num">{won(g.amount)}</span>
      </div>
      <ul className="plain-list">
        {g.lines.map(({ d, amount }) => (
          <li key={d.deliveryId} className="list-row settle-record-line">
            <span className="book-title" style={{ flex: 1, minWidth: 0 }}>
              {d.itemName}
              <span className="num muted settle-record-sub">{shortDate(d.deliveredOn)} 입고</span>
            </span>
            <span className="num">{num(d.quantity)}권</span>
            {g.lines.length > 1 && <span className="num muted">{amount === null ? '금액 모름' : won(amount)}</span>}
          </li>
        ))}
      </ul>
      <DeleteButton
        label="입금 취소"
        question="입금 대기로 되돌릴까요?"
        warning="이 입고들이 다시 입금 대기로 돌아가요."
        confirmLabel="되돌리기"
        pendingLabel="되돌리는 중…"
        onDelete={() => mark.mutateAsync({ ids: g.lines.map((l) => l.d.deliveryId), paidOn: null })}
      />
    </article>
  )
}
