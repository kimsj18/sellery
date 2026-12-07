import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { deleteMyAccount } from '../../api/auth'
import { toAppError } from '../../api/errors'

/**
 * 회원 탈퇴('나' 화면 맨 아래). 무엇이 지워지는지 보여 주고, 체크해야 [탈퇴하기]를 누를 수 있어요.
 * 2026-12-08 사용자: "회원탈퇴 기능 만들고" (스토어에 올리려면 앱 안에서 탈퇴가 돼야 해요)
 */
export function DeleteAccount() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [agree, setAgree] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onDelete() {
    setPending(true)
    setError(null)
    try {
      await deleteMyAccount()
      // 로그인이 지워지면 로그인 화면으로 넘어가요. 남은 기록은 이 기기에서도 지워요.
      queryClient.clear()
    } catch (err) {
      setError(toAppError(err).message)
      setPending(false)
    }
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-danger-ghost btn-block" onClick={() => setOpen(true)}>
        회원 탈퇴
      </button>
    )
  }

  return (
    <section className="delete-confirm" aria-labelledby="delete-account-title">
      <h2 id="delete-account-title" className="section-title">
        회원 탈퇴
      </h2>
      <p>탈퇴하면 아래 기록이 모두 지워지고 되돌릴 수 없어요.</p>
      <ul className="delete-account-list">
        <li>내 책·굿즈·서점, 입고·정산 기록, 올린 사진</li>
        <li>혼자 나간 페어와 그 판매 기록</li>
        <li>팀 페어에 넣은 내 책·굿즈와 그 판매 기록 (팀원 것은 남아요)</li>
      </ul>
      <p className="muted" style={{ fontSize: 13 }}>
        내가 팀장인 팀은 가장 먼저 들어온 팀원이 팀장이 돼요. 나 혼자인 팀은 팀과 팀 페어도 지워져요.
      </p>
      <label className="check-pill" style={{ alignSelf: 'flex-start' }}>
        <input type="checkbox" checked={agree} disabled={pending} onChange={(e) => setAgree(e.target.checked)} />
        모두 지워지는 걸 알고 탈퇴할게요
      </label>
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
            setOpen(false)
            setAgree(false)
            setError(null)
          }}
        >
          취소
        </button>
        <button type="button" className="btn btn-danger" style={{ flex: 1 }} disabled={!agree || pending} onClick={onDelete}>
          {pending ? '탈퇴하는 중…' : '탈퇴하기'}
        </button>
      </div>
    </section>
  )
}
