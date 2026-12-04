import type { BookSummary } from '../../api/types'
import { num, won } from '../../lib/format'

/** 재고가 이보다 적으면 "재고 적음"을 보여 줘요 */
const LOW_STOCK = 50

export function BookCard({ book, no }: { book: BookSummary; no: number }) {
  const low = book.printed > 0 && book.stock < LOW_STOCK
  const printing = book.latestPrinting ? `${book.latestPrinting.edition}판 ${book.latestPrinting.printingNo}쇄 · ` : ''

  return (
    <article className="card">
      <div className="card-meta">
        <span>No. {String(no).padStart(3, '0')}</span>
        <span>
          {printing}
          {won(book.price)}
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <h2 className="book-title" style={{ fontSize: 20 }}>
          {book.title}
        </h2>
        {low && <span className="badge badge-warn">재고 적음</span>}
      </div>
      <div className="stats">
        <div>
          <span className="label">발행</span>
          <span className="value">{num(book.printed)}</span>
        </div>
        <div>
          <span className="label">내 재고</span>
          <span className={`value${low ? ' warn-text' : ''}`}>{num(book.stock)}</span>
        </div>
        <div>
          <span className="label">{book.shopCount > 0 ? `서점 ${book.shopCount}곳` : '서점'}</span>
          {book.shopCount > 0 ? (
            <span className="value">{num(book.atShops)}</span>
          ) : (
            <span className="muted" style={{ fontSize: 13, paddingTop: 2 }}>
              아직 입고 전
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
