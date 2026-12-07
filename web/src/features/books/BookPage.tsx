import { Link, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { BookDetail, BookSummary } from '../../api/types'
import { MemoText } from '../../components/MemoField'
import { PageHeader } from '../../components/PageHeader'
import { dateDot, num, won } from '../../lib/format'
import { DeliveryList } from '../deliveries/DeliveryList'
import { useDeliveries } from '../deliveries/hooks'
import { useShopStock } from '../shops/hooks'
import { useBook, useBooks } from './hooks'

/**
 * 책 보기 (/books/:bookId): 책 정보, 재고, 서점별 수량, 입고 기록. 고치기는 오른쪽 위 버튼으로.
 * 2026-12-07 사용자: "눌러 들어가면 정보를 보는거지 바로 수정할수있게 뜸", "책별로 구별해서 입고기록 볼수있게"
 */
export function BookPage() {
  const { bookId } = useParams()
  const id = Number(bookId)
  const { data: book, error } = useBook(id)
  const { data: books } = useBooks()
  const summary = books?.find((b) => b.bookId === id)

  if (!book) {
    return (
      <div className="page">
        <PageHeader title="책" back="/books" />
        {error ? (
          <p className="form-error" role="alert">
            {toAppError(error).message}
          </p>
        ) : (
          <p className="muted">불러오는 중…</p>
        )}
      </div>
    )
  }
  return <BookView key={book.bookId} book={book} summary={summary} />
}

function BookView({ book, summary }: { book: BookDetail; summary: BookSummary | undefined }) {
  const { data: stock } = useShopStock({ bookId: book.bookId })
  const { data: deliveries } = useDeliveries({ bookId: book.bookId })
  const shops = (stock ?? []).filter((r) => r.consignIn > 0 || r.cashIn > 0)
  const printing = book.firstPrinting
  const trim =
    printing?.trimWidth && printing.trimHeight
      ? `${printing.trimSize ? `${printing.trimSize} · ` : ''}${printing.trimWidth}×${printing.trimHeight}mm`
      : printing?.trimSize ?? null

  return (
    <div className="page">
      <PageHeader
        title={book.title}
        back="/books"
        action={
          <Link to={`/books/${book.bookId}/edit`} className="btn btn-outline">
            고치기
          </Link>
        }
      />

      <section className="card">
        <div className="card-meta">
          <span>{book.author ?? '지은이 없음'}</span>
          <span>{won(book.price)}</span>
        </div>
        <div className="book-body">
          {book.coverUrl && <img className="book-cover" src={book.coverUrl} alt={`${book.title} 표지`} />}
          <div className="book-main">
            <h2 className="book-title" style={{ fontSize: 20, marginBottom: 10 }}>
              {book.title}
            </h2>
            {summary && (
              <div className="stats">
                <div>
                  <span className="label">발행</span>
                  <span className="value">{num(summary.printed)}</span>
                </div>
                <div>
                  <span className="label">내 재고</span>
                  <span className="value">{num(summary.stock)}</span>
                </div>
                <div>
                  <span className="label">서점에 있음</span>
                  {/* 큰 숫자 = 서점에 남은 위탁 부수. 현매는 작게 따로 (책 카드와 같아요) */}
                  {(summary.atShops > 0 || summary.cashIn === 0) && <span className="value">{num(summary.atShops)}</span>}
                  {summary.cashIn > 0 && (
                    <span className="muted" style={{ fontSize: 13, paddingTop: 2 }}>
                      현매 {num(summary.cashIn)}부
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="card">
        <dl className="info-rows">
          <div>
            <dt>ISBN</dt>
            <dd className="num">{book.isbn ?? <span className="muted">없음</span>}</dd>
          </div>
          <div>
            <dt>출간일</dt>
            <dd className="num">{book.publishedOn ? dateDot(book.publishedOn) : <span className="muted">없음</span>}</dd>
          </div>
          {printing && (
            <>
              <div>
                <dt>1판 1쇄</dt>
                <dd className="num">
                  {num(printing.quantity)}부{printing.printedOn && ` · ${dateDot(printing.printedOn)}`}
                </dd>
              </div>
              {trim && (
                <div>
                  <dt>판형</dt>
                  <dd className="num">{trim}</dd>
                </div>
              )}
              {printing.cost !== null && (
                <div>
                  <dt>인쇄 비용</dt>
                  <dd className="num">{won(printing.cost)}</dd>
                </div>
              )}
            </>
          )}
          <div className="info-block">
            <dt>메모</dt>
            <dd>{book.memo ? <MemoText text={book.memo} /> : <span className="muted">없음</span>}</dd>
          </div>
        </dl>
      </section>

      <section className="form" aria-label="서점별 수량">
        <h2 className="section-title">서점별</h2>
        {shops.length === 0 ? (
          <div className="card empty">
            <p>아직 서점에 보낸 적이 없어요.</p>
          </div>
        ) : (
          <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
            <ul className="plain-list">
              {shops.map((r) => (
                <li key={r.shopId} className="list-row">
                  <Link to={`/shops/${r.shopId}`} className="link-plain" style={{ flex: 1, minWidth: 0, fontWeight: 600 }}>
                    {r.shopName}
                  </Link>
                  <span className="num" style={{ textAlign: 'right', fontSize: 14 }}>
                    {r.consignIn > 0 && <span>위탁 남음 {num(r.remaining)}부</span>}
                    {r.consignIn > 0 && r.cashIn > 0 && <br />}
                    {r.cashIn > 0 && <span className="muted">현매 {num(r.cashIn)}부</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="form" aria-label="입고 기록">
        <h2 className="section-title">입고 기록</h2>
        {deliveries && deliveries.length === 0 && (
          <div className="card empty">
            <p>아직 입고 기록이 없어요.</p>
          </div>
        )}
        {/* 이 책 기록이라 서점 이름을 크게 보여 줘요. */}
        {deliveries && <DeliveryList rows={deliveries} title="shop" sub={null} />}
      </section>
    </div>
  )
}
