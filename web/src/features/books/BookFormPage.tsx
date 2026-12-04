import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toAppError } from '../../api/errors'
import { Field } from '../../components/Field'
import { PageHeader } from '../../components/PageHeader'
import { numberOrNull, textOrNull } from '../../lib/format'
import { useCreateBook } from './hooks'

const empty = {
  title: '',
  author: '',
  price: '',
  isbn: '',
  publishedOn: '',
  quantity: '',
  cost: '',
  printedOn: '',
  trimSize: '',
  memo: '',
}

export function BookFormPage() {
  const navigate = useNavigate()
  const createBook = useCreateBook()
  const [form, setForm] = useState(empty)
  const [error, setError] = useState<string | null>(null)

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const price = numberOrNull(form.price)
    const quantity = numberOrNull(form.quantity)
    const cost = numberOrNull(form.cost)
    const isbn = textOrNull(form.isbn.replace(/[-\s]/g, ''))

    if (!form.title.trim()) return setError('책 이름을 적어 주세요.')
    if (price === null || !Number.isInteger(price) || price < 0) return setError('정가는 0 이상의 숫자로 적어 주세요.')
    if (quantity === null || !Number.isInteger(quantity) || quantity <= 0)
      return setError('인쇄 부수는 1 이상의 숫자로 적어 주세요.')
    if (cost !== null && (!Number.isInteger(cost) || cost < 0)) return setError('인쇄 비용은 숫자로 적어 주세요.')
    if (isbn && !/^\d{10}(\d{3})?$/.test(isbn)) return setError('ISBN은 숫자 10자리나 13자리예요.')

    try {
      await createBook.mutateAsync({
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
          trimSize: textOrNull(form.trimSize),
        },
      })
      navigate('/books', { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <div className="page">
      <PageHeader title="책 등록" back="/books" />

      <form className="form" onSubmit={onSubmit}>
        <section className="card form">
          <h2 className="section-title">책 정보</h2>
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
            <Field label="처음 펴낸 날">
              {(id) => <input id={id} className="input" type="date" value={form.publishedOn} onChange={set('publishedOn')} />}
            </Field>
          </div>
        </section>

        <section className="card form">
          <div>
            <h2 className="section-title">첫 인쇄 (1판 1쇄)</h2>
            <p className="muted" style={{ fontSize: 13 }}>
              인쇄 부수가 처음 재고가 돼요.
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
                <input id={id} className="input" placeholder="A5, 128×188" maxLength={30} value={form.trimSize} onChange={set('trimSize')} />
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
        <button type="submit" className="btn btn-primary btn-block" disabled={createBook.isPending}>
          {createBook.isPending ? '저장하는 중…' : '책 등록하기'}
        </button>
      </form>
    </div>
  )
}
