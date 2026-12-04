import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createShop, listShops } from '../../api/shops'
import type { NewShop } from '../../api/types'

export const shopsKey = ['shops'] as const

export function useShops() {
  return useQuery({ queryKey: shopsKey, queryFn: listShops })
}

export function useCreateShop() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewShop) => createShop(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shopsKey }),
  })
}
