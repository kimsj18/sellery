const numberFormat = new Intl.NumberFormat('ko-KR')

/** 1000 → "1,000" */
export function num(n: number): string {
  return numberFormat.format(n)
}

/** 14000 → "14,000원" */
export function won(n: number): string {
  return `${numberFormat.format(n)}원`
}

/** "2026-12-01" → "2026.12.01" */
export function dateDot(iso: string): string {
  return iso.replaceAll('-', '.')
}

/** "2026-12-01" → "12월 1일 (화)" */
export function dateLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const day = ['일', '월', '화', '수', '목', '금', '토'][new Date(y, m - 1, d).getDay()]
  return `${m}월 ${d}일 (${day})`
}

/** "2026-12-12" → "12.12 (토)" (날짜 칩처럼 좁은 곳) */
export function monthDayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const day = ['일', '월', '화', '수', '목', '금', '토'][new Date(y, m - 1, d).getDay()]
  return `${m}.${d} (${day})`
}

/** 카드 윗줄용 기간: "2026.12.06" 또는 "2026.12.06 – 12.07" (해가 바뀌면 끝도 연도까지) */
export function periodDots(start: string, end: string | null): string {
  if (!end || end === start) return dateDot(start)
  return `${dateDot(start)} – ${dateDot(end.slice(0, 4) === start.slice(0, 4) ? end.slice(5) : end)}`
}

/** 기기 시간 기준 오늘 "YYYY-MM-DD" */
export function today(): string {
  const now = new Date()
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** 시각(timestamptz) → 기기 시간 기준 "YYYY-MM-DD" */
export function localDate(timestamp: string): string {
  const d = new Date(timestamp)
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 빈 칸이면 null, 아니면 앞뒤 공백을 뺀 글자 */
export function textOrNull(v: string): string | null {
  const t = v.trim()
  return t === '' ? null : t
}

/** 빈 칸이면 null, 숫자가 아니면 NaN */
export function numberOrNull(v: string): number | null {
  const t = v.replaceAll(',', '').trim()
  return t === '' ? null : Number(t)
}

export const DEAL_LABEL = { CONSIGN: '위탁', CASH: '현매' } as const
export const DELIVERY_LABEL = { IN: '입고', RETURN: '반품' } as const
/** 페어 결제 방법. 이 순서로 보여 줘요. */
export const PAYMENT_LABEL = { CASH: '현금', CARD: '카드', TRANSFER: '계좌이체' } as const

/** 시각(timestamptz) → 기기 시간 기준 "14:05" */
export function timeLabel(timestamp: string): string {
  const d = new Date(timestamp)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
