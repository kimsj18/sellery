import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createSettlement, deleteSettlements, listSettlements } from '../../api/settlements'
import type { NewSettlement } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

/** 정산 기록. shopId를 주면 그 서점 것만. */
export function useSettlements(filter: { shopId?: number } = {}) {
  return useQuery({
    queryKey: filter.shopId !== undefined ? queryKeys.settlementsOf(filter) : queryKeys.settlements,
    queryFn: () => listSettlements(filter),
  })
}

/** 정산을 바꾸면 서점에 남은 수량(서점 화면, 책 목록)도 바뀌어요. */
function useInvalidateSettlements() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.settlements }),
      queryClient.invalidateQueries({ queryKey: queryKeys.shopStock }),
      queryClient.invalidateQueries({ queryKey: queryKeys.books }),
    ])
}

export function useCreateSettlement() {
  const invalidate = useInvalidateSettlements()
  return useMutation({
    mutationFn: (input: NewSettlement) => createSettlement(input),
    onSuccess: invalidate,
  })
}

export function useDeleteSettlements() {
  const invalidate = useInvalidateSettlements()
  return useMutation({
    mutationFn: (settlementIds: number[]) => deleteSettlements(settlementIds),
    onSuccess: invalidate,
  })
}
