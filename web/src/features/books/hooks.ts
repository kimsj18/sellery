import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createBook, listBooks } from '../../api/books'
import type { NewBook } from '../../api/types'

export const booksKey = ['books'] as const

export function useBooks() {
  return useQuery({ queryKey: booksKey, queryFn: listBooks })
}

export function useCreateBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewBook) => createBook(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: booksKey }),
  })
}
