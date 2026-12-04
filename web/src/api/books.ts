import { supabase } from './client'
import { check } from './errors'
import type { BookSummary, NewBook } from './types'

/**
 * 내 책 목록. 최근에 등록한 책이 위에 와요.
 * - v_book_stock: 내 책만 나와요(발행, 재고 계산)
 * - v_shop_stock: 서점에 남은 위탁 부수
 */
export async function listBooks(): Promise<BookSummary[]> {
  const stockRows = check(
    await supabase.from('v_book_stock').select('book_id, title, printed, stock').order('book_id', { ascending: false }),
  )
  const ids = stockRows.flatMap((r) => (r.book_id === null ? [] : [r.book_id]))
  if (ids.length === 0) return []

  const [bookRows, shopRows] = await Promise.all([
    supabase.from('books').select('book_id, author, price, printings(edition, printing_no)').in('book_id', ids).then(check),
    supabase.from('v_shop_stock').select('shop_id, book_id, remaining').in('book_id', ids).then(check),
  ])

  const bookById = new Map(bookRows.map((b) => [b.book_id, b]))

  return stockRows.flatMap((s) => {
    if (s.book_id === null) return []
    const book = bookById.get(s.book_id)
    const latest = (book?.printings ?? []).reduce<{ edition: number; printing_no: number } | null>(
      (best, p) =>
        !best || p.edition > best.edition || (p.edition === best.edition && p.printing_no > best.printing_no) ? p : best,
      null,
    )
    const shops = shopRows.filter((r) => r.book_id === s.book_id && Number(r.remaining) > 0)

    return [
      {
        bookId: s.book_id,
        title: s.title ?? '',
        author: book?.author ?? null,
        price: book?.price ?? 0,
        latestPrinting: latest ? { edition: latest.edition, printingNo: latest.printing_no } : null,
        printed: Number(s.printed ?? 0),
        stock: Number(s.stock ?? 0),
        atShops: shops.reduce((sum, r) => sum + Number(r.remaining), 0),
        shopCount: shops.length,
      },
    ]
  })
}

/** 책과 첫 인쇄(1판 1쇄)를 같이 등록해요. 인쇄 저장이 실패하면 책도 지워요. */
export async function createBook(input: NewBook): Promise<number> {
  const book = check(
    await supabase
      .from('books')
      .insert({
        title: input.title,
        author: input.author,
        isbn: input.isbn,
        price: input.price,
        published_on: input.publishedOn,
        memo: input.memo,
      })
      .select('book_id')
      .single(),
  )

  const { error } = await supabase.from('printings').insert({
    book_id: book.book_id,
    edition: 1,
    printing_no: 1,
    quantity: input.printing.quantity,
    cost: input.printing.cost,
    printed_on: input.printing.printedOn,
    trim_size: input.printing.trimSize,
  })
  if (error) {
    await supabase.from('books').delete().eq('book_id', book.book_id)
    check({ data: null, error })
  }

  return book.book_id
}
