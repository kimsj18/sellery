/** 부수 +/−. 가운데 숫자를 눌러 직접 적을 수도 있어요. */
export function Stepper({
  value,
  onChange,
  min = 1,
  max = Infinity,
  label,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  /** 더 늘릴 수 없는 수 (판매 등록 창: 남은 수량) */
  max?: number
  label: string
}) {
  return (
    <div className="stepper">
      <button type="button" aria-label={`${label} 한 부 빼기`} onClick={() => onChange(Math.max(min, value - 1))}>
        −
      </button>
      <input
        aria-label={`${label} 부수`}
        inputMode="numeric"
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/\D/g, ''))
          onChange(Number.isFinite(n) ? Math.min(n, max) : min)
        }}
        onBlur={() => value < min && onChange(min)}
      />
      <button
        type="button"
        aria-label={`${label} 한 부 더하기`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        +
      </button>
    </div>
  )
}
