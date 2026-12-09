import { useState } from 'react'
import { dateLabel, today } from '../lib/format'
import { Icon } from './Icon'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

const pad = (v: number) => String(v).padStart(2, '0')
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`

/** 두 날짜 사이가 며칠인지 (양 끝 포함) */
function dayCount(start: string, end: string): number {
  const utc = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((utc(end) - utc(start)) / 86_400_000) + 1
}

/**
 * 기간을 고르는 달력. 첫 번째로 누른 날이 시작, 두 번째로 누른 날이 끝이에요.
 * 같은 날을 두 번 누르면 하루짜리(start = end), 시작보다 앞 날을 누르면 그날이 시작이 돼요.
 * 끝까지 고른 뒤 또 누르면 그날부터 새로 골라요. 끝을 아직 안 골랐으면 end는 ''예요.
 */
export function DateRangeCalendar({
  start,
  end,
  onChange,
  labelledBy,
}: {
  start: string
  end: string
  onChange: (start: string, end: string) => void
  labelledBy?: string
}) {
  const todayIso = today()
  const [month, setMonth] = useState(() => {
    const [y, m] = (start || todayIso).split('-').map(Number)
    return { y, m }
  })

  function moveMonth(diff: number) {
    setMonth(({ y, m }) => {
      const d = new Date(y, m - 1 + diff, 1)
      return { y: d.getFullYear(), m: d.getMonth() + 1 }
    })
  }

  function pick(day: string) {
    if (!start || end) onChange(day, '')
    else if (day < start) onChange(day, start)
    else onChange(start, day)
  }

  const lastDay = new Date(month.y, month.m, 0).getDate()
  const blanks = new Date(month.y, month.m - 1, 1).getDay()
  const days = Array.from({ length: lastDay }, (_, i) => isoOf(month.y, month.m, i + 1))

  return (
    <div className="cal" role="group" aria-labelledby={labelledBy}>
      <div className="cal-head">
        <button type="button" className="cal-nav" aria-label="이전 달" onClick={() => moveMonth(-1)}>
          <Icon name="back" size={20} />
        </button>
        <span className="cal-month num" aria-live="polite">
          {month.y}년 {month.m}월
        </span>
        <button type="button" className="cal-nav" aria-label="다음 달" onClick={() => moveMonth(1)}>
          <Icon name="next" size={20} />
        </button>
      </div>
      <div className="cal-grid cal-weekdays" aria-hidden="true">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="cal-grid">
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map((day) => {
          const isStart = day === start
          const isEnd = day === end
          const inRange = Boolean(start && end && start < end && day >= start && day <= end)
          const cellClass = ['cal-cell', inRange && 'in-range', inRange && isStart && 'range-start', inRange && isEnd && 'range-end']
            .filter(Boolean)
            .join(' ')
          const dayClass = ['cal-day', (isStart || isEnd) && 'is-edge', day === todayIso && 'is-today'].filter(Boolean).join(' ')
          const role = isStart && isEnd ? ', 하루' : isStart ? ', 시작' : isEnd ? ', 끝' : ''
          return (
            <span key={day} className={cellClass}>
              <button
                type="button"
                className={dayClass}
                aria-label={`${dateLabel(day)}${day === todayIso ? ', 오늘' : ''}${role}`}
                aria-pressed={isStart || isEnd}
                onClick={() => pick(day)}
              >
                {Number(day.slice(8))}
              </button>
            </span>
          )
        })}
      </div>
      <p className="cal-summary" aria-live="polite">
        {!start ? (
          <span className="muted">시작하는 날을 눌러요.</span>
        ) : !end ? (
          <>
            <strong>{dateLabel(start)} –</strong>
            <span className="muted">끝나는 날을 눌러요. 하루짜리면 같은 날을 한 번 더 눌러요.</span>
          </>
        ) : start === end ? (
          <strong>{dateLabel(start)} · 하루</strong>
        ) : (
          <strong>
            {dateLabel(start)} – {dateLabel(end)} · {dayCount(start, end)}일
          </strong>
        )}
      </p>
    </div>
  )
}
