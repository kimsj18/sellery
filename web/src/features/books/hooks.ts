import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createBook, deleteBook, getBook, listBooks, updateBook } from '../../api/books'
import { reorderItems, sortByIds } from '../../api/order'
import type { BookSummary, BookUpdate, NewBook } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'

export function useBooks() {
  return useQuery({ queryKey: queryKeys.books, queryFn: listBooks })
}

export function useBook(bookId: number) {
  return useQuery({ queryKey: queryKeys.book(bookId), queryFn: () => getBook(bookId) })
}

export function useCreateBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewBook) => createBook(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.books }),
  })
}

export function useUpdateBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: BookUpdate) => updateBook(input),
    onSuccess: (_, input) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
        queryClient.invalidateQueries({ queryKey: queryKeys.book(input.bookId) }),
        // 입고 목록·서점별 수량에 책 이름이 나와요.
        queryClient.invalidateQueries({ queryKey: queryKeys.deliveries }),
        queryClient.invalidateQueries({ queryKey: queryKeys.shopStock }),
        // 정가를 바꾸면 안 끝난 페어의 판매가도 DB가 같이 바꿔요(fair_price_follows_list_price).
        queryClient.invalidateQueries({ queryKey: queryKeys.fairEach }),
      ]),
  })
}

/** 책 순서 저장. 저장하면 불러 둔 목록도 바로 그 순서로 바꿔요. */
export function useReorderBooks() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => reorderItems('book', ids),
    onSuccess: (_, ids) => {
      queryClient.setQueryData<BookSummary[]>(queryKeys.books, (old) => sortByIds(old, ids, (b) => b.bookId))
      return queryClient.invalidateQueries({ queryKey: queryKeys.books })
    },
  })
}

export function useDeleteBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (bookId: number) => deleteBook(bookId),
    // 지운 책 하나(queryKeys.book)는 새로 불러오지 않아요. 아직 열려 있는 고치기 화면에 "찾을 수 없어요"가 잠깐 뜨지 않게요.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.books }),
  })
}
