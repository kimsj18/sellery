/** 부수 +/−. 가운데 숫자를 눌러 직접 적을 수도 있어요. */
export function Stepper({
  value,
  onChange,
  min = 1,
  label,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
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
          onChange(Number.isFinite(n) ? n : min)
        }}
        onBlur={() => value < min && onChange(min)}
      />
      <button type="button" aria-label={`${label} 한 부 더하기`} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  )
}
