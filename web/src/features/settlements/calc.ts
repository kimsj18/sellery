import type { Delivery, Settlement } from '../../api/types'
import { dateDot, today } from '../../lib/format'

// 정산 계산. 받은 금액 → 공급가(정가 × 공급률)로 몇 권 팔렸는지 찾아요.
// 2026-12-08 사용자: "얼마를 받았다고 입력하면 공급률 계산해서 몇권이 팔렸고 몇권이 남아서 판매중인지"

/** 공급가 = 정가 × 공급률 (원 단위 반올림) */
export function unitPrice(price: number, rate: number): number {
  return Math.round((price * rate) / 100)
}

/**
 * 이 서점에서 이 책의 공급률: 마지막으로 위탁 입고할 때 적은 공급률, 없으면 서점 기본 공급률.
 * deliveries는 최근 날짜가 위예요.
 */
export function rateFor(bookId: number, deliveries: Delivery[], shopRate: number | null): number | null {
  const last = deliveries.find(
    (d) => d.bookId === bookId && d.deliveryType === 'IN' && d.dealType === 'CONSIGN' && d.supplyRate !== null,
  )
  return last?.supplyRate ?? shopRate
}

/**
 * 현매 입고 금액 = 부수 × 정가 × 공급률 (입고 때 공급률, 없으면 서점 기본). 정가·공급률을 모르면 null.
 * DB의 입금 대기(v_unpaid)와 같은 계산이에요.
 */
export function cashAmount(d: Delivery, shopRate: number | null): number | null {
  const rate = d.supplyRate ?? shopRate
  if (d.price === null || rate === null) return null
  return Math.round((d.quantity * d.price * rate) / 100)
}

export interface Pick {
  id: number
  /** 공급가. 모르면 0 (찾기에서 빠져요) */
  unit: number
  /** 서점에 남은 권수 (이보다 많이 팔릴 수 없어요) */
  left: number
}

export interface Found {
  /** 책 id → 권수 */
  counts: Record<number, number>
  /** 받은 금액 − 계산한 금액 */
  diff: number
  /** 금액이 딱 맞는 조합들 (최대 4개) */
  exact: Record<number, number>[]
}

/**
 * 남은 권수 안에서 받은 금액과 딱 맞는 권수 조합을 찾아요. 없으면 가장 가까운 조합.
 * 서점에 책이 많아도 멈추지 않게 찾는 횟수에 한도를 둬요.
 */
export function findCounts(amount: number, picks: Pick[]): Found {
  const list = picks.filter((p) => p.unit > 0 && p.left > 0).sort((a, b) => b.unit - a.unit)
  // i번째부터 끝까지 다 팔렸을 때 금액 (더 찾아도 모자라는지 보려고)
  const cap: number[] = new Array(list.length + 1).fill(0)
  for (let i = list.length - 1; i >= 0; i--) cap[i] = cap[i + 1] + list[i].unit * list[i].left

  const zero = () => Object.fromEntries(picks.map((p) => [p.id, 0])) as Record<number, number>
  const now: number[] = new Array(list.length).fill(0)
  const exact: Record<number, number>[] = []
  let best = { counts: now.slice(), abs: amount }
  let steps = 0

  const toCounts = (arr: number[]) => {
    const counts = zero()
    list.forEach((p, i) => (counts[p.id] = arr[i]))
    return counts
  }

  function walk(i: number, rest: number) {
    if (++steps > 200_000 || exact.length >= 4) return
    if (i === list.length) {
      if (rest === 0) exact.push(toCounts(now))
      if (Math.abs(rest) < best.abs) best = { counts: now.slice(), abs: Math.abs(rest) }
      return
    }
    // 남은 책을 다 팔아도 지금 가장 가까운 것보다 더 모자라거나, 벌써 더 넘쳤으면 그만
    if (rest - cap[i] > best.abs || -rest > best.abs) return
    const p = list[i]
    const most = Math.min(p.left, Math.floor((rest + best.abs) / p.unit))
    for (let n = Math.max(0, most); n >= 0; n--) {
      now[i] = n
      walk(i + 1, rest - n * p.unit)
    }
    now[i] = 0
  }

  if (amount > 0 && list.length > 0) walk(0, amount)
  const counts = exact[0] ?? toCounts(best.counts)
  const total = picks.reduce((sum, p) => sum + (counts[p.id] ?? 0) * p.unit, 0)
  return { counts, diff: amount - total, exact }
}

/**
 * 받은 금액을 책마다 나눠요. 계산한 금액 비율대로 나누고(내림) 끝전은 마지막 책에 붙여서,
 * 줄마다 더하면 받은 금액과 꼭 같고 0원 밑으로 안 내려가요. (서점이 수수료를 떼서 덜 줬어도 받은 그대로 남아요)
 */
export function splitAmount(received: number, lines: { id: number; computed: number }[]): Record<number, number> {
  const total = lines.reduce((sum, l) => sum + l.computed, 0)
  const result: Record<number, number> = {}
  let given = 0
  lines.forEach((l, i) => {
    const share =
      i === lines.length - 1
        ? received - given
        : total > 0
          ? Math.floor((received * l.computed) / total)
          : Math.floor(received / lines.length)
    result[l.id] = share
    given += share
  })
  return result
}

/** "2026-12-01" + 1일 → "2026-12-02" */
export function nextDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + 1))
  return t.toISOString().slice(0, 10)
}

/**
 * 이번 정산 기간의 시작: 지난 정산 다음 날. 처음이면 이 서점에 처음 위탁 입고한 날.
 * 받은 날보다 늦을 수는 없어요.
 */
export function periodStartFor(paidOn: string, settlements: Settlement[], deliveries: Delivery[]): string {
  const lastEnd = settlements.reduce<string | null>((max, s) => (max === null || s.periodEnd > max ? s.periodEnd : max), null)
  const firstIn = deliveries
    .filter((d) => d.deliveryType === 'IN' && d.dealType === 'CONSIGN')
    .reduce<string | null>((min, d) => (min === null || d.deliveredOn < min ? d.deliveredOn : min), null)
  const start = lastEnd ? nextDay(lastEnd) : (firstIn ?? paidOn)
  return start > paidOn ? paidOn : start
}

/** 정산 한 번 = 같이 저장한 줄들 */
export interface SettlementGroup {
  key: string
  shopId: number
  paidOn: string | null
  periodStart: string
  periodEnd: string
  amount: number
  sold: number
  lines: Settlement[]
}

/** 같이 저장한 줄(서점·저장 시각이 같음)을 정산 한 번으로 묶어요. 순서는 받은 순서 그대로. */
export function groupSettlements(rows: Settlement[]): SettlementGroup[] {
  const groups = new Map<string, SettlementGroup>()
  for (const r of rows) {
    const key = `${r.shopId}|${r.createdAt}`
    const g = groups.get(key) ?? {
      key,
      shopId: r.shopId,
      paidOn: r.paidOn,
      periodStart: r.periodStart,
      periodEnd: r.periodEnd,
      amount: 0,
      sold: 0,
      lines: [],
    }
    g.amount += r.amount
    g.sold += r.soldQuantity
    g.lines.push(r)
    groups.set(key, g)
  }
  return [...groups.values()]
}

/** 같은 날 입금 확인한 현매 입고 묶음 (서점 화면 정산 기록) */
export interface CashPaidGroup {
  key: string
  paidOn: string
  /** 계산한 금액 합계 (금액을 모르는 입고는 빼고) */
  amount: number
  quantity: number
  lines: { d: Delivery; amount: number | null }[]
}

/** 입금 확인한 현매 입고를 받은 날로 묶어요. 입금 대기(paidOn 없음)는 빼요. */
export function groupCashPaid(cash: Delivery[], shopRate: number | null): CashPaidGroup[] {
  const groups = new Map<string, CashPaidGroup>()
  for (const d of cash) {
    if (!d.paidOn) continue
    const amount = cashAmount(d, shopRate)
    const g = groups.get(d.paidOn) ?? { key: `cash|${d.paidOn}`, paidOn: d.paidOn, amount: 0, quantity: 0, lines: [] }
    g.amount += amount ?? 0
    g.quantity += d.quantity
    g.lines.push({ d, amount })
    groups.set(d.paidOn, g)
  }
  return [...groups.values()]
}

/** 현매 입고 합계: 입금 대기 금액·건수, 입금 확인 금액 (금액을 모르는 입고는 금액에서 빼고 건수만 세요) */
export function cashSummary(cash: Delivery[], shopRate: number | null) {
  const sum = { quantity: 0, paid: 0, unpaid: 0, unpaidCount: 0, unpaidUnknown: 0 }
  for (const d of cash) {
    const amount = cashAmount(d, shopRate)
    sum.quantity += d.quantity
    if (d.paidOn) sum.paid += amount ?? 0
    else {
      sum.unpaid += amount ?? 0
      sum.unpaidCount += 1
      if (amount === null) sum.unpaidUnknown += 1
    }
  }
  return sum
}

/** "2026-12-08" → 올해면 "12.08", 아니면 "2025.12.08" */
export function shortDate(iso: string): string {
  return iso.slice(0, 4) === today().slice(0, 4) ? dateDot(iso.slice(5)) : dateDot(iso)
}
