import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createShop, deleteShop, listShopStock, listShops, updateShop } from '../../api/shops'
import { reorderItems, sortByIds } from '../../api/order'
import type { NewShop, Shop } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

export function useShops() {
  return useQuery({ queryKey: queryKeys.shops, queryFn: listShops })
}

/** 서점 순서 저장. 입고하기의 서점 고르기도 이 순서를 따라요. */
export function useReorderShops() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => reorderItems('shop', ids),
    onSuccess: (_, ids) => {
      queryClient.setQueryData<Shop[]>(queryKeys.shops, (old) => sortByIds(old, ids, (s) => s.shopId))
      return queryClient.invalidateQueries({ queryKey: queryKeys.shops })
    },
  })
}

/** 서점 × 품목 수량. 서점 화면은 shopId, 책 화면은 bookId로 좁혀요. */
export function useShopStock(filter: { shopId?: number; bookId?: number }) {
  return useQuery({ queryKey: queryKeys.shopStockOf(filter), queryFn: () => listShopStock(filter) })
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
        // 입고 목록·서점별 수량에 서점 이름이 나와요.
        queryClient.invalidateQueries({ queryKey: queryKeys.deliveries }),
        queryClient.invalidateQueries({ queryKey: queryKeys.shopStock }),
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
