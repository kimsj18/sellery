import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { listTeams } from '../../api/teams'
import { PageHeader } from '../../components/PageHeader'
import { queryKeys } from '../../lib/queryKeys'
import { useAuth } from '../auth/useAuth'
import { useAcceptInvite } from './hooks'

/** 팀 화면에 띄울 안내 (location.state) */
export type JoinedState = { joined: 'new' | 'already' }

/**
 * 초대 메일의 [초대 수락하기]로 여는 화면 (/invites/:inviteId?team=팀 ID).
 * 열리면 바로 수락하고 그 팀 화면으로 가요. 앱의 받은 초대 [참가하기]와 같은 수락이라 둘 중 먼저 누른 쪽으로 돼요.
 * 이미 그 팀의 팀원이면(앱에서 먼저 수락) 팀 화면으로 보내고, 아니면 왜 안 되는지 알려 줘요.
 */
export function InviteAcceptPage() {
  const { inviteId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { profile } = useAuth()
  const accept = useAcceptInvite()
  const [failed, setFailed] = useState(false)
  // 개발 모드(StrictMode)에서 두 번 부르지 않게
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const id = Number(inviteId)
    const teamId = Number(params.get('team'))

    async function run() {
      try {
        if (!Number.isInteger(id)) throw new Error('초대 번호가 없어요')
        const joinedTeamId = await accept.mutateAsync(id)
        navigate(`/teams/${joinedTeamId}`, { replace: true, state: { joined: 'new' } satisfies JoinedState })
      } catch {
        const teams = await queryClient.fetchQuery({ queryKey: queryKeys.teams, queryFn: listTeams }).catch(() => [])
        if (teams.some((t) => t.teamId === teamId)) {
          navigate(`/teams/${teamId}`, { replace: true, state: { joined: 'already' } satisfies JoinedState })
        } else {
          setFailed(true)
        }
      }
    }
    void run()
  }, [accept, inviteId, navigate, params, queryClient])

  return (
    <div className="page">
      <PageHeader title="팀 초대" back="/teams" />
      {!failed ? (
        <p className="muted">초대를 수락하는 중…</p>
      ) : (
        <section className="card form">
          <p className="form-error" role="alert">
            초대를 찾을 수 없어요.
          </p>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>
            초대가 취소됐거나, 메일을 받은 주소와 다른 계정으로 로그인했을 수 있어요. 메일을 받은 주소를 쓰는
            카카오·구글 계정으로 로그인해 주세요.
          </p>
          {profile?.email && (
            <p className="muted" style={{ fontSize: 13, overflowWrap: 'anywhere' }}>
              지금 로그인한 계정: {profile.email}
            </p>
          )}
          <Link to="/teams" className="btn btn-outline">
            팀 목록 보기
          </Link>
        </section>
      )}
    </div>
  )
}
