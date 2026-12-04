/** 둘 중 하나 고르기 (입고/반품, 위탁/현매). variant="pills"면 테두리 버튼 모양 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  variant = 'segmented',
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  variant?: 'segmented' | 'pills'
}) {
  return (
    <div role="group" aria-label={label} className={variant}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
