import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toAppError } from '../../api/errors'
import { FairTabs } from '../../app/SectionTabs'
import type { ReceivedInvite } from '../../api/types'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { useAuth } from '../auth/useAuth'
import { useAcceptInvite, useDeclineInvite, useReceivedInvites, useTeams } from './hooks'
import type { JoinedState } from './InviteAcceptPage'
import { TeamForm } from './TeamForm'

/** 내 팀: 받은 초대 + 내 팀 목록 + 팀 만들기 */
export function TeamsPage() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { data: teams, isPending, error } = useTeams()
  const { data: invites } = useReceivedInvites()
  const [creating, setCreating] = useState(false)

  return (
    <div className="page">
      <PageHeader
        title="페어"
        action={
          !creating && (
            <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
              <Icon name="plus" size={18} strokeWidth={2} />팀 만들기
            </button>
          )
        }
      />
      <FairTabs />

      {invites && invites.length > 0 && (
        <section className="form" aria-label="받은 초대">
          <h2 className="section-title">받은 초대 {invites.length}</h2>
          {invites.map((invite) => (
            <InviteCard key={invite.inviteId} invite={invite} onAccepted={(teamId) => navigate(`/teams/${teamId}`, { state: { joined: 'new' } satisfies JoinedState })} />
          ))}
        </section>
      )}

      {creating && (
        <TeamForm onSaved={(teamId) => navigate(`/teams/${teamId}`)} onCancel={() => setCreating(false)} />
      )}

      {isPending && <p className="muted">불러오는 중…</p>}
      {error && (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      )}

      {teams && teams.length === 0 && !creating && (
        <div className="card empty">
          <p>
            아직 팀이 없어요.
            <br />
            페어에 같이 나가는 사람들과 팀을 만들어 보세요.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            첫 팀 만들기
          </button>
        </div>
      )}

      {teams?.map((team) => (
        <Link key={team.teamId} to={`/teams/${team.teamId}`} className="card card-link">
          <span className="card-meta">
            <span>팀원 {team.memberCount}명</span>
            <span>{team.ownerUserId === profile?.userId ? '내가 팀장' : '팀원'}</span>
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="book-title" style={{ fontSize: 20 }}>
              {team.name}
            </span>
            {team.memo && (
              <span className="muted" style={{ fontSize: 13 }}>
                {team.memo}
              </span>
            )}
          </span>
        </Link>
      ))}
    </div>
  )
}

/** 받은 초대 한 장: 참가하기 / 거절 */
function InviteCard({ invite, onAccepted }: { invite: ReceivedInvite; onAccepted: (teamId: number) => void }) {
  const accept = useAcceptInvite()
  const decline = useDeclineInvite()
  const [error, setError] = useState<string | null>(null)
  const busy = accept.isPending || decline.isPending

  async function run(action: 'accept' | 'decline') {
    setError(null)
    try {
      if (action === 'accept') onAccepted(await accept.mutateAsync(invite.inviteId))
      else await decline.mutateAsync(invite.inviteId)
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <article className="card form" style={{ gap: 10 }}>
      <div>
        <div className="card-meta">
          <span>받은 초대</span>
          <span>팀원 {invite.memberCount}명</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="book-title" style={{ fontSize: 20 }}>
            {invite.teamName}
          </span>
          <span className="muted" style={{ fontSize: 13 }}>
            {invite.invitedBy}님이 초대했어요
          </span>
        </div>
      </div>
      <p className="info-box">
        참가하면 팀원들이 내 책 목록을 볼 수 있어요. 같이 나가는 페어에 서로의 책을 넣기 위해서예요.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-outline" style={{ flex: 1 }} disabled={busy} onClick={() => run('decline')}>
          {decline.isPending ? '거절하는 중…' : '거절'}
        </button>
        <button type="button" className="btn btn-primary" style={{ flex: 2 }} disabled={busy} onClick={() => run('accept')}>
          {accept.isPending ? '참가하는 중…' : '참가하기'}
        </button>
      </div>
    </article>
  )
}
