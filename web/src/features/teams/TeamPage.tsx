import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { TeamDetail, TeamMember } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { PageHeader } from '../../components/PageHeader'
import { useAuth } from '../auth/useAuth'
import { useDeleteTeam, useLeaveTeam, useRemoveMember, useTeam } from './hooks'
import type { JoinedState } from './InviteAcceptPage'
import { InviteForm } from './InviteForm'
import { TeamForm } from './TeamForm'

/** 팀 화면(/teams/:teamId): 팀 정보, 팀원, 초대(팀장), 나가기·지우기 */
export function TeamPage() {
  const { teamId } = useParams()
  return <TeamLoader key={teamId} teamId={Number(teamId)} />
}

function TeamLoader({ teamId }: { teamId: number }) {
  const { data: team, error } = useTeam(teamId)
  if (team) return <TeamView team={team} />
  return (
    <div className="page">
      <PageHeader title="팀" back="/teams" />
      {error ? (
        <p className="form-error" role="alert">
          {toAppError(error).message}
        </p>
      ) : (
        <p className="muted">불러오는 중…</p>
      )}
    </div>
  )
}

function TeamView({ team }: { team: TeamDetail }) {
  const navigate = useNavigate()
  const location = useLocation()
  // 초대를 수락하고 왔으면 (앱의 [참가하기]나 메일의 [초대 수락하기])
  const joined = (location.state as JoinedState | null)?.joined
  const { profile } = useAuth()
  const deleteTeam = useDeleteTeam()
  const leaveTeam = useLeaveTeam()
  const [editing, setEditing] = useState(false)
  const isOwner = team.ownerUserId === profile?.userId
  const me = team.members.find((m) => m.userId === profile?.userId)

  return (
    <div className="page">
      <PageHeader title={team.name} back="/teams" />
      {joined && (
        <p className="form-notice" role="status">
          {joined === 'new' ? '팀에 들어왔어요.' : '이미 이 팀의 팀원이에요.'}
        </p>
      )}

      {editing ? (
        <TeamForm team={team} onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
      ) : (
        <section className="card">
          <div className="card-meta">
            <span>팀원 {team.memberCount}명</span>
            <span>{isOwner ? '내가 팀장' : '팀원'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <h2 className="book-title" style={{ fontSize: 20 }}>
                {team.name}
              </h2>
              {team.memo && (
                <span className="muted" style={{ fontSize: 13 }}>
                  {team.memo}
                </span>
              )}
            </div>
            {isOwner && (
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
                수정
              </button>
            )}
          </div>
        </section>
      )}

      <section className="card form" style={{ gap: 4 }}>
        <h2 className="section-title">팀원</h2>
        <ul className="plain-list">
          {team.members.map((member) => (
            <MemberRow
              key={member.memberId}
              teamId={team.teamId}
              member={member}
              isMe={member.userId === profile?.userId}
              canRemove={isOwner && member.role !== 'OWNER'}
            />
          ))}
        </ul>
      </section>

      {isOwner && <InviteForm teamId={team.teamId} />}

      {isOwner ? (
        <DeleteButton
          label="이 팀 지우기"
          warning="팀원 목록과 보낸 초대도 같이 지워져요. 페어 기록이 있는 팀은 지울 수 없어요."
          onDelete={async () => {
            await deleteTeam.mutateAsync(team.teamId)
            navigate('/teams', { replace: true })
          }}
        />
      ) : (
        me && (
          <DeleteButton
            label="팀 나가기"
            question="팀에서 나갈까요?"
            warning="다시 들어오려면 팀장에게 초대를 받아야 해요."
            confirmLabel="나가기"
            pendingLabel="나가는 중…"
            onDelete={async () => {
              await leaveTeam.mutateAsync(me.memberId)
              navigate('/teams', { replace: true })
            }}
          />
        )
      )}
    </div>
  )
}

/** 팀원 한 줄. 팀장은 다른 팀원을 뺄 수 있어요(한 번 더 물어봐요). */
function MemberRow({
  teamId,
  member,
  isMe,
  canRemove,
}: {
  teamId: number
  member: TeamMember
  isMe: boolean
  canRemove: boolean
}) {
  const removeMember = useRemoveMember()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setError(null)
    try {
      await removeMember.mutateAsync({ teamId, memberId: member.memberId })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <li className="list-row" style={{ flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
          {member.nickname}
          {member.role === 'OWNER' && <span className="badge">팀장</span>}
          {isMe && <span className="badge badge-soft">나</span>}
        </span>
        {member.publisherName && (
          <span className="muted" style={{ fontSize: 13 }}>
            {member.publisherName}
          </span>
        )}
      </div>
      {canRemove &&
        (confirming ? (
          <span style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-outline" disabled={removeMember.isPending} onClick={() => setConfirming(false)}>
              취소
            </button>
            <button type="button" className="btn btn-danger" disabled={removeMember.isPending} onClick={remove}>
              {removeMember.isPending ? '빼는 중…' : '빼기'}
            </button>
          </span>
        ) : (
          <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirming(true)}>
            빼기
          </button>
        ))}
      {error && (
        <p className="form-error" role="alert" style={{ flexBasis: '100%' }}>
          {error}
        </p>
      )}
    </li>
  )
}
