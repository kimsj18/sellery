import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createDeliveries, listDeliveries } from '../../api/deliveries'
import type { NewDelivery } from '../../api/types'
import { booksKey } from '../books/hooks'

export const deliveriesKey = ['deliveries'] as const

export function useDeliveries() {
  return useQuery({ queryKey: deliveriesKey, queryFn: () => listDeliveries() })
}

export function useCreateDeliveries() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewDelivery) => createDeliveries(input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesKey }),
        // 입고하면 재고·서점 수량이 바뀌어요.
        queryClient.invalidateQueries({ queryKey: booksKey }),
      ]),
  })
}
