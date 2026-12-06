import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createShop, deleteShop, listShops, updateShop } from '../../api/shops'
import type { NewShop } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

export function useShops() {
  return useQuery({ queryKey: queryKeys.shops, queryFn: listShops })
}

export function useCreateShop() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewShop) => createShop(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.shops }),
  })
}

export function useUpdateShop() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ shopId, input }: { shopId: number; input: NewShop }) => updateShop(shopId, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.shops }),
        // 입고 목록에 서점 이름이 나와요.
        queryClient.invalidateQueries({ queryKey: queryKeys.deliveries }),
      ]),
  })
}

export function useDeleteShop() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (shopId: number) => deleteShop(shopId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.shops }),
  })
}
