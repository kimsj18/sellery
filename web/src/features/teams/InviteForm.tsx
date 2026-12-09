import { useState, type FormEvent } from 'react'
import { toAppError } from '../../api/errors'
import { dateDot, localDate } from '../../lib/format'
import { useAuth } from '../auth/useAuth'
import { useCancelInvite, useInviteToTeam, useTeamInvites } from './hooks'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 이메일로 초대 보내기 + 기다리는 초대 목록. 팀장에게만 보여요. */
export function InviteForm({ teamId }: { teamId: number }) {
  const { profile } = useAuth()
  const { data: invites } = useTeamInvites(teamId, true)
  const invite = useInviteToTeam()
  const cancel = useCancelInvite()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function send(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    const value = email.trim().toLowerCase()
    if (!EMAIL.test(value)) return setError('이메일 형식을 확인해 주세요.')
    if (value === profile?.email?.toLowerCase()) return setError('내 이메일이에요. 상대의 이메일을 적어 주세요.')
    try {
      const { mailed } = await invite.mutateAsync({ teamId, email: value })
      setEmail('')
      setNotice(
        mailed
          ? `${value}로 초대 메일을 보냈어요.`
          : `${value}로 초대했어요. 메일은 보내지 못했으니 직접 알려 주세요.`,
      )
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  async function cancelInvite(inviteId: number) {
    setError(null)
    setNotice(null)
    try {
      await cancel.mutateAsync({ teamId, inviteId })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <section className="card form">
      <div>
        <h2 className="section-title">이메일로 초대</h2>
        <p className="muted" style={{ fontSize: 13 }}>
          상대의 카카오·구글 계정 이메일을 적으면 초대 메일이 가요. 상대가 그 계정으로 sellery에 로그인해서 참가를
          눌러야 팀원이 돼요.
        </p>
      </div>
      <form onSubmit={send} style={{ display: 'flex', gap: 8 }}>
        <label htmlFor="invite-email" className="sr-only">
          초대할 이메일
        </label>
        <input
          id="invite-email"
          className="input"
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          placeholder="name@example.com"
          style={{ flex: 1, minWidth: 0 }}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={invite.isPending}>
          {invite.isPending ? '보내는 중…' : '초대'}
        </button>
      </form>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="form-notice" role="status">
          {notice}
        </p>
      )}

      {invites && invites.length > 0 && (
        <div className="field">
          <span className="label">기다리는 초대</span>
          <ul className="plain-list">
            {invites.map((i) => (
              <li key={i.inviteId} className="list-row">
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ overflowWrap: 'anywhere' }}>{i.email}</span>
                  <span className="muted num" style={{ fontSize: 12 }}>
                    {dateDot(localDate(i.createdAt))} 보냄
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  disabled={cancel.isPending}
                  onClick={() => cancelInvite(i.inviteId)}
                >
                  취소
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
