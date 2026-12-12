import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { FairDetail, FairSale, PaymentMethod } from '../../api/types'
import { PageHeader } from '../../components/PageHeader'
import { dateDot, dateLabel, localDate, monthDayLabel, num, PAYMENT_LABEL, periodDots, today, won } from '../../lib/format'
import { useAuth } from '../auth/useAuth'
import { useFair, useFairSales } from './hooks'
import { SaleRow } from './SaleRow'
import { SalesSummary } from './SalesSummary'
import { ALL_DAYS, saleDays, salesOn, summarize } from './salesTotals'

/**
 * 판매 기록(/fairs/:fairId/sales): 날짜(또는 전체)를 고르면 그날 총액·누구 것·뭐가 팔렸는지 정리하고,
 * 아래에 판매 등록 한 번마다 시간·판 것·합계·결제 방법을 날짜별로 묶어 보여요.
 * 팀원이 등록한 것도 보이게 15초마다 새로 불러와요.
 */
export function SalesPage() {
  const { fairId } = useParams()
  return <SalesLoader key={fairId} fairId={Number(fairId)} />
}

function SalesLoader({ fairId }: { fairId: number }) {
  const fair = useFair(fairId)
  const sales = useFairSales(fairId, { live: true })
  const error = fair.error ?? sales.error

  if (fair.data && sales.data) return <SalesView fair={fair.data} sales={sales.data} />
  return (
    <div className="page">
      <PageHeader title="판매 기록" back={`/fairs/${fairId}`} />
      {error ? (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      ) : (
        <p className="muted">불러오는 중…</p>
      )}
    </div>
  )
}

/** 하루치 판매 */
interface Day {
  date: string
  sales: FairSale[]
  amount: number
}

function groupByDay(sales: FairSale[]): Day[] {
  const days = new Map<string, Day>()
  for (const sale of sales) {
    const date = localDate(sale.soldAt)
    const day = days.get(date) ?? { date, sales: [], amount: 0 }
    day.sales.push(sale)
    day.amount += sale.amount
    days.set(date, day)
  }
  return [...days.values()]
}

function SalesView({ fair, sales }: { fair: FairDetail; sales: FairSale[] }) {
  const { profile } = useAuth()
  const days = saleDays(fair.startOn, fair.endOn, sales)
  // 오늘이 페어 날이면 오늘부터, 아니면 전체
  const [day, setDay] = useState(() => (days.includes(today()) ? today() : ALL_DAYS))
  const shown = salesOn(sales, day)
  const totals = summarize(shown, fair.items, profile?.userId)
  const isAll = day === ALL_DAYS
  // 판매 등록을 만들기 전에 +1로만 센 것 (시간이 없어서 날짜별에는 못 넣어요)
  const recorded = sales.reduce(
    (sum, s) => sum + s.lines.filter((l) => !l.gift).reduce((n, l) => n + l.quantity, 0),
    0,
  )
  const untimed = fair.items.reduce((sum, i) => sum + i.sold, 0) - recorded

  // 결제 방법별 합계: 페어에서 받는 것 + 기록에 있는 것
  const methods = (Object.keys(PAYMENT_LABEL) as PaymentMethod[]).filter(
    (m) => fair.paymentMethods.includes(m) || sales.some((s) => s.paymentMethod === m),
  )

  return (
    <div className="page">
      <PageHeader title="판매 기록" back={`/fairs/${fair.fairId}`} />

      {sales.length > 0 && (
        <div className="chip-row" role="group" aria-label="날짜 고르기">
          {[ALL_DAYS, ...days].map((d) => (
            <button key={d} type="button" className="check-pill" aria-pressed={d === day} onClick={() => setDay(d)}>
              {d === ALL_DAYS ? '전체' : monthDayLabel(d)}
            </button>
          ))}
        </div>
      )}

      <section className="card" aria-label="판매 합계">
        <div className="card-meta">
          <span>
            {fair.name} · {num(shown.length)}건
          </span>
          <span>{isAll ? periodDots(fair.startOn, fair.endOn) : dateDot(day)}</span>
        </div>
        <div className="stats">
          <div>
            <span className="label">판매액</span>
            <span className="value">{num(totals.amount)}</span>
          </div>
          <div>
            <span className="label">팔림</span>
            <span className="value">{num(totals.sold)}</span>
          </div>
          <div>
            <span className="label">증정</span>
            <span className="value">{num(totals.gift)}</span>
          </div>
        </div>
        {methods.length > 0 && (
          <div className="stats" style={{ marginTop: 10 }}>
            {methods.map((m) => (
              <div key={m}>
                <span className="label">{PAYMENT_LABEL[m]}</span>
                <span className="value">{num(totals.byMethod[m])}</span>
              </div>
            ))}
          </div>
        )}
        {isAll && untimed > 0 && (
          <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>
            판매 등록 전에 센 {num(untimed)}개는 시간 기록이 없어서 여기 안 나와요.
          </p>
        )}
      </section>

      {shown.length > 0 && <SalesSummary totals={totals} team={fair.teamId !== null} />}

      {shown.length === 0 ? (
        <div className="card empty">
          <p>{sales.length === 0 ? '아직 등록한 판매가 없어요.' : '이날은 등록한 판매가 없어요.'}</p>
          {fair.items.length > 0 && (
            <Link to={`/fairs/${fair.fairId}/sell`} className="btn btn-primary">
              판매 화면으로
            </Link>
          )}
        </div>
      ) : (
        groupByDay(shown).map((day) => (
          <section key={day.date} className="form" aria-label={dateLabel(day.date)}>
            <div className="section-head">
              <h2 className="section-title">{dateLabel(day.date)}</h2>
              <span className="muted num" style={{ fontSize: 13 }}>
                {num(day.sales.length)}건 · {won(day.amount)}
              </span>
            </div>
            <ul className="card plain-list sale-list">
              {day.sales.map((sale) => (
                <SaleRow
                  key={sale.saleId}
                  fairId={fair.fairId}
                  sale={sale}
                  seller={
                    fair.teamId === null
                      ? null
                      : sale.sellerUserId !== null && sale.sellerUserId === profile?.userId
                        ? '나'
                        : sale.sellerNickname || '볼 수 없는 팀원'
                  }
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
