import { useState } from 'react'
import { toAppError } from '../api/errors'

/** 지우기 버튼. 누르면 한 번 더 묻고, "지우기"를 눌러야 지워요. 못 지우면 이유를 보여 줘요. (팀 나가기처럼 다른 말로도 써요) */
export function DeleteButton({
  label,
  warning,
  question = '정말 지울까요?',
  confirmLabel = '지우기',
  pendingLabel = '지우는 중…',
  onDelete,
}: {
  /** 처음 보이는 버튼 글자. 예: "이 책 지우기" */
  label: string
  /** 한 번 더 물을 때 같이 보여 줄 안내 */
  warning?: string
  question?: string
  confirmLabel?: string
  pendingLabel?: string
  onDelete: () => Promise<unknown>
}) {
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run() {
    setPending(true)
    setError(null)
    try {
      await onDelete()
    } catch (err) {
      setError(toAppError(err).message)
    } finally {
      setPending(false)
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="btn btn-danger-ghost btn-block" onClick={() => setConfirming(true)}>
        {label}
      </button>
    )
  }

  return (
    <div className="delete-confirm">
      <p>
        <strong>{question}</strong> {warning}
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="btn btn-outline"
          style={{ flex: 1 }}
          disabled={pending}
          onClick={() => {
            setConfirming(false)
            setError(null)
          }}
        >
          취소
        </button>
        <button type="button" className="btn btn-danger" style={{ flex: 1 }} disabled={pending} onClick={run}>
          {pending ? pendingLabel : confirmLabel}
        </button>
      </div>
    </div>
  )
}
