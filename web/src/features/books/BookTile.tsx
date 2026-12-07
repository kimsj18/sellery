import { Link } from 'react-router'
import type { BookSummary } from '../../api/types'
import { num } from '../../lib/format'
import { LOW_STOCK } from './BookCard'

/** 갤러리 보기의 책 한 칸: 표지 크게 + 제목 + 내 재고 */
export function BookTile({ book }: { book: BookSummary }) {
  const low = book.printed > 0 && book.stock < LOW_STOCK
  return (
    <Link to={`/books/${book.bookId}`} className="card card-link goods-card">
      <div className="goods-photo cover-tall">
        {book.coverUrl ? (
          <img src={book.coverUrl} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="cover-blank book-title">{book.title}</span>
        )}
      </div>
      <div className="goods-info">
        <span className="goods-name book-title">{book.title}</span>
        <span className="num" style={{ fontSize: 13 }}>
          <span className={low ? 'warn-text' : 'muted'}>내 재고 {num(book.stock)}</span>
          {book.atShops > 0 && <span className="muted"> · 서점 {num(book.atShops)}</span>}
        </span>
      </div>
    </Link>
  )
}
