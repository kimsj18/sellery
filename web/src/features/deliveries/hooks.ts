import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createDeliveries, deleteDelivery, getDelivery, listDeliveries, updateDelivery } from '../../api/deliveries'
import type { DeliveryFilter, DeliveryUpdate, NewDelivery } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

/** 입고 기록. filter로 책이나 서점 것만 볼 수 있어요. */
export function useDeliveries(filter: DeliveryFilter = {}) {
  const narrowed = filter.bookId !== undefined || filter.shopId !== undefined
  return useQuery({
    queryKey: narrowed ? queryKeys.deliveriesOf(filter) : queryKeys.deliveries,
    queryFn: () => listDeliveries(filter),
  })
}

export function useDelivery(deliveryId: number) {
  return useQuery({ queryKey: queryKeys.delivery(deliveryId), queryFn: () => getDelivery(deliveryId) })
}

/** 입고·반품을 바꾸면 재고·서점 수량(책 목록, 서점 화면)도 바뀌어요. */
function useInvalidateDeliveries() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.deliveries }),
      queryClient.invalidateQueries({ queryKey: queryKeys.books }),
      queryClient.invalidateQueries({ queryKey: queryKeys.shopStock }),
    ])
}

export function useCreateDeliveries() {
  const invalidate = useInvalidateDeliveries()
  return useMutation({
    mutationFn: (input: NewDelivery) => createDeliveries(input),
    onSuccess: invalidate,
  })
}

export function useUpdateDelivery() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateDeliveries()
  return useMutation({
    mutationFn: (input: DeliveryUpdate) => updateDelivery(input),
    onSuccess: (_, input) =>
      Promise.all([invalidate(), queryClient.invalidateQueries({ queryKey: queryKeys.delivery(input.deliveryId) })]),
  })
}

export function useDeleteDelivery() {
  const invalidate = useInvalidateDeliveries()
  return useMutation({
    mutationFn: (deliveryId: number) => deleteDelivery(deliveryId),
    onSuccess: invalidate,
  })
}
