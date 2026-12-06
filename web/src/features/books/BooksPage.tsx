import { Link } from 'react-router'
import { toAppError } from '../../api/errors'
import { ItemTabs } from '../../app/SectionTabs'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { num } from '../../lib/format'
import { BookCard } from './BookCard'
import { useBooks } from './hooks'

export function BooksPage() {
  const { data: books, isPending, error, refetch } = useBooks()

  const total = (books ?? []).reduce(
    (acc, b) => ({ printed: acc.printed + b.printed, stock: acc.stock + b.stock, atShops: acc.atShops + b.atShops }),
    { printed: 0, stock: 0, atShops: 0 },
  )

  return (
    <div className="page">
      <PageHeader
        title="내 책"
        action={
          <Link to="/books/new" className="btn btn-primary">
            <Icon name="plus" size={18} strokeWidth={2} />책 등록
          </Link>
        }
      />
      <ItemTabs />

      {isPending && <p className="muted">불러오는 중…</p>}

      {error && (
        <div className="form-error" role="alert">
          {toAppError(error).message}{' '}
          <button type="button" className="btn btn-ghost" onClick={() => refetch()}>
            다시 불러오기
          </button>
        </div>
      )}

      {books && books.length === 0 && (
        <div className="card empty">
          <p>아직 등록한 책이 없어요.</p>
          <Link to="/books/new" className="btn btn-primary">
            첫 책 등록하기
          </Link>
        </div>
      )}

      {books && books.length > 0 && (
        <>
          <section className="card stats" aria-label="전체 합계" style={{ padding: '10px 14px' }}>
            <div>
              <span className="label">발행</span>
              <span className="value" style={{ fontSize: 18 }}>
                {num(total.printed)}
              </span>
            </div>
            <div>
              <span className="label">내 재고</span>
              <span className="value" style={{ fontSize: 18 }}>
                {num(total.stock)}
              </span>
            </div>
            <div>
              <span className="label">서점에 있음</span>
              <span className="value" style={{ fontSize: 18 }}>
                {num(total.atShops)}
              </span>
            </div>
          </section>

          {books.map((book, i) => (
            <BookCard key={book.bookId} book={book} no={books.length - i} />
          ))}
        </>
      )}
    </div>
  )
}
