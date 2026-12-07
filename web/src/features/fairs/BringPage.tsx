import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { BookSummary, FairDetail, FairItem, FairItemKind, Goods, MyFairItemsSave } from '../../api/types'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { Stepper } from '../../components/Stepper'
import { num, numberOrNull } from '../../lib/format'
import { useBooks } from '../books/hooks'
import { useGoodsList } from '../goods/hooks'
import { useFair, useSaveMyFairItems } from './hooks'
import { ItemThumb } from './ItemThumb'

/**
 * 내 책·굿즈 고르기(/fairs/:fairId/bring): 체크하고 가져갈 수량·판매가를 적어요.
 * "샘플북도 가져감"을 켜면 책마다 샘플북 권수도 적어요. 샘플북은 팔지 않고 내 재고에서 빠져요.
 * 2026-12-07 사용자: "페어에서도 샘플북 체크할수 있게", "샘플북 재고에서 빼야지"
 * 책·굿즈마다 "사면 증정"을 붙일 수 있어요: 1개 팔릴 때마다 같이 나가는 책·굿즈와 개수. 여러 개 붙여도 돼요.
 * 2026-12-08 사용자: "이거를 사면 굿즈증정이 있단말이야", "여러개일수도 있으니까 열어놔", "책/굿즈 둘다"
 */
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
  /** 샘플북 권수 (책만). "샘플북도 가져감"을 켰을 때만 저장해요 */
  sample: number
  price: string
  /** 사면 증정: 같이 주는 줄(다른 줄의 key)과 1개당 개수 */
  gifts: GiftPick[]
}

interface GiftPick {
  target: string
  quantity: number
}

const rowKey = (kind: FairItemKind, refId: number) => `${kind}-${refId}`

function toRows(fair: FairDetail, books: BookSummary[], goods: Goods[]): PickRow[] {
  // 저장해 둔 사면 증정을 줄 key로 바꿔요 (내 것끼리만 있어요)
  const keyOf = (kind: FairItemKind, itemId: number) => {
    const item = fair.items.find((i) => i.kind === kind && i.itemId === itemId)
    return item ? rowKey(kind, item.refId) : null
  }
  const giftsOf = (key: string): GiftPick[] =>
    fair.giftRules.flatMap((r) => {
      const target = keyOf(r.giftKind, r.giftItemId)
      return keyOf(r.kind, r.itemId) === key && target ? [{ target, quantity: r.quantity }] : []
    })
  const find = (kind: FairItemKind, refId: number) => fair.items.find((i) => i.kind === kind && i.refId === refId) ?? null
  const row = (kind: FairItemKind, refId: number, name: string, photoUrl: string | null, price: number, stock: number | null) => {
    const existing = find(kind, refId)
    const key = rowKey(kind, refId)
    return {
      key,
      kind,
      refId,
      name,
      photoUrl,
      stock,
      existing,
      checked: existing !== null,
      brought: existing?.brought ?? 1,
      sample: existing?.sample || 1,
      price: String(existing?.unitPrice ?? price),
      gifts: giftsOf(key),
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
  // 처음 사면 증정 (바뀌었을 때만 저장해요)
  const [initialGifts] = useState(() => JSON.stringify(giftList(rows)))
  const [withSample, setWithSample] = useState(() => fair.items.some((i) => i.sample > 0))
  const [error, setError] = useState<string | null>(null)
  const back = `/fairs/${fair.fairId}`

  const chosen = rows.filter((r) => r.checked)
  const totalBrought = chosen.reduce((sum, r) => sum + r.brought, 0)
  const sampleOf = (r: PickRow) => (withSample && r.kind === 'book' ? r.sample : 0)
  const totalSample = chosen.reduce((sum, r) => sum + sampleOf(r), 0)

  const update = (key: string, patch: Partial<PickRow>) =>
    setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const input: MyFairItemsSave = { fairId: fair.fairId, upsert: [], remove: [], gifts: null }
    for (const r of rows) {
      if (!r.checked) {
        if (r.existing) input.remove.push({ kind: r.kind, itemId: r.existing.itemId })
        continue
      }
      const unitPrice = numberOrNull(r.price)
      if (unitPrice === null || !Number.isInteger(unitPrice) || unitPrice < 0)
        return setError(`${r.name}: 판매가는 0 이상의 숫자로 적어 주세요.`)
      if (r.brought < 1) return setError(`${r.name}: 가져갈 수량은 1개 이상이에요.`)
      const sample = sampleOf(r)
      if (!Number.isInteger(sample) || sample < 0) return setError(`${r.name}: 샘플북은 0권 이상이에요.`)
      const changed =
        !r.existing || r.existing.brought !== r.brought || r.existing.sample !== sample || r.existing.unitPrice !== unitPrice
      if (changed) input.upsert.push({ kind: r.kind, refId: r.refId, brought: r.brought, sample, unitPrice })
    }
    const gifts = giftList(rows)
    if (JSON.stringify(gifts) !== initialGifts) input.gifts = gifts

    try {
      if (input.upsert.length || input.remove.length || input.gifts) await save.mutateAsync(input)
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
          <div className="section-head" style={{ marginBottom: 4 }}>
            <h2 className="section-title">내 책</h2>
            {bookRows.length > 0 && (
              <label className="check-pill">
                <input type="checkbox" checked={withSample} onChange={(e) => setWithSample(e.target.checked)} />
                샘플북도 가져감
              </label>
            )}
          </div>
          {bookRows.length === 0 ? (
            <p className="muted" style={{ fontSize: 14 }}>
              등록한 책이 없어요. <Link to="/books/new">책 등록하기</Link>
            </p>
          ) : (
            bookRows.map((r) => (
              <PickRowView
                key={r.key}
                row={r}
                withSample={withSample}
                targets={chosen}
                onChange={(patch) => update(r.key, patch)}
              />
            ))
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
            goodsRows.map((r) => (
              <PickRowView
                key={r.key}
                row={r}
                withSample={false}
                targets={chosen}
                onChange={(patch) => update(r.key, patch)}
              />
            ))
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
              {totalSample > 0 && (
                <>
                  {' '}
                  · 샘플북 <strong>{num(totalSample)}</strong>권
                </>
              )}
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

/** 저장할 사면 증정 목록: 체크한 줄끼리만 */
function giftList(rows: PickRow[]): NonNullable<MyFairItemsSave['gifts']> {
  const byKey = new Map(rows.filter((r) => r.checked).map((r) => [r.key, r]))
  return rows
    .filter((r) => r.checked)
    .flatMap((r) =>
      r.gifts.flatMap((g) => {
        const target = byKey.get(g.target)
        return target
          ? [{ kind: r.kind, refId: r.refId, giftKind: target.kind, giftRefId: target.refId, quantity: g.quantity }]
          : []
      }),
    )
}

function PickRowView({
  row,
  withSample,
  targets,
  onChange,
}: {
  row: PickRow
  /** 샘플북 칸을 보여 줄지 (책 + "샘플북도 가져감") */
  withSample: boolean
  /** 증정으로 줄 수 있는 것: 체크한 줄 */
  targets: PickRow[]
  onChange: (patch: Partial<PickRow>) => void
}) {
  // 판 것 + 증정한 것 (이보다 적게 가져갈 수는 없어요)
  const sold = (row.existing?.sold ?? 0) + (row.existing?.gift ?? 0)
  const locked = sold > 0 // 팔리거나 증정한 기록이 있으면 뺄 수 없어요
  // 내 재고에는 이미 판 것과 저장해 둔 샘플북이 빠져 있어요. 더 가져갈 것만 비교해요.
  const need = Math.max(0, row.brought - sold) + (withSample ? row.sample : 0) - (row.existing?.sample ?? 0)
  const over = row.stock !== null && need > row.stock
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
              {num(sold)}개 팔거나 증정해서 뺄 수 없어요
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

      {row.checked && <GiftPicks row={row} targets={targets} onChange={(gifts) => onChange({ gifts })} />}

      {row.checked && withSample && (
        <div className="pick-body">
          <span className="muted" style={{ fontSize: 13 }}>
            샘플북 <span style={{ fontSize: 12 }}>· 팔지 않고 내 재고에서 빠져요</span>
          </span>
          <Stepper label={`${row.name} 샘플북`} min={0} value={row.sample} onChange={(sample) => onChange({ sample })} />
        </div>
      )}
    </div>
  )
}

/** 사면 증정: 이 줄이 1개 팔릴 때마다 같이 나가는 책·굿즈와 개수. 여러 개 붙일 수 있어요. */
function GiftPicks({
  row,
  targets,
  onChange,
}: {
  row: PickRow
  targets: PickRow[]
  onChange: (gifts: GiftPick[]) => void
}) {
  const checkedKeys = new Set(targets.map((t) => t.key))
  // 빼 버린(체크 해제한) 것은 안 보여 주고 저장도 안 해요
  const shown = row.gifts.filter((g) => checkedKeys.has(g.target))
  const used = new Set(shown.map((g) => g.target))
  // 새로 붙일 때: 아직 안 붙인 것 중 굿즈 → 책 → 같은 것(1+1) 순서로
  const next =
    targets.find((t) => !used.has(t.key) && t.key !== row.key && t.kind === 'goods') ??
    targets.find((t) => !used.has(t.key) && t.key !== row.key) ??
    targets.find((t) => !used.has(t.key))

  const label = (t: PickRow) => (t.key === row.key ? `${t.name} (같은 것)` : t.name)
  const set = (idx: number, patch: Partial<GiftPick>) =>
    onChange(shown.map((g, i) => (i === idx ? { ...g, ...patch } : g)))

  return (
    <div className="gift-picks">
      {shown.length > 0 && (
        <span className="pick-label">
          사면 증정 <span className="muted">· 1개 팔릴 때마다 같이 나가요</span>
        </span>
      )}
      {shown.map((g, idx) => {
        const options = targets.filter((t) => t.key === g.target || !used.has(t.key))
        return (
          <div className="gift-pick" key={g.target}>
            <select
              className="input gift-select"
              aria-label={`${row.name} 사면 증정할 것`}
              value={g.target}
              onChange={(e) => set(idx, { target: e.target.value })}
            >
              {(['goods', 'book'] as const).map((kind) => {
                const list = options.filter((t) => t.kind === kind)
                return (
                  list.length > 0 && (
                    <optgroup key={kind} label={kind === 'book' ? '책' : '굿즈'}>
                      {list.map((t) => (
                        <option key={t.key} value={t.key}>
                          {label(t)}
                        </option>
                      ))}
                    </optgroup>
                  )
                )
              })}
            </select>
            <Stepper label={`${row.name} 증정`} min={1} value={g.quantity} onChange={(quantity) => set(idx, { quantity })} />
            <button
              type="button"
              className="icon-btn gift-remove"
              aria-label={`${row.name} 증정 빼기`}
              onClick={() => onChange(shown.filter((_, i) => i !== idx))}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        )
      })}
      {next && (
        <button
          type="button"
          className="btn btn-ghost gift-add"
          onClick={() => onChange([...shown, { target: next.key, quantity: 1 }])}
        >
          + {shown.length > 0 ? '증정 더 붙이기' : '사면 증정 붙이기'}
        </button>
      )}
    </div>
  )
}
