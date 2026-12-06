import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { BookSummary, FairDetail, FairItem, FairItemKind, Goods, MyFairItemsSave } from '../../api/types'
import { PageHeader } from '../../components/PageHeader'
import { Stepper } from '../../components/Stepper'
import { num, numberOrNull } from '../../lib/format'
import { useBooks } from '../books/hooks'
import { useGoodsList } from '../goods/hooks'
import { useFair, useSaveMyFairItems } from './hooks'
import { ItemThumb } from './ItemThumb'

/** 내 책·굿즈 고르기(/fairs/:fairId/bring): 체크하고 가져갈 수량·판매가를 적어요. */
export function BringPage() {
  const { fairId } = useParams()
  return <BringLoader key={fairId} fairId={Number(fairId)} />
}

/** 페어, 내 책, 내 굿즈를 다 불러온 다음 고르기 화면을 보여 줘요. */
function BringLoader({ fairId }: { fairId: number }) {
  const fair = useFair(fairId)
  const books = useBooks()
  const goods = useGoodsList()
  const error = fair.error ?? books.error ?? goods.error

  if (fair.data && books.data && goods.data) return <BringForm fair={fair.data} books={books.data} goods={goods.data} />
  return (
    <div className="page">
      <PageHeader title="내 책·굿즈 가져오기" back={`/fairs/${fairId}`} />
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

/** 고르기 화면의 한 줄 */
interface PickRow {
  key: string
  kind: FairItemKind
  refId: number
  name: string
  photoUrl: string | null
  /** 책은 내 재고, 굿즈는 null(수량을 안 세요) */
  stock: number | null
  /** 이 페어에 이미 넣은 줄 */
  existing: FairItem | null
  checked: boolean
  brought: number
  price: string
}

function toRows(fair: FairDetail, books: BookSummary[], goods: Goods[]): PickRow[] {
  const find = (kind: FairItemKind, refId: number) => fair.items.find((i) => i.kind === kind && i.refId === refId) ?? null
  const row = (kind: FairItemKind, refId: number, name: string, photoUrl: string | null, price: number, stock: number | null) => {
    const existing = find(kind, refId)
    return {
      key: `${kind}-${refId}`,
      kind,
      refId,
      name,
      photoUrl,
      stock,
      existing,
      checked: existing !== null,
      brought: existing?.brought ?? 1,
      price: String(existing?.unitPrice ?? price),
    }
  }
  return [
    ...books.map((b) => row('book', b.bookId, b.title, b.coverUrl, b.price, b.stock)),
    ...goods.map((g) => row('goods', g.goodsId, g.name, g.photoUrl, g.price, null)),
  ]
}

function BringForm({ fair, books, goods }: { fair: FairDetail; books: BookSummary[]; goods: Goods[] }) {
  const navigate = useNavigate()
  const save = useSaveMyFairItems()
  const [rows, setRows] = useState(() => toRows(fair, books, goods))
  const [error, setError] = useState<string | null>(null)
  const back = `/fairs/${fair.fairId}`

  const chosen = rows.filter((r) => r.checked)
  const totalBrought = chosen.reduce((sum, r) => sum + r.brought, 0)

  const update = (key: string, patch: Partial<PickRow>) =>
    setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const input: MyFairItemsSave = { fairId: fair.fairId, upsert: [], remove: [] }
    for (const r of rows) {
      if (!r.checked) {
        if (r.existing) input.remove.push({ kind: r.kind, itemId: r.existing.itemId })
        continue
      }
      const unitPrice = numberOrNull(r.price)
      if (unitPrice === null || !Number.isInteger(unitPrice) || unitPrice < 0)
        return setError(`${r.name}: 판매가는 0 이상의 숫자로 적어 주세요.`)
      if (r.brought < 1) return setError(`${r.name}: 가져갈 수량은 1개 이상이에요.`)
      const changed = !r.existing || r.existing.brought !== r.brought || r.existing.unitPrice !== unitPrice
      if (changed) input.upsert.push({ kind: r.kind, refId: r.refId, brought: r.brought, unitPrice })
    }

    try {
      if (input.upsert.length || input.remove.length) await save.mutateAsync(input)
      navigate(back, { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  const bookRows = rows.filter((r) => r.kind === 'book')
  const goodsRows = rows.filter((r) => r.kind === 'goods')

  return (
    <div className="page">
      <PageHeader title="내 책·굿즈 가져오기" back={back} />
      <p className="muted" style={{ fontSize: 14 }}>
        {fair.name}에 가져갈 것을 체크하고 수량과 판매가를 적어요. 판매가는 정가로 채워 뒀어요.
      </p>

      <form className="form" onSubmit={onSubmit}>
        <section className="card form" style={{ gap: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 4 }}>
            내 책
          </h2>
          {bookRows.length === 0 ? (
            <p className="muted" style={{ fontSize: 14 }}>
              등록한 책이 없어요. <Link to="/books/new">책 등록하기</Link>
            </p>
          ) : (
            bookRows.map((r) => <PickRowView key={r.key} row={r} onChange={(patch) => update(r.key, patch)} />)
          )}
        </section>

        <section className="card form" style={{ gap: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 4 }}>
            내 굿즈
          </h2>
          {goodsRows.length === 0 ? (
            <p className="muted" style={{ fontSize: 14 }}>
              등록한 굿즈가 없어요. <Link to="/goods/new">굿즈 등록하기</Link>
            </p>
          ) : (
            goodsRows.map((r) => <PickRowView key={r.key} row={r} onChange={(patch) => update(r.key, patch)} />)
          )}
        </section>

        <div className="sticky-footer">
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="summary">
            <span>
              {chosen.length}가지 · <strong>{num(totalBrought)}</strong>개
            </span>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={save.isPending}>
            {save.isPending ? '저장하는 중…' : '저장'}
          </button>
        </div>
      </form>
    </div>
  )
}

function PickRowView({ row, onChange }: { row: PickRow; onChange: (patch: Partial<PickRow>) => void }) {
  const sold = row.existing?.sold ?? 0
  const locked = sold > 0 // 팔린 기록이 있으면 뺄 수 없어요
  const over = row.stock !== null && row.brought > row.stock
  const checkId = `pick-${row.key}`
  const priceId = `price-${row.key}`

  return (
    <div className="pick-row">
      <label htmlFor={checkId} className="pick-head">
        <input
          id={checkId}
          type="checkbox"
          checked={row.checked}
          disabled={locked}
          onChange={(e) => onChange({ checked: e.target.checked })}
        />
        <ItemThumb kind={row.kind} url={row.photoUrl} />
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className={row.kind === 'book' ? 'book-title' : undefined} style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
            {row.name}
          </span>
          {row.stock !== null && (
            <span className={over && row.checked ? 'warn-text' : 'muted'} style={{ fontSize: 13 }}>
              {over && row.checked ? `내 재고(${num(row.stock)}부)보다 많아요` : `내 재고 ${num(row.stock)}부`}
            </span>
          )}
          {locked && (
            <span className="muted" style={{ fontSize: 13 }}>
              {num(sold)}개 팔려서 뺄 수 없어요
            </span>
          )}
        </span>
      </label>

      {row.checked && (
        <div className="pick-body">
          <div className="pick-field" style={{ flex: 1, minWidth: 120, maxWidth: 180 }}>
            <label htmlFor={priceId} className="pick-label">
              판매가
            </label>
            <div className="input-suffix">
              <input
                id={priceId}
                aria-label={`${row.name} 판매가`}
                className="input num"
                inputMode="numeric"
                value={row.price}
                onChange={(e) => onChange({ price: e.target.value })}
              />
              <span>원</span>
            </div>
          </div>
          <div className="pick-field" style={{ alignItems: 'flex-end' }}>
            <span className="pick-label">가져갈 수량</span>
            <Stepper label={row.name} min={Math.max(1, sold)} value={row.brought} onChange={(brought) => onChange({ brought })} />
          </div>
        </div>
      )}
    </div>
  )
}
