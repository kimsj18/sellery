import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cancelFairSale,
  createFair,
  deleteFair,
  getFair,
  listFairSales,
  listFairs,
  registerFairSale,
  saveFairItems,
  updateFair,
} from '../../api/fairs'
import type { FairInput, FairItemsSave, NewFair, NewFairSale } from '../../api/types'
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
        // 페어에서 판 수량·샘플북이 재고 계산에 들어가요.
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
        queryClient.invalidateQueries({ queryKey: queryKeys.goods }),
      ]),
  })
}

export function useSaveFairItems() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: FairItemsSave) => saveFairItems(input),
    onSuccess: (_, { fairId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.fair(fairId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fairs }),
        // 샘플(책은 샘플북)은 내 재고에서 빠져요.
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
        queryClient.invalidateQueries({ queryKey: queryKeys.goods }),
      ]),
  })
}

/** 판매 기록. live면 팀원이 등록한 것도 보이게 15초마다 새로 불러와요. */
export function useFairSales(fairId: number, { live = false }: { live?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.fairSales(fairId),
    queryFn: () => listFairSales(fairId),
    refetchInterval: live ? 15_000 : false,
  })
}

/** 판매가 바뀌면: 페어(판 수량·판매 기록)와 내 책·굿즈 재고를 새로 불러와요. */
function useRefreshAfterSale(fairId: number) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.fair(fairId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.books }),
      queryClient.invalidateQueries({ queryKey: queryKeys.goods }),
    ])
}

/** 판매 등록 (담은 것 한 번에, 시간이 찍혀요) */
export function useRegisterFairSale(fairId: number) {
  const refresh = useRefreshAfterSale(fairId)
  return useMutation({
    mutationFn: (input: Omit<NewFairSale, 'fairId'>) => registerFairSale({ ...input, fairId }),
    // 실패해도(누가 먼저 팔아서 모자람 등) 남은 수량을 새로 보여 줘요.
    onSettled: refresh,
  })
}

/** 판매 지우기 (잘못 등록한 것, 판 수량이 돌아와요) */
export function useCancelFairSale(fairId: number) {
  const refresh = useRefreshAfterSale(fairId)
  return useMutation({
    mutationFn: (saleId: number) => cancelFairSale(saleId),
    onSettled: refresh,
  })
}
