import { useState } from 'react'
import { useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { FairDetail, FairItem } from '../../api/types'
import { PageHeader } from '../../components/PageHeader'
import { num, periodDots, won } from '../../lib/format'
import { useAuth } from '../auth/useAuth'
import { useFair, useSellFairItem } from './hooks'
import { SellTile } from './SellTile'

/** 판매 화면(/fairs/:fairId/sell): 부스에서 타일을 누르면 +1 팔림 */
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

/** 가져감·팔림·판매액 */
function totals(items: FairItem[]) {
  return items.reduce(
    (acc, i) => ({ brought: acc.brought + i.brought, sold: acc.sold + i.sold, amount: acc.amount + i.sold * i.unitPrice }),
    { brought: 0, sold: 0, amount: 0 },
  )
}

function SellView({ fair }: { fair: FairDetail }) {
  const { profile } = useAuth()
  const sell = useSellFairItem(fair.fairId)
  const [filter, setFilter] = useState(ALL)
  /** 방금 +1 한 것 (되돌리기 막대에 보여 줘요) */
  const [last, setLast] = useState<{ kind: FairItem['kind']; itemId: number; name: string } | null>(null)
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

  function record(item: FairItem, delta: 1 | -1) {
    setError(null)
    if (delta === 1) {
      setLast({ kind: item.kind, itemId: item.itemId, name: item.name })
      navigator.vibrate?.(15) // 안드로이드 폰은 짧게 떨려요
    } else {
      setLast(null)
    }
    sell.mutateAsync({ kind: item.kind, itemId: item.itemId, delta }).catch((err: unknown) => {
      setError(toAppError(err).message)
      setLast(null)
    })
  }

  const lastItem = last && fair.items.find((i) => i.kind === last.kind && i.itemId === last.itemId)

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
            <span className="value">{num(part.brought - part.sold)}</span>
          </div>
        </div>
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
      ) : (
        <div className="sell-grid">
          {shown.map((item) => (
            <SellTile
              key={`${item.kind}-${item.itemId}`}
              item={item}
              showOwner={filter === ALL && owners.length > 1}
              onSell={() => record(item, 1)}
              onUndo={() => record(item, -1)}
            />
          ))}
        </div>
      )}

      {(error || lastItem) && (
        <div className="sell-bar" role="status">
          {error ? (
            <>
              <span className="warn-text">{error}</span>
              <button type="button" className="btn btn-ghost" onClick={() => setError(null)}>
                닫기
              </button>
            </>
          ) : (
            lastItem && (
              <>
                <span>
                  <strong>{lastItem.name}</strong> 1개 팔림 · 팔림 {num(lastItem.sold)}
                </span>
                <button type="button" className="btn btn-ghost" onClick={() => record(lastItem, -1)}>
                  되돌리기
                </button>
              </>
            )
          )}
        </div>
      )}
    </div>
  )
}
