import { Link } from 'react-router'
import type { BookSummary } from '../../api/types'
import { num, won } from '../../lib/format'

/** 재고가 이보다 적으면 "재고 적음"을 보여 줘요 */
export const LOW_STOCK = 50

export function BookCard({ book, no }: { book: BookSummary; no: number }) {
  const low = book.printed > 0 && book.stock < LOW_STOCK
  const printing = book.latestPrinting ? `${book.latestPrinting.edition}판 ${book.latestPrinting.printingNo}쇄 · ` : ''

  return (
    <Link to={`/books/${book.bookId}`} className="card card-link">
      <div className="card-meta">
        <span>No. {String(no).padStart(3, '0')}</span>
        <span>
          {printing}
          {won(book.price)}
        </span>
      </div>
      <div className="book-body">
        {book.coverUrl && <img className="book-cover" src={book.coverUrl} alt="" loading="lazy" decoding="async" />}
        <div className="book-main">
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
              {book.shopCount === 0 ? (
                <span className="muted" style={{ fontSize: 13, paddingTop: 2 }}>
                  아직 입고 전
                </span>
              ) : (
                <>
                  {/* 큰 숫자 = 서점에 남은 위탁 부수. 현매로만 보냈으면 숫자 없이 "현매 N부"만 보여요. */}
                  {(book.atShops > 0 || book.cashIn === 0) && <span className="value">{num(book.atShops)}</span>}
                  {book.cashIn > 0 && (
                    <span className="muted" style={{ fontSize: 13, paddingTop: 2 }}>
                      현매 {num(book.cashIn)}부
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
