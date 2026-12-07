import { supabase } from './client'
import { photoUrl, removePhoto, uploadPhoto } from './photos'
import { AppError, check, toAppError } from './errors'
import { compareListOrder } from './order'
import type { BookDetail, BookSummary, BookUpdate, NewBook, PrintingInput } from './types'

/**
 * 내 책 목록. 내가 정한 순서대로(새로 등록한 책은 맨 위).
 * - v_book_stock: 내 책만 나와요(발행, 재고 계산)
 * - v_shop_stock: 서점 × 책별 위탁·현매 수량
 */
export async function listBooks(): Promise<BookSummary[]> {
  const stockRows = check(
    await supabase.from('v_book_stock').select('book_id, title, printed, stock'),
  )
  const ids = stockRows.flatMap((r) => (r.book_id === null ? [] : [r.book_id]))
  if (ids.length === 0) return []

  const [bookRows, shopRows] = await Promise.all([
    supabase
      .from('books')
      .select('book_id, author, price, cover_path, sort_order, printings(edition, printing_no)')
      .in('book_id', ids)
      .then(check),
    supabase.from('v_shop_stock').select('shop_id, book_id, consign_in, cash_in, remaining').in('book_id', ids).then(check),
  ])

  const bookById = new Map(bookRows.map((b) => [b.book_id, b]))
  const orderOf = (bookId: number | null) => ({ order: bookById.get(bookId ?? -1)?.sort_order ?? null, id: bookId ?? 0 })
  stockRows.sort((a, b) => compareListOrder(orderOf(a.book_id), orderOf(b.book_id)))

  return stockRows.flatMap((s) => {
    if (s.book_id === null) return []
    const book = bookById.get(s.book_id)
    const latest = (book?.printings ?? []).reduce<{ edition: number; printing_no: number } | null>(
      (best, p) =>
        !best || p.edition > best.edition || (p.edition === best.edition && p.printing_no > best.printing_no) ? p : best,
      null,
    )
    const shops = shopRows.filter((r) => r.book_id === s.book_id)

    return [
      {
        bookId: s.book_id,
        title: s.title ?? '',
        author: book?.author ?? null,
        price: book?.price ?? 0,
        coverUrl: book?.cover_path ? photoUrl(book.cover_path) : null,
        latestPrinting: latest ? { edition: latest.edition, printingNo: latest.printing_no } : null,
        printed: Number(s.printed ?? 0),
        stock: Number(s.stock ?? 0),
        atShops: shops.reduce((sum, r) => sum + Math.max(0, Number(r.remaining ?? 0)), 0),
        cashIn: shops.reduce((sum, r) => sum + Number(r.cash_in ?? 0), 0),
        shopCount: shops.filter((r) => Number(r.consign_in ?? 0) + Number(r.cash_in ?? 0) > 0).length,
      },
    ]
  })
}

/** 책 하나와 첫 인쇄(1판 1쇄). 고치기 화면에서 써요. */
export async function getBook(bookId: number): Promise<BookDetail> {
  if (!Number.isInteger(bookId)) throw new AppError('책을 찾을 수 없어요.')

  const { data: row, error } = await supabase
    .from('books')
    .select(
      'book_id, title, author, isbn, price, published_on, memo, cover_path, printings(printing_id, edition, printing_no, quantity, cost, printed_on, trim_size, trim_width, trim_height)',
    )
    .eq('book_id', bookId)
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!row) throw new AppError('책을 찾을 수 없어요. 지워졌을 수 있어요.')

  // 1판 1쇄가 없으면 가장 앞선 인쇄를 써요.
  const first = [...row.printings].sort((a, b) => a.edition - b.edition || a.printing_no - b.printing_no)[0]

  return {
    bookId: row.book_id,
    title: row.title,
    author: row.author,
    isbn: row.isbn,
    price: row.price,
    publishedOn: row.published_on,
    memo: row.memo,
    coverUrl: row.cover_path ? photoUrl(row.cover_path) : null,
    firstPrinting: first
      ? {
          printingId: first.printing_id,
          quantity: first.quantity,
          cost: first.cost,
          printedOn: first.printed_on,
          trimSize: first.trim_size,
          trimWidth: first.trim_width,
          trimHeight: first.trim_height,
        }
      : null,
  }
}

function printingColumns(p: PrintingInput) {
  return {
    quantity: p.quantity,
    cost: p.cost,
    printed_on: p.printedOn,
    trim_size: p.trimSize,
    trim_width: p.trimWidth,
    trim_height: p.trimHeight,
  }
}

/**
 * 책과 첫 인쇄(1판 1쇄)를 같이 등록해요.
 * 표지 사진이 있으면 먼저 올려요. 책이나 인쇄 저장이 실패하면 올린 사진과 책을 지워요.
 */
export async function createBook(input: NewBook): Promise<number> {
  const coverPath = input.cover ? await uploadPhoto(input.cover) : null

  try {
    const book = check(
      await supabase
        .from('books')
        .insert({
          title: input.title,
          author: input.author,
          isbn: input.isbn,
          price: input.price,
          published_on: input.publishedOn,
          cover_path: coverPath,
          memo: input.memo,
        })
        .select('book_id')
        .single(),
    )

    const { error } = await supabase
      .from('printings')
      .insert({ book_id: book.book_id, edition: 1, printing_no: 1, ...printingColumns(input.printing) })
    if (error) {
      await supabase.from('books').delete().eq('book_id', book.book_id)
      check({ data: null, error })
    }

    return book.book_id
  } catch (err) {
    if (coverPath) await removePhoto(coverPath)
    throw err
  }
}

/**
 * 책과 첫 인쇄를 고쳐요.
 * 순서: 새 표지 올리기 → 인쇄 고치기 → 책 고치기 → 옛 표지 지우기.
 * 중간에 실패하면 새로 올린 표지를 지워서, 책이 없는 사진을 가리키지 않게 해요.
 */
export async function updateBook(input: BookUpdate): Promise<void> {
  const changingCover = input.cover !== 'keep'
  const oldPath = changingCover
    ? check(await supabase.from('books').select('cover_path').eq('book_id', input.bookId).single()).cover_path
    : null
  const newPath = input.cover instanceof File ? await uploadPhoto(input.cover) : null

  try {
    if (input.printingId === null) {
      check(
        await supabase
          .from('printings')
          .insert({ book_id: input.bookId, edition: 1, printing_no: 1, ...printingColumns(input.printing) }),
      )
    } else {
      check(await supabase.from('printings').update(printingColumns(input.printing)).eq('printing_id', input.printingId))
    }

    const updated = check(
      await supabase
        .from('books')
        .update({
          title: input.title,
          author: input.author,
          isbn: input.isbn,
          price: input.price,
          published_on: input.publishedOn,
          memo: input.memo,
          ...(changingCover ? { cover_path: newPath } : {}),
        })
        .eq('book_id', input.bookId)
        .select('book_id'),
    )
    if (updated.length === 0) throw new AppError('이 책을 수정할 권한이 없어요.')
  } catch (err) {
    if (newPath) await removePhoto(newPath)
    throw err
  }

  if (oldPath) await removePhoto(oldPath)
}

/** 책을 지워요. 인쇄 기록은 DB가 같이 지우고, 표지 사진은 여기서 지워요. */
export async function deleteBook(bookId: number): Promise<void> {
  const { cover_path: coverPath } = check(
    await supabase.from('books').select('cover_path').eq('book_id', bookId).single(),
  )

  const { data, error } = await supabase.from('books').delete().eq('book_id', bookId).select('book_id')
  // 입고·정산·페어·내보내기 기록이 이 책을 가리키고 있으면 DB가 막아요.
  if (error?.code === '23503') throw new AppError('입고·정산·페어 기록이 있는 책은 지울 수 없어요.')
  if (error) throw toAppError(error)
  if (!data?.length) throw new AppError('이 책을 지울 권한이 없어요.')

  if (coverPath) await removePhoto(coverPath)
}
