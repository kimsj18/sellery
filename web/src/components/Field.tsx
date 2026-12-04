import { useId, type ReactNode } from 'react'

/** 라벨 + 입력칸. children에 id를 넘겨서 라벨과 연결해요. */
export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string
  required?: boolean
  hint?: ReactNode
  children: (id: string) => ReactNode
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children(id)}
      {hint && <span className="hint">{hint}</span>}
    </div>
  )
}
