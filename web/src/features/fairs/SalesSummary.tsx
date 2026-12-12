import { num, won } from '../../lib/format'
import type { SalesTotals } from './salesTotals'

/** 개수 글자: "3개", "3개 · 증정 1", "증정 2" */
function countLabel(sold: number, gift: number): string {
  if (sold === 0) return `증정 ${num(gift)}`
  return gift > 0 ? `${num(sold)}개 · 증정 ${num(gift)}` : `${num(sold)}개`
}

/**
 * 판매 기록 위 정리: 누구 것이 팔렸나(팀 페어만) · 뭐가 팔렸나.
 * 누구 것은 등록한 사람이 아니라 책·굿즈 주인으로 나눠요.
 */
export function SalesSummary({ totals, team }: { totals: SalesTotals; team: boolean }) {
  return (
    <>
      {team && (
        <section className="card" aria-label="누구 것이 팔렸나">
          <div className="card-meta">
            <span>누구 것</span>
            <span>판매액</span>
          </div>
          <ul className="plain-list">
            {totals.owners.map((o) => (
              <li key={o.key} className="list-row summary-row">
                <span className="summary-name">{o.isMe ? '나' : o.nickname}</span>
                <span className="muted num summary-count">{countLabel(o.sold, o.gift)}</span>
                <span className="num summary-amount">{won(o.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card" aria-label="뭐가 팔렸나">
        <div className="card-meta">
          <span>뭐가 · {num(totals.items.length)}종류</span>
          <span>판매액</span>
        </div>
        <ul className="plain-list">
          {totals.items.map((i) => (
            <li key={i.key} className="list-row summary-row">
              <span className={i.kind === 'book' ? 'book-title summary-name' : 'summary-name'}>{i.name}</span>
              <span className="muted num summary-count">{countLabel(i.sold, i.gift)}</span>
              <span className="num summary-amount">{won(i.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
