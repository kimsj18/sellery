import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { listCashDeliveries, markCashPaid } from '../../api/deliveries'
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

/** 현매 입고 (입금 대기·입금 확인 모두). shopId를 주면 그 서점 것만. */
export function useCashDeliveries(shopId?: number) {
  return useQuery({ queryKey: queryKeys.cashDeliveries(shopId), queryFn: () => listCashDeliveries(shopId) })
}

/** 현매 입금 확인(받은 날) 또는 취소(null). 입고 목록·입고 상세도 새로 불러와요. */
export function useMarkCashPaid() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ids, paidOn }: { ids: number[]; paidOn: string | null }) => markCashPaid(ids, paidOn),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.deliveries }),
        queryClient.invalidateQueries({ queryKey: queryKeys.deliveryEach }),
      ]),
  })
}
