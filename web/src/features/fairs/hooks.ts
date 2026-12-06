import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFair, deleteFair, getFair, listFairs, saveMyFairItems, sellFairItem, updateFair } from '../../api/fairs'
import type { FairDetail, FairInput, FairItemKind, MyFairItemsSave, NewFair } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

export function useFairs() {
  return useQuery({ queryKey: queryKeys.fairs, queryFn: listFairs })
}

/** live: 판매 화면처럼 팀원이 누른 것도 보여야 하면 15초마다 새로 불러와요. */
export function useFair(fairId: number, { live = false }: { live?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.fair(fairId),
    queryFn: () => getFair(fairId),
    refetchInterval: live ? 15_000 : false,
  })
}

export function useCreateFair() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewFair) => createFair(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.fairs }),
  })
}

export function useUpdateFair() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ fairId, input }: { fairId: number; input: FairInput }) => updateFair(fairId, input),
    onSuccess: (_, { fairId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.fairs }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fair(fairId) }),
      ]),
  })
}

/** 지운 페어(queryKeys.fair)는 새로 불러오지 않아요("찾을 수 없어요"가 잠깐 뜨지 않게). */
export function useDeleteFair() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (fairId: number) => deleteFair(fairId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.fairs }),
        // 페어에서 판 수량이 재고 계산에 들어가요.
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
      ]),
  })
}

export function useSaveMyFairItems() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: MyFairItemsSave) => saveMyFairItems(input),
    onSuccess: (_, { fairId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.fair(fairId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fairs }),
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
      ]),
  })
}

export interface SellInput {
  kind: FairItemKind
  itemId: number
  delta: 1 | -1
}

/**
 * 판매 기록(+1 팔림, -1 되돌리기).
 * 누르자마자 화면 숫자를 바꾸고(서버를 기다리지 않아요), 실패하면 그 한 번만 되돌려요.
 * 빠르게 여러 번 눌러도 마지막 기록이 끝난 뒤에 한 번만 새로 불러와요.
 */
export function useSellFairItem(fairId: number) {
  const queryClient = useQueryClient()
  const key = queryKeys.fair(fairId)
  const mutationKey = ['fair-sell', fairId]

  const apply = ({ kind, itemId, delta }: SellInput) =>
    queryClient.setQueryData<FairDetail>(key, (fair) =>
      fair && {
        ...fair,
        items: fair.items.map((i) => (i.kind === kind && i.itemId === itemId ? { ...i, sold: i.sold + delta } : i)),
      },
    )

  return useMutation({
    mutationKey,
    mutationFn: ({ kind, itemId, delta }: SellInput) => sellFairItem(kind, itemId, delta),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: key })
      apply(input)
    },
    onError: (_err, input) => apply({ ...input, delta: input.delta === 1 ? -1 : 1 }),
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey }) > 1) return
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        // 페어에서 판 수량이 책 재고 계산에 들어가요.
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
      ])
    },
  })
}
