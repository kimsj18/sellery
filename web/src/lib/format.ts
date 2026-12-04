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

/** 기기 시간 기준 오늘 "YYYY-MM-DD" */
export function today(): string {
  const now = new Date()
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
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
