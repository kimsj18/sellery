import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createGoods, deleteGoods, getGoods, listGoods, updateGoods } from '../../api/goods'
import { reorderItems, sortByIds } from '../../api/order'
import type { Goods, GoodsUpdate, NewGoods } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

export function useGoodsList() {
  return useQuery({ queryKey: queryKeys.goods, queryFn: listGoods })
}

export function useGoods(goodsId: number) {
  return useQuery({ queryKey: queryKeys.goodsItem(goodsId), queryFn: () => getGoods(goodsId) })
}

/** 굿즈 순서 저장 */
export function useReorderGoods() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => reorderItems('goods', ids),
    onSuccess: (_, ids) => {
      queryClient.setQueryData<Goods[]>(queryKeys.goods, (old) => sortByIds(old, ids, (g) => g.goodsId))
      return queryClient.invalidateQueries({ queryKey: queryKeys.goods })
    },
  })
}

export function useCreateGoods() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewGoods) => createGoods(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.goods }),
  })
}

export function useUpdateGoods() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: GoodsUpdate) => updateGoods(input),
    onSuccess: (_, input) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.goods }),
        queryClient.invalidateQueries({ queryKey: queryKeys.goodsItem(input.goodsId) }),
        // 입고 목록에 굿즈 이름이 나와요.
        queryClient.invalidateQueries({ queryKey: queryKeys.deliveries }),
        // 정가를 바꾸면 안 끝난 페어의 판매가도 DB가 같이 바꿔요(fair_price_follows_list_price).
        queryClient.invalidateQueries({ queryKey: queryKeys.fairEach }),
      ]),
  })
}

export function useDeleteGoods() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (goodsId: number) => deleteGoods(goodsId),
    // 지운 굿즈 하나(queryKeys.goodsItem)는 새로 불러오지 않아요("찾을 수 없어요"가 잠깐 뜨지 않게).
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.goods }),
  })
}
