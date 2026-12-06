import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createDeliveries, deleteDelivery, getDelivery, listDeliveries, updateDelivery } from '../../api/deliveries'
import type { DeliveryUpdate, NewDelivery } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

export function useDeliveries() {
  return useQuery({ queryKey: queryKeys.deliveries, queryFn: () => listDeliveries() })
}

export function useDelivery(deliveryId: number) {
  return useQuery({ queryKey: queryKeys.delivery(deliveryId), queryFn: () => getDelivery(deliveryId) })
}

/** 입고·반품을 바꾸면 재고·서점 수량(책 목록)도 바뀌어요. */
function useInvalidateDeliveries() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.deliveries }),
      queryClient.invalidateQueries({ queryKey: queryKeys.books }),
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
