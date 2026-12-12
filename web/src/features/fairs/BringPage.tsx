import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { BookSummary, FairDetail, FairItemKind, FairItemsSave, Goods } from '../../api/types'
import { PageHeader } from '../../components/PageHeader'
import { Stepper } from '../../components/Stepper'
import { num, numberOrNull } from '../../lib/format'
import { useAuth } from '../auth/useAuth'
import { useBooks } from '../books/hooks'
import { useGoodsList } from '../goods/hooks'
import { usedOf, type GiftPick, type PickRow } from './bring'
import { BringGroup } from './BringGroup'
import { GiftPicks } from './GiftPicks'
import { useFair, useSaveFairItems } from './hooks'
import { ItemThumb } from './ItemThumb'
import { groupInPlace } from './sellGroups'

/**
 * 내 책·굿즈 고르기(/fairs/:fairId/bring): 체크하고 가져갈 수량·판매가를 적어요.
 * "샘플북도 가져감"을 켜면 책마다 샘플북 권수도 적어요. 샘플북은 팔지 않고 내 재고에서 빠져요.
 * 2026-12-07 사용자: "페어에서도 샘플북 체크할수 있게", "샘플북 재고에서 빼야지"
 * 굿즈도 "샘플도 가져감"을 켜면 굿즈마다 샘플(전시용) 개수를 적어요. 샘플북과 똑같이 팔지 않고 내 재고에서 빠져요.
 * 2026-12-12 사용자: "굿즈도 샘플로 뺄수있게하자"
 * 책·굿즈마다 "사면 증정"을 붙일 수 있어요: 1개 팔릴 때마다 같이 나가는 책·굿즈와 개수. 여러 개 붙여도 돼요.
 * 2026-12-08 사용자: "이거를 사면 굿즈증정이 있단말이야", "여러개일수도 있으니까 열어놔", "책/굿즈 둘다"
 * 같은 카테고리 굿즈(예: 엽서 4종)는 묶음으로 보여 줘요. 묶음을 체크하면 4종이 같이 체크돼요(BringGroup).
 *
 * 팀장은 ?owner=가입자ID로 팀원이 넣은 것도 고쳐요(수량·샘플·판매가·사면 증정, 빼기). 새로 넣기는 주인만 해요.
 * 2026-12-10 사용자: "팀장은 다 수정할수 있게"
 */
export function BringPage() {
  const { fairId } = useParams()
  const [params] = useSearchParams()
  const owner = Number(params.get('owner')) || null
  return <BringLoader key={`${fairId}-${owner}`} fairId={Number(fairId)} ownerParam={owner} />
}

/** 고치는 사람이 내가 아니라 팀원일 때 */
interface OtherOwner {
  userId: number
  nickname: string
}

/** 페어, 내 책, 내 굿즈를 다 불러온 다음 고르기 화면을 보여 줘요. 팀원 것이면 페어에 넣은 것만 보여 줘요. */
function BringLoader({ fairId, ownerParam }: { fairId: number; ownerParam: number | null }) {
  const { profile } = useAuth()
  const fair = useFair(fairId)
  const books = useBooks()
  const goods = useGoodsList()
  const otherId = ownerParam !== null && profile && ownerParam !== profile.userId ? ownerParam : null
  const back = `/fairs/${fairId}`

  if (fair.data && profile && otherId !== null) {
    const items = fair.data.items.filter((i) => i.ownerUserId === otherId)
    const message = !fair.data.canManage
      ? '팀원 책·굿즈는 팀장만 고칠 수 있어요.'
      : items.length === 0
        ? '이 팀원이 넣은 책·굿즈가 없어요.'
        : null
    if (!message) {
      const owner = { userId: otherId, nickname: items[0].ownerNickname }
      return <BringForm fair={fair.data} initialRows={ownerRows(fair.data, otherId)} owner={owner} />
    }
    return (
      <div className="page">
        <PageHeader title="팀원 책·굿즈 고치기" back={back} />
        <p className="form-error" role="alert">
          {message}
        </p>
      </div>
    )
  }

  const error = fair.error ?? books.error ?? goods.error
  if (fair.data && profile && books.data && goods.data)
    return <BringForm fair={fair.data} initialRows={toRows(fair.data, books.data, goods.data)} owner={null} />
  return (
    <div className="page">
      <PageHeader title="내 책·굿즈 가져오기" back={back} />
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

const rowKey = (kind: FairItemKind, refId: number) => `${kind}-${refId}`

/** 줄 만들기: 이 페어에 이미 넣은 것과 저장해 둔 사면 증정을 채워요. */
function rowMaker(fair: FairDetail) {
  // 저장해 둔 사면 증정을 줄 key로 바꿔요 (한 사람 것끼리만 있어요)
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
  const row = (
    kind: FairItemKind,
    refId: number,
    name: string,
    photoUrl: string | null,
    price: number,
    stock: number | null,
    category: string | null = null,
  ) => {
    const existing = find(kind, refId)
    const key = rowKey(kind, refId)
    return {
      key,
      kind,
      refId,
      name,
      category,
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
  return row
}

/** 내 것: 내 책·굿즈 전부 (넣은 것은 체크돼 있어요) */
function toRows(fair: FairDetail, books: BookSummary[], goods: Goods[]): PickRow[] {
  const row = rowMaker(fair)
  return [
    ...books.map((b) => row('book', b.bookId, b.title, b.coverUrl, b.price, b.stock)),
    ...goods.map((g) => row('goods', g.goodsId, g.name, g.photoUrl, g.price, null, g.category)),
  ]
}

/** 팀원 것: 그 팀원이 이 페어에 넣은 것만 (팀원 재고는 안 보여요) */
function ownerRows(fair: FairDetail, ownerUserId: number): PickRow[] {
  const row = rowMaker(fair)
  return fair.items
    .filter((i) => i.ownerUserId === ownerUserId)
    .map((i) => row(i.kind, i.refId, i.name, i.photoUrl, i.unitPrice, null, i.category))
}

function BringForm({
  fair,
  initialRows,
  owner,
}: {
  fair: FairDetail
  initialRows: PickRow[]
  /** 팀장이 팀원 것을 고치면 그 팀원, 내 것이면 null */
  owner: OtherOwner | null
}) {
  const navigate = useNavigate()
  const save = useSaveFairItems()
  const [rows, setRows] = useState(initialRows)
  // 처음 사면 증정 (바뀌었을 때만 저장해요)
  const [initialGifts] = useState(() => JSON.stringify(giftList(rows)))
  // 이 사람 것 중 샘플이 있으면 켜 둬요. 책(샘플북)과 굿즈(샘플)는 따로 켜요.
  // (팀원 샘플 때문에 켜지면 내 것마다 샘플 1개가 저장돼요)
  const hasSample = (kind: FairItemKind) => initialRows.some((r) => r.kind === kind && (r.existing?.sample ?? 0) > 0)
  const [withBookSample, setWithBookSample] = useState(() => hasSample('book'))
  const [withGoodsSample, setWithGoodsSample] = useState(() => hasSample('goods'))
  const [error, setError] = useState<string | null>(null)
  const back = `/fairs/${fair.fairId}`

  const chosen = rows.filter((r) => r.checked)
  const totalBrought = chosen.reduce((sum, r) => sum + r.brought, 0)
  const sampleOn = (kind: FairItemKind) => (kind === 'book' ? withBookSample : withGoodsSample)
  const sampleOf = (r: PickRow) => (sampleOn(r.kind) ? r.sample : 0)
  const sampleTotal = (kind: FairItemKind) =>
    chosen.filter((r) => r.kind === kind).reduce((sum, r) => sum + sampleOf(r), 0)
  const totalBookSample = sampleTotal('book')
  const totalGoodsSample = sampleTotal('goods')

  const update = (key: string, patch: Partial<PickRow>) =>
    setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  /** 여러 줄을 한 번에 (카테고리 묶음) */
  const updateMany = (patches: Record<string, Partial<PickRow>>) =>
    setRows((list) => list.map((r) => (patches[r.key] ? { ...r, ...patches[r.key] } : r)))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const input: FairItemsSave = { fairId: fair.fairId, ownerUserId: owner?.userId ?? null, upsert: [], remove: [], gifts: null }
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
      if (!Number.isInteger(sample) || sample < 0)
        return setError(`${r.name}: ${r.kind === 'book' ? '샘플북은 0권' : '샘플은 0개'} 이상이에요.`)
      const changed =
        !r.existing || r.existing.brought !== r.brought || r.existing.sample !== sample || r.existing.unitPrice !== unitPrice
      if (changed)
        input.upsert.push({ kind: r.kind, refId: r.refId, itemId: r.existing?.itemId ?? null, brought: r.brought, sample, unitPrice })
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
      <PageHeader title={owner ? `${owner.nickname} 책·굿즈 고치기` : '내 책·굿즈 가져오기'} back={back} />
      <p className="muted" style={{ fontSize: 14 }}>
        {owner
          ? `팀장이라 ${owner.nickname}님이 ${fair.name}에 넣은 것을 고칠 수 있어요. 체크를 풀면 페어에서 빠져요. 새 책·굿즈는 ${owner.nickname}님이 직접 넣어요.`
          : `${fair.name}에 가져갈 것을 체크하고 수량과 판매가를 적어요. 판매가는 정가로 채워 뒀어요.`}
      </p>

      <form className="form" onSubmit={onSubmit}>
        <section className="card form" style={{ gap: 0 }}>
          <div className="section-head" style={{ marginBottom: 4 }}>
            <h2 className="section-title">{owner ? `${owner.nickname} 책` : '내 책'}</h2>
            {bookRows.length > 0 && (
              <label className="check-pill">
                <input type="checkbox" checked={withBookSample} onChange={(e) => setWithBookSample(e.target.checked)} />
                샘플북도 가져감
              </label>
            )}
          </div>
          {bookRows.length === 0 ? (
            <p className="muted" style={{ fontSize: 14 }}>
              {owner ? (
                '넣은 책이 없어요.'
              ) : (
                <>
                  등록한 책이 없어요. <Link to="/books/new">책 등록하기</Link>
                </>
              )}
            </p>
          ) : (
            bookRows.map((r) => (
              <PickRowView
                key={r.key}
                row={r}
                withSample={withBookSample}
                targets={chosen}
                onChange={(patch) => update(r.key, patch)}
              />
            ))
          )}
        </section>

        <section className="card form" style={{ gap: 0 }}>
          <div className="section-head" style={{ marginBottom: 4 }}>
            <h2 className="section-title">{owner ? `${owner.nickname} 굿즈` : '내 굿즈'}</h2>
            {goodsRows.length > 0 && (
              <label className="check-pill">
                <input type="checkbox" checked={withGoodsSample} onChange={(e) => setWithGoodsSample(e.target.checked)} />
                샘플도 가져감
              </label>
            )}
          </div>
          {goodsRows.length === 0 ? (
            <p className="muted" style={{ fontSize: 14 }}>
              {owner ? (
                '넣은 굿즈가 없어요.'
              ) : (
                <>
                  등록한 굿즈가 없어요. <Link to="/goods/new">굿즈 등록하기</Link>
                </>
              )}
            </p>
          ) : (
            groupInPlace(goodsRows, (r) => r.category).map((g) =>
              g.type === 'group' ? (
                <BringGroup
                  key={`group-${g.category}`}
                  category={g.category}
                  rows={g.items}
                  withSample={withGoodsSample}
                  targets={chosen}
                  onChange={updateMany}
                />
              ) : (
                <PickRowView
                  key={g.item.key}
                  row={g.item}
                  withSample={withGoodsSample}
                  targets={chosen}
                  onChange={(patch) => update(g.item.key, patch)}
                />
              ),
            )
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
              {totalBookSample > 0 && (
                <>
                  {' '}
                  · 샘플북 <strong>{num(totalBookSample)}</strong>권
                </>
              )}
              {totalGoodsSample > 0 && (
                <>
                  {' '}
                  · 샘플 <strong>{num(totalGoodsSample)}</strong>개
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
function giftList(rows: PickRow[]): NonNullable<FairItemsSave['gifts']> {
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
  /** 샘플 칸을 보여 줄지 (책은 "샘플북도 가져감", 굿즈는 "샘플도 가져감") */
  withSample: boolean
  /** 증정으로 줄 수 있는 것: 체크한 줄 */
  targets: PickRow[]
  onChange: (patch: Partial<PickRow>) => void
}) {
  // 판 것 + 증정한 것 (이보다 적게 가져갈 수는 없어요)
  const sold = usedOf(row)
  const locked = sold > 0 // 팔리거나 증정한 기록이 있으면 뺄 수 없어요
  // 내 재고에는 이미 판 것과 저장해 둔 샘플이 빠져 있어요. 더 가져갈 것만 비교해요.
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
          {row.category && (
            <span className="muted" style={{ fontSize: 13 }}>
              {row.category}
            </span>
          )}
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

      {row.checked && (
        <GiftPicks
          name={row.name}
          selfKeys={[row.key]}
          gifts={row.gifts}
          targets={targets}
          onChange={(gifts) => onChange({ gifts })}
        />
      )}

      {row.checked && withSample && (
        <div className="pick-body">
          <span className="muted" style={{ fontSize: 13 }}>
            {row.kind === 'book' ? '샘플북' : '샘플'}{' '}
            <span style={{ fontSize: 12 }}>· {row.kind === 'book' ? '' : '전시용, '}팔지 않고 내 재고에서 빠져요</span>
          </span>
          <Stepper
            label={`${row.name} ${row.kind === 'book' ? '샘플북' : '샘플'}`}
            min={0}
            value={row.sample}
            onChange={(sample) => onChange({ sample })}
          />
        </div>
      )}
    </div>
  )
}
