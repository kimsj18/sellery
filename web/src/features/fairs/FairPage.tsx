import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { FairDetail, FairItem } from '../../api/types'
import { DeleteButton } from '../../components/DeleteButton'
import { PageHeader } from '../../components/PageHeader'
import { Icon } from '../../components/Icon'
import { num, PAYMENT_LABEL, periodDots, won } from '../../lib/format'
import { useAuth } from '../auth/useAuth'
import { FairForm } from './FairForm'
import { useDeleteFair, useFair } from './hooks'
import { ItemThumb } from './ItemThumb'

/**
 * 페어 화면(/fairs/:fairId): 페어 정보, 판매 합계, 사람별로 가져가는 책·굿즈
 * 2026-12-10 사용자: "팀장은 다 수정할수 있게", 페어 수정·지우기도 팀장만.
 * 팀장(혼자 페어는 만든 사람)만 페어 정보를 고치고 지우고, 팀원 카드의 [수정]으로 팀원 것도 고쳐요.
 */
export function FairPage() {
  const { fairId } = useParams()
  return <FairLoader key={fairId} fairId={Number(fairId)} />
}

function FairLoader({ fairId }: { fairId: number }) {
  const { data: fair, error } = useFair(fairId)
  if (fair) return <FairView fair={fair} />
  return (
    <div className="page">
      <PageHeader title="페어" back="/fairs" />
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

/** 한 사람이 가져가는 책·굿즈 */
interface OwnerGroup {
  key: string
  /** 볼 수 없는 팀원(팀을 나간 사람)이면 null */
  ownerUserId: number | null
  nickname: string
  isMe: boolean
  items: FairItem[]
}

/** 사람별로 묶어요. 내 것이 맨 위. */
function groupByOwner(items: FairItem[], myUserId: number | undefined): OwnerGroup[] {
  const groups = new Map<string, OwnerGroup>()
  for (const item of items) {
    const key = item.ownerUserId === null ? 'unknown' : String(item.ownerUserId)
    const group = groups.get(key) ?? {
      key,
      ownerUserId: item.ownerUserId,
      nickname: item.ownerUserId === null ? '볼 수 없는 팀원' : item.ownerNickname,
      isMe: item.ownerUserId !== null && item.ownerUserId === myUserId,
      items: [],
    }
    group.items.push(item)
    groups.set(key, group)
  }
  return [...groups.values()].sort((a, b) => Number(b.isMe) - Number(a.isMe) || a.nickname.localeCompare(b.nickname))
}

/** 가져감·팔림·증정·판매액 합계 */
function sum(items: FairItem[]) {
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

function FairView({ fair }: { fair: FairDetail }) {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const deleteFair = useDeleteFair()
  const [editing, setEditing] = useState(false)
  const groups = groupByOwner(fair.items, profile?.userId)
  const hasMine = groups.some((g) => g.isMe)
  const total = sum(fair.items)

  return (
    <div className="page">
      <PageHeader title={fair.name} back="/fairs" />

      {editing ? (
        <FairForm fair={fair} onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
      ) : (
        <section className="card">
          <div className="card-meta">
            <span>{periodDots(fair.startOn, fair.endOn)}</span>
            <span>{fair.teamName ? `팀 · ${fair.teamName}` : '혼자'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <h2 className="book-title" style={{ fontSize: 20 }}>
                {fair.name}
              </h2>
              {fair.place && (
                <span className="muted" style={{ fontSize: 13 }}>
                  {fair.place}
                </span>
              )}
              <span className="muted" style={{ fontSize: 13 }}>
                {fair.paymentMethods.length > 0
                  ? `결제 ${fair.paymentMethods.map((m) => PAYMENT_LABEL[m]).join(' · ')}`
                  : '결제 방법을 안 정했어요'}
              </span>
            </div>
            {fair.canManage && (
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
                수정
              </button>
            )}
          </div>
          <div className="stats">
            <div>
              <span className="label">판매액</span>
              <span className="value">{num(total.amount)}</span>
            </div>
            <div>
              <span className="label">팔림</span>
              <span className="value">{num(total.sold)}</span>
            </div>
            <div>
              <span className="label">남음</span>
              <span className="value">{num(total.brought - total.sold - total.gift)}</span>
            </div>
          </div>
          <Link to={`/fairs/${fair.fairId}/sales`} className="card-link-row">
            <span>판매 기록 {num(fair.saleCount)}건</span>
            <Icon name="next" size={18} />
          </Link>
        </section>
      )}

      {fair.items.length > 0 && (
        <Link to={`/fairs/${fair.fairId}/sell`} className="btn btn-primary btn-block" style={{ minHeight: 52, fontSize: 16 }}>
          판매 등록
        </Link>
      )}

      <section className="form" aria-label="가져가는 책·굿즈">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h2 className="section-title">가져가는 책·굿즈</h2>
          <Link to={`/fairs/${fair.fairId}/bring`} className="btn btn-outline">
            {hasMine ? '내 것 수정' : '내 책·굿즈 가져오기'}
          </Link>
        </div>

        {groups.length === 0 && (
          <div className="card empty">
            <p>
              아직 가져가는 책·굿즈가 없어요.
              {fair.teamName && (
                <>
                  <br />
                  팀원도 각자 자기 책·굿즈를 넣어요.
                </>
              )}
            </p>
          </div>
        )}

        {groups.map((group) => (
          <OwnerCard key={group.key} group={group} fair={fair} />
        ))}
      </section>

      {fair.canManage ? (
        <DeleteButton
          label="이 페어 지우기"
          warning={
            fair.teamName
              ? '팀원 모두가 넣은 책·굿즈와 판매 기록도 같이 지워져요.'
              : '가져가는 책·굿즈와 판매 기록도 같이 지워져요.'
          }
          onDelete={async () => {
            await deleteFair.mutateAsync(fair.fairId)
            navigate('/fairs', { replace: true })
          }}
        />
      ) : (
        <p className="muted" style={{ fontSize: 13, textAlign: 'center' }}>
          페어 정보 수정·지우기와 팀원 책·굿즈 고치기는 팀장이 해요.
        </p>
      )}
    </div>
  )
}

/** 한 사람 카드: 판매액 + 품목별 팔림/가져감 */
/** 사면 증정 한 줄: "테스트굿즈 ×2, 엽서" */
function giftText(fair: FairDetail, item: FairItem): string | null {
  const parts = fair.giftRules
    .filter((r) => r.kind === item.kind && r.itemId === item.itemId)
    .map((r) => {
      const gift = fair.items.find((i) => i.kind === r.giftKind && i.itemId === r.giftItemId)
      return gift ? `${gift.name}${r.quantity > 1 ? ` ×${r.quantity}` : ''}` : null
    })
    .filter(Boolean)
  return parts.length ? parts.join(', ') : null
}

function OwnerCard({ group, fair }: { group: OwnerGroup; fair: FairDetail }) {
  const total = sum(group.items)
  return (
    <article className="card">
      <div className="card-meta">
        <span>
          {group.items.length}가지 · {num(total.brought)}개
        </span>
        <span>판매액 {won(total.amount)}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 16, fontWeight: 700 }}>
          {group.nickname}
          {group.isMe && <span className="badge badge-soft">나</span>}
        </h3>
        {/* 팀장은 팀원 것도 고쳐요. 내 것은 위의 [내 것 수정]으로 */}
        {fair.canManage && !group.isMe && group.ownerUserId !== null && (
          <Link to={`/fairs/${fair.fairId}/bring?owner=${group.ownerUserId}`} className="btn btn-ghost">
            수정
          </Link>
        )}
      </div>
      <ul className="plain-list">
        {group.items.map((item) => (
          <li key={`${item.kind}-${item.itemId}`} className="list-row">
            <ItemThumb kind={item.kind} url={item.photoUrl} />
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className={item.kind === 'book' ? 'book-title' : undefined} style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                {item.name}
              </span>
              <span className="muted num" style={{ fontSize: 13 }}>
                {won(item.unitPrice)}
                {item.sample > 0 && (item.kind === 'book' ? ` · 샘플북 ${num(item.sample)}권` : ` · 샘플 ${num(item.sample)}개`)}
              </span>
              {giftText(fair, item) && (
                <span className="muted" style={{ fontSize: 12 }}>
                  사면 증정: {giftText(fair, item)}
                </span>
              )}
            </div>
            <span className="num" style={{ fontSize: 14, whiteSpace: 'nowrap', textAlign: 'right' }}>
              <span className={item.sold + item.gift >= item.brought ? 'warn-text' : undefined}>
                팔림 {num(item.sold)}
                {item.gift > 0 && ` · 증정 ${num(item.gift)}`}
              </span>
              <span className="muted">
                {' '}
                / {num(item.brought)}
                {item.kind === 'book' ? '부' : '개'}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </article>
  )
}
