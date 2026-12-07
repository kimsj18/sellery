import { useState } from 'react'
import { Link } from 'react-router'
import { toAppError } from '../../api/errors'
import { ItemTabs } from '../../app/SectionTabs'
import { Icon } from '../../components/Icon'
import { ListTools } from '../../components/ListTools'
import { PageHeader } from '../../components/PageHeader'
import { ReorderList } from '../../components/ReorderList'
import { num } from '../../lib/format'
import { useViewMode } from '../../lib/useViewMode'
import { ItemThumb } from '../fairs/ItemThumb'
import { BookCard } from './BookCard'
import { BookTile } from './BookTile'
import { useBooks, useReorderBooks } from './hooks'

/** 내 책 (/books): 합계 + 책 목록(리스트 또는 갤러리). 순서는 [순서 바꾸기]로. */
export function BooksPage() {
  const { data: books, isPending, error, refetch } = useBooks()
  const [view, setView] = useViewMode('books', 'list')
  const [reordering, setReordering] = useState(false)
  const reorder = useReorderBooks()
  // No.는 등록한 차례라 순서를 바꿔도 그대로예요.
  const noById = new Map([...(books ?? [])].sort((a, b) => a.bookId - b.bookId).map((b, i) => [b.bookId, i + 1]))

  function closeReorder() {
    reorder.reset()
    setReordering(false)
  }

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

      {books && books.length > 0 && reordering && (
        <ReorderList
          items={books.map((b) => ({
            id: b.bookId,
            title: b.title,
            sub: b.author ?? undefined,
            thumb: <ItemThumb kind="book" url={b.coverUrl} />,
          }))}
          saving={reorder.isPending}
          error={reorder.error ? toAppError(reorder.error).message : null}
          onSave={(ids) => reorder.mutate(ids, { onSuccess: closeReorder })}
          onCancel={closeReorder}
        />
      )}

      {books && books.length > 0 && !reordering && (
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

          <ListTools onReorder={books.length > 1 ? () => setReordering(true) : undefined} view={view} onView={setView} />

          {view === 'gallery' ? (
            <div className="goods-grid">
              {books.map((book) => (
                <BookTile key={book.bookId} book={book} />
              ))}
            </div>
          ) : (
            books.map((book) => <BookCard key={book.bookId} book={book} no={noById.get(book.bookId) ?? 0} />)
          )}
        </>
      )}
    </div>
  )
}
