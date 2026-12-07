import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { BookDetail, BookInput } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { Field } from '../../components/Field'
import { PageHeader } from '../../components/PageHeader'
import { PhotoPicker } from '../../components/PhotoPicker'
import { numberOrNull, textOrNull } from '../../lib/format'
import { findTrimSizeByName, findTrimSizeBySize, TRIM_SIZES } from '../../lib/trimSizes'
import { useBook, useCreateBook, useDeleteBook, useUpdateBook } from './hooks'

/** 판형 고르기에서 "직접 입력" */
const CUSTOM_TRIM = 'custom'

const empty = {
  title: '',
  author: '',
  price: '',
  isbn: '',
  publishedOn: '',
  quantity: '',
  cost: '',
  printedOn: '',
  /** 판형 이름(A5 등), 직접 입력이면 CUSTOM_TRIM, 안 골랐으면 '' */
  trimPreset: '',
  trimWidth: '',
  trimHeight: '',
  memo: '',
}

type FormState = typeof empty

/** "128×188" 같은 예전 판형 글자에서 가로·세로를 꺼내요. (가로·세로 칸이 생기기 전에 등록한 책) */
function parseTrimText(text: string): [number, number] | null {
  const m = text.match(/(\d{2,4})\s*[×xX*]\s*(\d{2,4})/)
  return m ? [Number(m[1]), Number(m[2])] : null
}

/** 저장된 책 → 입력칸 값 */
function toFormState(book: BookDetail): FormState {
  const p = book.firstPrinting
  let width = p?.trimWidth ?? null
  let height = p?.trimHeight ?? null
  if (width === null && p?.trimSize) {
    const named = findTrimSizeByName(p.trimSize)
    const parsed = named ? ([named.width, named.height] as [number, number]) : parseTrimText(p.trimSize)
    if (parsed) [width, height] = parsed
  }
  const preset = findTrimSizeBySize(width, height)

  return {
    title: book.title,
    author: book.author ?? '',
    price: String(book.price),
    isbn: book.isbn ?? '',
    publishedOn: book.publishedOn ?? '',
    quantity: p ? String(p.quantity) : '',
    cost: p?.cost == null ? '' : String(p.cost),
    printedOn: p?.printedOn ?? '',
    trimPreset: preset ? preset.name : width !== null ? CUSTOM_TRIM : '',
    trimWidth: width === null ? '' : String(width),
    trimHeight: height === null ? '' : String(height),
    memo: book.memo ?? '',
  }
}

/** 책 등록(/books/new)과 고치기(/books/:bookId/edit)를 같이 해요. */
export function BookFormPage() {
  const { bookId } = useParams()
  return bookId === undefined ? <BookForm /> : <BookEditLoader key={bookId} bookId={Number(bookId)} />
}

/** 고칠 책을 불러온 다음 입력칸을 채워서 보여 줘요. */
function BookEditLoader({ bookId }: { bookId: number }) {
  const { data: book, error } = useBook(bookId)
  if (book) return <BookForm book={book} />
  return (
    <div className="page">
      <PageHeader title="책 고치기" back={`/books/${bookId}`} />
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

function BookForm({ book }: { book?: BookDetail }) {
  const navigate = useNavigate()
  const createBook = useCreateBook()
  const updateBook = useUpdateBook()
  const deleteBook = useDeleteBook()
  const [form, setForm] = useState<FormState>(() => (book ? toFormState(book) : empty))
  /** 'keep'이면 표지를 안 건드렸어요. File은 새 사진, null은 뺐어요. */
  const [cover, setCover] = useState<File | null | 'keep'>('keep')
  const [error, setError] = useState<string | null>(null)
  const saving = createBook.isPending || updateBook.isPending

  const set = (key: keyof FormState) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  /** 판형을 고르면 가로·세로를 채워요. "고르지 않음"이면 비우고, "직접 입력"이면 그대로 둬요. */
  function onTrimPresetChange(e: { target: { value: string } }) {
    const value = e.target.value
    const preset = findTrimSizeByName(value)
    setForm((f) => ({
      ...f,
      trimPreset: value,
      trimWidth: preset ? String(preset.width) : value === '' ? '' : f.trimWidth,
      trimHeight: preset ? String(preset.height) : value === '' ? '' : f.trimHeight,
    }))
  }

  /** 가로·세로를 고치면 맞는 판형을 찾아 골라 줘요. 없으면 "직접 입력". */
  const setTrimSide = (key: 'trimWidth' | 'trimHeight') => (e: { target: { value: string } }) =>
    setForm((f) => {
      const next = { ...f, [key]: e.target.value }
      const match = findTrimSizeBySize(numberOrNull(next.trimWidth), numberOrNull(next.trimHeight))
      const blank = next.trimWidth.trim() === '' && next.trimHeight.trim() === ''
      return { ...next, trimPreset: match ? match.name : blank ? '' : CUSTOM_TRIM }
    })

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const price = numberOrNull(form.price)
    const quantity = numberOrNull(form.quantity)
    const cost = numberOrNull(form.cost)
    const isbn = textOrNull(form.isbn.replace(/[-\s]/g, ''))
    const trimWidth = numberOrNull(form.trimWidth)
    const trimHeight = numberOrNull(form.trimHeight)
    const isSide = (v: number | null) => v !== null && Number.isInteger(v) && v > 0 && v < 1000

    if (!form.title.trim()) return setError('책 이름을 적어 주세요.')
    if (price === null || !Number.isInteger(price) || price < 0) return setError('정가는 0 이상의 숫자로 적어 주세요.')
    if (quantity === null || !Number.isInteger(quantity) || quantity <= 0)
      return setError('인쇄 부수는 1 이상의 숫자로 적어 주세요.')
    if (cost !== null && (!Number.isInteger(cost) || cost < 0)) return setError('인쇄 비용은 숫자로 적어 주세요.')
    if (isbn && !/^\d{10}(\d{3})?$/.test(isbn)) return setError('ISBN은 숫자 10자리나 13자리예요.')
    if ((trimWidth === null) !== (trimHeight === null)) return setError('판형 가로와 세로를 둘 다 적어 주세요.')
    if (trimWidth !== null && (!isSide(trimWidth) || !isSide(trimHeight)))
      return setError('판형 크기는 mm 단위 숫자로 적어 주세요.')

    const input: BookInput = {
      title: form.title.trim(),
      author: textOrNull(form.author),
      isbn,
      price,
      publishedOn: textOrNull(form.publishedOn),
      memo: textOrNull(form.memo),
      printing: {
        quantity,
        cost,
        printedOn: textOrNull(form.printedOn),
        // 이름은 크기로 정해요. "직접 입력"으로 골라도 크기가 목록과 같으면 그 이름이 들어가요.
        trimSize: findTrimSizeBySize(trimWidth, trimHeight)?.name ?? null,
        trimWidth,
        trimHeight,
      },
    }

    try {
      if (book) {
        await updateBook.mutateAsync({
          ...input,
          bookId: book.bookId,
          printingId: book.firstPrinting?.printingId ?? null,
          cover,
        })
        // 고친 다음에는 책 보기로 돌아가요.
        return navigate(`/books/${book.bookId}`, { replace: true })
      } else {
        await createBook.mutateAsync({ ...input, cover: cover === 'keep' ? null : cover })
      }
      navigate('/books', { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <div className="page">
      <PageHeader title={book ? '책 고치기' : '책 등록'} back={book ? `/books/${book.bookId}` : '/books'} />

      <form className="form" onSubmit={onSubmit}>
        <section className="card form">
          <h2 className="section-title">책 정보</h2>
          <PhotoPicker
            label="표지 사진"
            help="책 목록에서 표지로 보여요."
            initialUrl={book?.coverUrl ?? null}
            onChange={setCover}
          />
          <Field label="책 이름" required>
            {(id) => <input id={id} className="input" required maxLength={200} value={form.title} onChange={set('title')} />}
          </Field>
          <div className="grid-2">
            <Field label="지은이">
              {(id) => <input id={id} className="input" maxLength={100} value={form.author} onChange={set('author')} />}
            </Field>
            <Field label="정가" required>
              {(id) => (
                <div className="input-suffix">
                  <input id={id} className="input num" inputMode="numeric" required value={form.price} onChange={set('price')} />
                  <span>원</span>
                </div>
              )}
            </Field>
          </div>
          <div className="grid-2">
            <Field label="ISBN" hint="없으면 비워 둬요">
              {(id) => <input id={id} className="input num" inputMode="numeric" value={form.isbn} onChange={set('isbn')} />}
            </Field>
            <Field label="출간일">
              {(id) => <input id={id} className="input" type="date" value={form.publishedOn} onChange={set('publishedOn')} />}
            </Field>
          </div>
        </section>

        <section className="card form">
          <div>
            <h2 className="section-title">첫 인쇄 (1판 1쇄)</h2>
            <p className="muted" style={{ fontSize: 13 }}>
              {book ? '인쇄 부수를 고치면 재고도 다시 계산돼요.' : '인쇄 부수가 처음 재고가 돼요.'}
            </p>
          </div>
          <div className="grid-2">
            <Field label="인쇄 부수" required>
              {(id) => (
                <div className="input-suffix">
                  <input id={id} className="input num" inputMode="numeric" required value={form.quantity} onChange={set('quantity')} />
                  <span>부</span>
                </div>
              )}
            </Field>
            <Field label="인쇄 비용">
              {(id) => (
                <div className="input-suffix">
                  <input id={id} className="input num" inputMode="numeric" value={form.cost} onChange={set('cost')} />
                  <span>원</span>
                </div>
              )}
            </Field>
          </div>
          <div className="grid-2">
            <Field label="인쇄일">
              {(id) => <input id={id} className="input" type="date" value={form.printedOn} onChange={set('printedOn')} />}
            </Field>
            <Field label="판형">
              {(id) => (
                <select id={id} className="input" value={form.trimPreset} onChange={onTrimPresetChange}>
                  <option value="">고르지 않음</option>
                  {TRIM_SIZES.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} ({t.width}×{t.height})
                    </option>
                  ))}
                  <option value={CUSTOM_TRIM}>직접 입력</option>
                </select>
              )}
            </Field>
          </div>
          <div className="grid-2">
            <Field label="가로">
              {(id) => (
                <div className="input-suffix">
                  <input id={id} className="input num" inputMode="numeric" value={form.trimWidth} onChange={setTrimSide('trimWidth')} />
                  <span>mm</span>
                </div>
              )}
            </Field>
            <Field label="세로">
              {(id) => (
                <div className="input-suffix">
                  <input id={id} className="input num" inputMode="numeric" value={form.trimHeight} onChange={setTrimSide('trimHeight')} />
                  <span>mm</span>
                </div>
              )}
            </Field>
          </div>
        </section>

        <Field label="메모">
          {(id) => <textarea id={id} className="input" placeholder="인쇄소, 종이 등" value={form.memo} onChange={set('memo')} />}
        </Field>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
          {saving
            ? cover instanceof File
              ? '사진 올리고 저장하는 중…'
              : '저장하는 중…'
            : book
              ? '고친 내용 저장'
              : '책 등록하기'}
        </button>

        {book && (
          <DeleteButton
            label="이 책 지우기"
            warning="인쇄 기록과 표지 사진도 같이 지워져요. 입고·정산·페어 기록이 있는 책은 지울 수 없어요."
            onDelete={async () => {
              await deleteBook.mutateAsync(book.bookId)
              navigate('/books', { replace: true })
            }}
          />
        )}
      </form>
    </div>
  )
}
