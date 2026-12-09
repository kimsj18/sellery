import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { TeamDetail, TeamMember } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { PageHeader } from '../../components/PageHeader'
import { useAuth } from '../auth/useAuth'
import { useDeleteTeam, useLeaveTeam, useRemoveMember, useTeam, useTransferLeader } from './hooks'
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
              canManage={isOwner && member.role !== 'OWNER'}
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

/**
 * 팀원 한 줄. 팀장은 다른 팀원에게 팀장을 넘기거나 팀원을 뺄 수 있어요(둘 다 한 번 더 물어봐요).
 * 2026-12-10 사용자: "페어 팀장은 넘길수 있어야해". 팀장은 팀에 한 명이라 넘기면 나는 팀원이 돼요.
 */
function MemberRow({
  teamId,
  member,
  isMe,
  canManage,
}: {
  teamId: number
  member: TeamMember
  isMe: boolean
  /** 내가 팀장이고 이 줄은 다른 팀원 */
  canManage: boolean
}) {
  const removeMember = useRemoveMember()
  const transferLeader = useTransferLeader()
  const [confirming, setConfirming] = useState<'remove' | 'transfer' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const pending = removeMember.isPending || transferLeader.isPending

  async function run() {
    setError(null)
    try {
      if (confirming === 'remove') await removeMember.mutateAsync({ teamId, memberId: member.memberId })
      else await transferLeader.mutateAsync({ teamId, userId: member.userId })
      setConfirming(null)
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
      {canManage && !confirming && (
        <span style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirming('transfer')}>
            팀장 넘기기
          </button>
          <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirming('remove')}>
            빼기
          </button>
        </span>
      )}
      {confirming && (
        <div className="delete-confirm" style={{ flexBasis: '100%' }}>
          <p>
            {confirming === 'transfer' ? (
              <>
                <strong>{member.nickname}님에게 팀장을 넘길까요?</strong> 나는 팀원이 돼요. 팀원 초대·빼기, 팀 페어 수정·지우기,
                팀원 책·굿즈 고치기는 새 팀장이 해요.
              </>
            ) : (
              <>
                <strong>{member.nickname}님을 팀에서 뺄까요?</strong> 다시 들어오려면 초대를 받아야 해요.
              </>
            )}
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
                setConfirming(null)
                setError(null)
              }}
            >
              취소
            </button>
            {confirming === 'transfer' ? (
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={pending} onClick={run}>
                {pending ? '넘기는 중…' : '넘기기'}
              </button>
            ) : (
              <button type="button" className="btn btn-danger" style={{ flex: 1 }} disabled={pending} onClick={run}>
                {pending ? '빼는 중…' : '빼기'}
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  )
}
