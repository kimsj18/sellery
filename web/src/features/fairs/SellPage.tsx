import { useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { FairDetail, FairItem, PaymentMethod } from '../../api/types'
import { Icon } from '../../components/Icon'
import { ListTools } from '../../components/ListTools'
import { PageHeader } from '../../components/PageHeader'
import { num, PAYMENT_LABEL, periodDots, timeLabel, won } from '../../lib/format'
import { useViewMode } from '../../lib/useViewMode'
import { useAuth } from '../auth/useAuth'
import { CartBar } from './CartBar'
import {
  addSale,
  cartKey,
  cartLines,
  giftReason,
  giftShortages,
  inCart,
  itemKey,
  lineAmount,
  moveLine,
  room,
  type Cart,
  type CartLine,
} from './cart'
import { useCancelFairSale, useFair, useRegisterFairSale } from './hooks'
import { SaleSheet } from './SaleSheet'
import { SellFolder } from './SellFolder'
import { fairCategory, groupInPlace, type Grouped } from './sellGroups'
import { SellRow } from './SellRow'
import { SellTile } from './SellTile'

/**
 * 판매 화면(/fairs/:fairId/sell): 타일을 눌러 '이번 판매'에 담고, [판매 등록]을 누르면 확인 창에서
 * 개수·증정·결제 방법을 확인하고 등록해요. 등록하면 시간이 찍히고 판매 기록(/fairs/:fairId/sales)에 남아요.
 * 2026-12-07 사용자: "판매등록을 해서 뭐뭐를 팔았는지 그리고 시간도 찍혀야되",
 *  "결제방법은 페어를 만들때 미리 선택하고 판매등록할때 그중에 고를수 있게",
 *  "굿즈 증정도 있는데", "판매등록이 너무 이상해" → 확인 창 + 줄마다 증정 체크
 * 페어에 "사면 증정"을 붙여 둔 책·굿즈를 담으면 증정 줄도 같이 담겨요(2026-12-08).
 * 같은 카테고리 굿즈(예: 엽서 4종)는 폴더 하나로 묶고, 누르면 열려서 그 안에서 골라 담아요(2026-12-08).
 * 열린 폴더는 주소(?folder=엽서)에 남겨서 폰의 뒤로가기로 닫혀요.
 */
export function SellPage() {
  const { fairId } = useParams()
  return <SellLoader key={fairId} fairId={Number(fairId)} />
}

function SellLoader({ fairId }: { fairId: number }) {
  // 팀원이 누른 것도 보이게 15초마다 새로 불러와요.
  const { data: fair, error } = useFair(fairId, { live: true })
  if (fair) return <SellView fair={fair} />
  return (
    <div className="page">
      <PageHeader title="판매" back={`/fairs/${fairId}`} />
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

const ALL = 'all'
const ownerKey = (item: FairItem) => (item.ownerUserId === null ? 'unknown' : String(item.ownerUserId))

/** 방금 등록한 판매 (아래 막대에 보여 주고 취소할 수 있게) */
interface DoneSale {
  saleId: number
  at: string
  amount: number
  paymentMethod: PaymentMethod | null
  /** 증정만 등록했으면 증정 개수 */
  giftOnly: number | null
}

/** 가져감·팔림·증정·판매액 */
function totals(items: FairItem[]) {
  return items.reduce(
    (acc, i) => ({
      brought: acc.brought + i.brought,
      sold: acc.sold + i.sold,
      gift: acc.gift + i.gift,
      amount: acc.amount + i.sold * i.unitPrice,
    }),
    { brought: 0, sold: 0, gift: 0, amount: 0 },
  )
}

function SellView({ fair }: { fair: FairDetail }) {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const register = useRegisterFairSale(fair.fairId)
  const cancel = useCancelFairSale(fair.fairId)
  const [filter, setFilter] = useState(ALL)
  /** 이번 판매에 담은 것 (판매 줄·증정 줄 따로) */
  const [cart, setCart] = useState<Cart>({})
  const [sheetOpen, setSheetOpen] = useState(false)
  const [view, setView] = useViewMode('fair-sell', 'gallery')
  const [done, setDone] = useState<DoneSale | null>(null)
  const [error, setError] = useState<string | null>(null)

  // 사람 목록: 나 먼저
  const owners = [...new Map(fair.items.map((i) => [ownerKey(i), i])).values()]
    .map((i) => ({
      key: ownerKey(i),
      label: i.ownerUserId !== null && i.ownerUserId === profile?.userId ? '나' : i.ownerNickname || '볼 수 없는 팀원',
      isMe: i.ownerUserId !== null && i.ownerUserId === profile?.userId,
    }))
    .sort((a, b) => Number(b.isMe) - Number(a.isMe) || a.label.localeCompare(b.label))

  const shown = filter === ALL ? fair.items : fair.items.filter((i) => ownerKey(i) === filter)
  const all = totals(fair.items)
  const part = totals(shown)
  const lines: CartLine[] = cartLines(cart, fair)
  const showOwner = filter === ALL && owners.length > 1

  // 카테고리 폴더. 열린 폴더가 지금 목록(사람 고르기)에 없으면 전체를 보여 줘요
  const entries = groupInPlace(shown, fairCategory)
  const openName = params.get('folder')
  const folder = entries.flatMap((e) => (e.type === 'group' && e.category === openName ? [e] : []))[0]

  function openFolder(category: string) {
    setParams({ folder: category }, { state: { folderOpened: true } })
  }
  function closeFolder() {
    // 이 화면에서 연 폴더면 뒤로가기와 똑같이, 주소로 바로 들어왔으면 주소만 지워요
    if ((location.state as { folderOpened?: boolean } | null)?.folderOpened) navigate(-1)
    else setParams({}, { replace: true })
  }

  const cartIn = (items: FairItem[], gift: boolean) => items.reduce((sum, i) => sum + inCart(cart, i, gift), 0)
  const itemView = (item: FairItem) =>
    view === 'gallery' ? (
      <SellTile
        key={itemKey(item)}
        item={item}
        inCart={inCart(cart, item, false)}
        giftInCart={inCart(cart, item, true)}
        showOwner={showOwner}
        onAdd={() => change(item, 1)}
        onRemove={() => change(item, -1)}
      />
    ) : (
      <SellRow
        key={itemKey(item)}
        item={item}
        inCart={inCart(cart, item, false)}
        giftInCart={inCart(cart, item, true)}
        showOwner={showOwner}
        onAdd={() => change(item, 1)}
        onRemove={() => change(item, -1)}
      />
    )
  const entryView = (e: Grouped<FairItem>) =>
    e.type === 'one' ? (
      itemView(e.item)
    ) : (
      <SellFolder
        key={`folder-${e.category}`}
        category={e.category}
        items={e.items}
        view={view}
        inCart={cartIn(e.items, false)}
        giftInCart={cartIn(e.items, true)}
        showOwner={showOwner}
        onOpen={() => openFolder(e.category)}
      />
    )
  const listOf = (nodes: ReactNode) =>
    view === 'gallery' ? (
      <div className="sell-grid">{nodes}</div>
    ) : (
      <ul className="card plain-list sell-list" aria-label="가져온 책·굿즈">
        {nodes}
      </ul>
    )

  /** 타일: 하나 담기(+1) / 하나 빼기(−1). 사면 증정도 같이 담기거나 빠져요 */
  function change(item: FairItem, delta: 1 | -1) {
    setError(null)
    setDone(null)
    if (delta === 1) navigator.vibrate?.(15) // 안드로이드 폰은 짧게 떨려요
    setCart((c) => addSale(c, fair, item, delta))
  }

  /** 확인 창: 개수 고치기 / 증정 체크 바꾸기 / 줄 빼기 */
  function changeLine(line: CartLine, patch: { quantity?: number; gift?: boolean }) {
    setError(null)
    setCart((c) => {
      if (patch.gift !== undefined) return moveLine(c, line, patch.gift)
      return patch.quantity ? { ...c, [cartKey(line.item, line.gift)]: patch.quantity } : c
    })
  }
  function removeLine(line: CartLine) {
    setError(null)
    setCart((c) => {
      const next = { ...c }
      delete next[cartKey(line.item, line.gift)]
      if (Object.keys(next).length === 0) setSheetOpen(false)
      return next
    })
  }

  async function onRegister(paymentMethod: PaymentMethod | null) {
    setError(null)
    const amount = lines.reduce((sum, l) => sum + lineAmount(l), 0)
    const giftOnly = lines.every((l) => l.gift) ? lines.reduce((sum, l) => sum + l.quantity, 0) : null
    try {
      const saleId = await register.mutateAsync({
        paymentMethod,
        items: lines.map((l) => ({ kind: l.item.kind, itemId: l.item.itemId, quantity: l.quantity, gift: l.gift })),
      })
      setCart({})
      setSheetOpen(false)
      setDone({ saleId, at: new Date().toISOString(), amount, paymentMethod, giftOnly })
      navigator.vibrate?.([15, 60, 15])
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  async function onCancel(sale: DoneSale) {
    setError(null)
    try {
      await cancel.mutateAsync(sale.saleId)
      setDone(null)
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <div className="page">
      <PageHeader title={fair.name} back={`/fairs/${fair.fairId}`} />

      <section className="card" aria-label="판매 합계">
        <div className="card-meta">
          <span>{filter === ALL ? '페어 전체' : `${owners.find((o) => o.key === filter)?.label ?? ''} 것`}</span>
          <span>{filter === ALL ? periodDots(fair.startOn, fair.endOn) : `전체 ${won(all.amount)}`}</span>
        </div>
        <div className="stats">
          <div>
            <span className="label">판매액</span>
            <span className="value">{num(part.amount)}</span>
          </div>
          <div>
            <span className="label">팔림</span>
            <span className="value">{num(part.sold)}</span>
          </div>
          <div>
            <span className="label">남음</span>
            <span className="value">{num(part.brought - part.sold - part.gift)}</span>
          </div>
        </div>
        <Link to={`/fairs/${fair.fairId}/sales`} className="card-link-row">
          <span>판매 기록 {num(fair.saleCount)}건</span>
          <Icon name="next" size={18} />
        </Link>
      </section>

      {owners.length > 1 && (
        <div className="segmented" role="group" aria-label="누구 것을 볼지">
          <button type="button" aria-pressed={filter === ALL} onClick={() => setFilter(ALL)}>
            전체
          </button>
          {owners.map((o) => (
            <button key={o.key} type="button" aria-pressed={filter === o.key} onClick={() => setFilter(o.key)}>
              {o.label}
            </button>
          ))}
        </div>
      )}

      {fair.items.length === 0 ? (
        <div className="card empty">
          <p>가져온 책·굿즈가 없어요. 페어 화면에서 먼저 가져올 것을 골라 주세요.</p>
        </div>
      ) : folder ? (
        <>
          <div className="folder-head">
            <button type="button" className="btn btn-ghost folder-back" onClick={closeFolder} aria-label={`${folder.category} 닫기`}>
              <Icon name="back" size={18} />
              <span className="folder-name">{folder.category}</span>
              <span className="muted num">{num(folder.items.length)}종</span>
            </button>
            <ListTools view={view} onView={setView} />
          </div>
          {/* 폴더 안에서는 카테고리를 또 쓰지 않아요 */}
          {listOf(folder.items.map((item) => itemView({ ...item, category: null })))}
        </>
      ) : (
        <>
          <ListTools view={view} onView={setView} />
          {listOf(entries.map(entryView))}
        </>
      )}

      {lines.length > 0 ? (
        <CartBar
          lines={lines}
          onOpen={() => {
            setError(null)
            setSheetOpen(true)
          }}
          onClear={() => {
            setCart({})
            setError(null)
          }}
        />
      ) : (
        (done || error) && (
          <div className="sell-bar" role="status">
            {error ? (
              <>
                <span className="warn-text">{error}</span>
                <button type="button" className="btn btn-ghost" onClick={() => setError(null)}>
                  닫기
                </button>
              </>
            ) : (
              done && (
                <>
                  <span>
                    <span className="num">{timeLabel(done.at)}</span>{' '}
                    {done.giftOnly !== null ? (
                      <>
                        증정 등록 · <strong className="num">{num(done.giftOnly)}개</strong>
                      </>
                    ) : (
                      <>
                        판매 등록 · <strong className="num">{won(done.amount)}</strong>
                        {done.paymentMethod && ` · ${PAYMENT_LABEL[done.paymentMethod]}`}
                      </>
                    )}
                  </span>
                  <button type="button" className="btn btn-ghost" disabled={cancel.isPending} onClick={() => onCancel(done)}>
                    {cancel.isPending ? '취소하는 중…' : '취소'}
                  </button>
                </>
              )
            )}
          </div>
        )
      )}

      {sheetOpen && lines.length > 0 && (
        <SaleSheet
          lines={lines}
          paymentMethods={fair.paymentMethods}
          maxOf={(line) => line.quantity + room(cart, line.item)}
          reasonOf={(line) => (line.gift ? giftReason(cart, fair, line.item) : null)}
          warnings={giftShortages(cart, fair)}
          pending={register.isPending}
          error={error}
          onChange={changeLine}
          onRemove={removeLine}
          onRegister={onRegister}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  )
}
