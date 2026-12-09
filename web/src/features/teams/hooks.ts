import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  acceptInvite,
  createTeam,
  deleteInvite,
  deleteTeam,
  getTeam,
  inviteToTeam,
  sendInviteEmail,
  listReceivedInvites,
  listTeamInvites,
  listTeams,
  removeMember,
  transferTeamLeader,
  updateTeam,
} from '../../api/teams'
import type { TeamInput } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

export function useTeams() {
  return useQuery({ queryKey: queryKeys.teams, queryFn: listTeams })
}

export function useTeam(teamId: number) {
  return useQuery({ queryKey: queryKeys.team(teamId), queryFn: () => getTeam(teamId) })
}

/** 보낸 초대는 팀장만 봐요. 팀장이 아니면 부르지 않아요. */
export function useTeamInvites(teamId: number, enabled: boolean) {
  return useQuery({ queryKey: queryKeys.teamInvites(teamId), queryFn: () => listTeamInvites(teamId), enabled })
}

export function useReceivedInvites() {
  return useQuery({ queryKey: queryKeys.receivedInvites, queryFn: listReceivedInvites })
}

export function useCreateTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TeamInput) => createTeam(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.teams }),
  })
}

export function useUpdateTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teamId, input }: { teamId: number; input: TeamInput }) => updateTeam(teamId, input),
    onSuccess: (_, { teamId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.teams }),
        queryClient.invalidateQueries({ queryKey: queryKeys.team(teamId) }),
      ]),
  })
}

/** 팀 지우기·나가기 뒤에는 팀 화면을 떠나요. 그 팀(queryKeys.team)은 새로 불러오지 않아요("찾을 수 없어요"가 잠깐 뜨지 않게). */
export function useDeleteTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (teamId: number) => deleteTeam(teamId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.teams }),
  })
}

export function useLeaveTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (myMemberId: number) => removeMember(myMemberId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.teams }),
  })
}

/** 팀장이 팀원 빼기 */
export function useRemoveMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ memberId }: { teamId: number; memberId: number }) => removeMember(memberId),
    onSuccess: (_, { teamId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.team(teamId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teams }),
      ]),
  })
}

/** 팀장 넘기기. 팀 페어마다 팀장이 할 수 있는 것도 바뀌어서 페어도 다시 불러와요. */
export function useTransferLeader() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teamId, userId }: { teamId: number; userId: number }) => transferTeamLeader(teamId, userId),
    onSuccess: (_, { teamId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.team(teamId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teams }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fairEach }),
        // 넘긴 뒤에는 보낸 초대를 볼 수 없어요
        queryClient.removeQueries({ queryKey: queryKeys.teamInvites(teamId) }),
      ]),
  })
}

export function useInviteToTeam() {
  const queryClient = useQueryClient()
  return useMutation({
    // 초대를 저장한 뒤 메일을 보내요. 메일이 안 가도 초대는 남아요. { mailed }를 돌려줘요.
    mutationFn: async ({ teamId, email }: { teamId: number; email: string }) => {
      const inviteId = await inviteToTeam(teamId, email)
      return { mailed: await sendInviteEmail(inviteId) }
    },
    onSuccess: (_, { teamId }) => queryClient.invalidateQueries({ queryKey: queryKeys.teamInvites(teamId) }),
  })
}

/** 팀장이 보낸 초대 취소 */
export function useCancelInvite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ inviteId }: { teamId: number; inviteId: number }) => deleteInvite(inviteId),
    onSuccess: (_, { teamId }) => queryClient.invalidateQueries({ queryKey: queryKeys.teamInvites(teamId) }),
  })
}

export function useAcceptInvite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (inviteId: number) => acceptInvite(inviteId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.receivedInvites }),
        queryClient.invalidateQueries({ queryKey: queryKeys.teams }),
      ]),
  })
}

/** 받은 초대 거절 */
export function useDeclineInvite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (inviteId: number) => deleteInvite(inviteId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.receivedInvites }),
  })
}
