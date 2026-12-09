import { supabase } from './client'
import { AppError, check, toAppError } from './errors'
import type { ReceivedInvite, Team, TeamDetail, TeamInput, TeamInvite, TeamMember, TeamRole } from './types'

// 화면에서는 "팀", DB에서는 studios(작업실) 표예요. 2단계(Spring)에서도 표 이름은 그대로예요.
// 팀원은 팀을 만든 사람(팀장)과 이메일 초대를 수락한 사람만 될 수 있어요. (DB가 막아요)

/** 내가 들어가 있는 팀 (최근에 만든 팀이 위) */
export async function listTeams(): Promise<Team[]> {
  const rows = check(
    await supabase
      .from('studios')
      .select('studio_id, name, memo, studio_members(user_id, role)')
      .order('created_at', { ascending: false }),
  )
  return rows.map((r) => ({
    teamId: r.studio_id,
    name: r.name,
    memo: r.memo,
    memberCount: r.studio_members.length,
    ownerUserId: r.studio_members.find((m) => m.role === 'OWNER')?.user_id ?? null,
  }))
}

/** 팀 하나와 팀원. 팀원이 아니면 "찾을 수 없어요". */
export async function getTeam(teamId: number): Promise<TeamDetail> {
  if (!Number.isInteger(teamId)) throw new AppError('팀을 찾을 수 없어요.')

  const { data: row, error } = await supabase
    .from('studios')
    .select('studio_id, name, memo, studio_members(studio_member_id, user_id, role, joined_at, users(nickname, publisher_name))')
    .eq('studio_id', teamId)
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!row) throw new AppError('팀을 찾을 수 없어요. 팀에서 나왔거나 팀이 지워졌을 수 있어요.')

  const members: TeamMember[] = row.studio_members
    .map((m) => ({
      memberId: m.studio_member_id,
      userId: m.user_id,
      nickname: m.users?.nickname ?? '',
      publisherName: m.users?.publisher_name ?? null,
      role: m.role as TeamRole,
      joinedAt: m.joined_at,
    }))
    // 팀장이 맨 위, 나머지는 들어온 순서
    .sort((a, b) => (a.role === b.role ? a.joinedAt.localeCompare(b.joinedAt) : a.role === 'OWNER' ? -1 : 1))

  return {
    teamId: row.studio_id,
    name: row.name,
    memo: row.memo,
    memberCount: members.length,
    ownerUserId: members.find((m) => m.role === 'OWNER')?.userId ?? null,
    members,
  }
}

/** 팀을 만들고 나를 팀장으로 넣어요. 새 팀 ID를 돌려줘요. */
export async function createTeam(input: TeamInput): Promise<number> {
  return check(await supabase.rpc('create_studio', { p_name: input.name, p_memo: input.memo ?? undefined }))
}

/** 팀 이름·메모 고치기 (팀장만) */
export async function updateTeam(teamId: number, input: TeamInput): Promise<void> {
  const updated = check(
    await supabase.from('studios').update({ name: input.name, memo: input.memo }).eq('studio_id', teamId).select('studio_id'),
  )
  if (updated.length === 0) throw new AppError('팀장만 수정할 수 있어요.')
}

/** 팀 지우기 (팀장만). 팀원 목록과 보낸 초대는 DB가 같이 지워요. */
export async function deleteTeam(teamId: number): Promise<void> {
  const { data, error } = await supabase.from('studios').delete().eq('studio_id', teamId).select('studio_id')
  // 이 팀으로 나간 페어 기록이 있으면 DB가 막아요.
  if (error?.code === '23503') throw new AppError('페어 기록이 있는 팀은 지울 수 없어요.')
  if (error) throw toAppError(error)
  if (!data?.length) throw new AppError('팀장만 지울 수 있어요.')
}

/** 팀원 빼기(팀장) 또는 팀 나가기(나). 팀장 줄은 못 지워요. */
export async function removeMember(memberId: number): Promise<void> {
  const deleted = check(
    await supabase.from('studio_members').delete().eq('studio_member_id', memberId).select('studio_member_id'),
  )
  if (deleted.length === 0) throw new AppError('뺄 수 없는 팀원이에요.')
}

/**
 * 팀장 넘기기 (팀장만, 이 팀의 팀원에게만). 그 팀원이 팀장이 되고 나는 팀원이 돼요.
 * 팀장은 팀 페어 정보 수정·지우기와 팀원 책·굿즈 고치기도 해요. DB가 두 사람 역할을 한 번에 바꿔요.
 */
export async function transferTeamLeader(teamId: number, userId: number): Promise<void> {
  const { error } = await supabase.rpc('transfer_studio_owner', { p_studio_id: teamId, p_user_id: userId })
  if (error?.code === '42501') throw new AppError('팀장만 팀장을 넘길 수 있어요. 이미 넘겼는지 확인해 주세요.')
  if (error?.code === 'P0002') throw new AppError('이 팀의 팀원에게만 넘길 수 있어요. 팀에서 나갔는지 확인해 주세요.')
  if (error) throw toAppError(error)
}

// ---------- 초대 ----------

/** 팀장이 보낸 초대 (기다리는 중). 팀장이 아니면 빈 목록이에요. */
export async function listTeamInvites(teamId: number): Promise<TeamInvite[]> {
  const rows = check(
    await supabase
      .from('studio_invites')
      .select('studio_invite_id, email, created_at')
      .eq('studio_id', teamId)
      .order('created_at', { ascending: false }),
  )
  return rows.map((r) => ({ inviteId: r.studio_invite_id, email: r.email, createdAt: r.created_at }))
}

/**
 * 이메일로 초대 보내기 (팀장만). 이메일은 소문자로 저장해요. 초대 ID를 돌려줘요.
 * 그 이메일이 가입돼 있는지는 알려 주지 않아요. (남의 가입 여부를 떠보지 못하게)
 */
export async function inviteToTeam(teamId: number, email: string): Promise<number> {
  const { data, error } = await supabase
    .from('studio_invites')
    .insert({ studio_id: teamId, email: email.trim().toLowerCase() })
    .select('studio_invite_id')
    .single()
  if (error?.code === '23505') throw new AppError('이미 초대한 이메일이에요.')
  if (error?.code === '23514') throw new AppError('이메일 형식을 확인해 주세요.')
  if (error?.code === '42501') throw new AppError('팀장만 초대할 수 있어요.')
  if (error) throw toAppError(error)
  return data.studio_invite_id
}

/**
 * 초대 메일 보내기. 서버 함수(supabase/functions/send-invite-email)가 팀장인지 확인하고 Gmail로 보내요.
 * 못 보내도 초대는 그대로 있어요. 보냈으면 true.
 */
export async function sendInviteEmail(inviteId: number): Promise<boolean> {
  const { error } = await supabase.functions.invoke('send-invite-email', { body: { inviteId } })
  if (error) console.warn('초대 메일을 보내지 못했어요', error)
  return !error
}

/** 초대 지우기: 팀장은 취소, 받은 사람은 거절이에요. */
export async function deleteInvite(inviteId: number): Promise<void> {
  const deleted = check(
    await supabase.from('studio_invites').delete().eq('studio_invite_id', inviteId).select('studio_invite_id'),
  )
  if (deleted.length === 0) throw new AppError('초대를 찾을 수 없어요. 이미 취소됐을 수 있어요.')
}

/** 나에게 온 초대 (로그인 계정의 확인된 이메일로 온 것) */
export async function listReceivedInvites(): Promise<ReceivedInvite[]> {
  const rows = check(await supabase.rpc('my_studio_invites'))
  return rows.map((r) => ({
    inviteId: r.invite_id,
    teamId: r.studio_id,
    teamName: r.studio_name,
    invitedBy: r.invited_by_nickname,
    memberCount: Number(r.member_count),
    createdAt: r.created_at,
  }))
}

/** 초대 수락: 팀원이 돼요. 들어간 팀 ID를 돌려줘요. */
export async function acceptInvite(inviteId: number): Promise<number> {
  return check(await supabase.rpc('accept_studio_invite', { p_invite_id: inviteId }))
}
