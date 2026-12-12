import { useId, useState } from 'react'
import { Stepper } from '../../components/Stepper'
import { num } from '../../lib/format'
import { usedOf, type GiftPick, type PickRow } from './bring'
import { GiftPicks } from './GiftPicks'
import { ItemThumb } from './ItemThumb'

/**
 * 가져오기 화면의 카테고리 묶음(예: 엽서 4종). 묶음을 체크하면 4종이 다 체크되고,
 * 판매가·수량·사면 증정을 한 번에 정해요. 종류마다 수량을 바꾸거나 하나만 뺄 수도 있어요.
 * 2026-12-08 사용자: "카테고리를 등록하면 하위4개는 다같이 등록되는거고"
 * "샘플도 가져감"을 켜면 샘플(전시용)도 종류마다 같은 개수로 한 번에 정해요. 4종 × 1개면 샘플 4개예요.
 */
export function BringGroup({
  category,
  rows,
  withSample,
  targets,
  onChange,
}: {
  category: string
  rows: PickRow[]
  /** 샘플 칸을 보여 줄지 ("샘플도 가져감") */
  withSample: boolean
  /** 증정으로 줄 수 있는 것: 체크한 줄 */
  targets: PickRow[]
  /** 줄 key → 바꿀 것 */
  onChange: (patches: Record<string, Partial<PickRow>>) => void
}) {
  const checkId = useId()
  const priceId = useId()
  const checked = rows.filter((r) => r.checked)
  const all = checked.length === rows.length
  const some = checked.length > 0
  const total = checked.reduce((sum, r) => sum + r.brought, 0)
  // 정가가 서로 다르면 처음부터 종류마다 따로 적어요
  const [splitPrice, setSplitPrice] = useState(() => new Set(rows.map((r) => r.price)).size > 1)
  const groupGifts: GiftPick[] = checked[0]?.gifts ?? []
  const sameBrought = new Set(checked.map((r) => r.brought)).size === 1
  const sameSample = new Set(checked.map((r) => r.sample)).size === 1
  const sampleTotal = withSample ? checked.reduce((sum, r) => sum + r.sample, 0) : 0
  const minOf = (r: PickRow) => Math.max(1, usedOf(r))

  const patchEach = (list: PickRow[], patch: (r: PickRow) => Partial<PickRow>) =>
    onChange(Object.fromEntries(list.map((r) => [r.key, patch(r)])))

  /** 새로 체크한 줄은 묶음의 사면 증정과 샘플 개수를 똑같이 받아요 */
  const checkPatch = (): Partial<PickRow> =>
    some ? { checked: true, gifts: groupGifts, sample: checked[0].sample } : { checked: true }

  /** 묶음 체크: 다 체크하거나 다 빼요 (팔거나 증정한 기록이 있는 것은 못 빼요) */
  function toggleAll(on: boolean) {
    if (on) patchEach(rows.filter((r) => !r.checked), checkPatch)
    else patchEach(rows.filter((r) => r.checked && usedOf(r) === 0), () => ({ checked: false }))
  }

  return (
    <div className="pick-row bring-group">
      <label htmlFor={checkId} className="pick-head">
        <input
          id={checkId}
          type="checkbox"
          checked={all}
          ref={(el) => {
            if (el) el.indeterminate = some && !all
          }}
          disabled={all && rows.every((r) => usedOf(r) > 0)}
          onChange={(e) => toggleAll(e.target.checked)}
        />
        <span className="bring-group-thumb">
          <ItemThumb kind="goods" url={rows.find((r) => r.photoUrl)?.photoUrl ?? null} />
          <span className="sell-folder-n num">{rows.length}</span>
        </span>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
            {category} <span className="muted">· {num(rows.length)}종</span>
          </span>
          <span className="muted" style={{ fontSize: 13 }}>
            {some
              ? `${num(checked.length)}종 · ${num(total)}개 가져가요${sampleTotal > 0 ? ` · 샘플 ${num(sampleTotal)}개` : ''}`
              : '체크하면 모두 가져가요'}
          </span>
        </span>
      </label>

      {some && (
        <div className="pick-body">
          {!splitPrice && (
            <div className="pick-field" style={{ flex: 1, minWidth: 120, maxWidth: 180 }}>
              <label htmlFor={priceId} className="pick-label">
                판매가 <span className="muted">· 모두</span>
              </label>
              <div className="input-suffix">
                <input
                  id={priceId}
                  aria-label={`${category} 판매가`}
                  className="input num"
                  inputMode="numeric"
                  value={checked[0].price}
                  onChange={(e) => patchEach(rows, () => ({ price: e.target.value }))}
                />
                <span>원</span>
              </div>
            </div>
          )}
          <div className="pick-field" style={{ alignItems: 'flex-end', marginLeft: 'auto' }}>
            <span className="pick-label">수량 · 모두 같게{!sameBrought && ' (지금은 달라요)'}</span>
            <Stepper
              label={`${category} 모두`}
              min={1}
              value={sameBrought ? checked[0].brought : Math.max(...checked.map((r) => r.brought))}
              onChange={(v) => patchEach(checked, (r) => ({ brought: Math.max(v, minOf(r)) }))}
            />
          </div>
          <button
            type="button"
            className="btn btn-ghost gift-add"
            onClick={() => {
              // 한 번에 적기로 돌아가면 첫 줄 판매가로 맞춰요
              if (splitPrice) patchEach(rows, () => ({ price: checked[0].price }))
              setSplitPrice(!splitPrice)
            }}
          >
            {splitPrice ? '판매가 한 번에 적기' : '종류마다 다른 판매가'}
          </button>
        </div>
      )}

      <ul className="bring-group-items" aria-label={`${category} 종류`}>
        {rows.map((r) => {
          const used = usedOf(r)
          return (
            <li key={r.key} className="bring-group-item">
              <label className="pick-head bring-item-head">
                <input
                  type="checkbox"
                  checked={r.checked}
                  disabled={used > 0}
                  onChange={(e) => onChange({ [r.key]: e.target.checked ? checkPatch() : { checked: false } })}
                />
                <ItemThumb kind="goods" url={r.photoUrl} />
                <span className="bring-item-name">
                  {r.name}
                  {used > 0 && <span className="muted bring-item-note">{num(used)}개 나가서 못 빼요</span>}
                </span>
              </label>
              {r.checked && splitPrice && (
                <div className="input-suffix bring-item-price">
                  <input
                    aria-label={`${r.name} 판매가`}
                    className="input num"
                    inputMode="numeric"
                    value={r.price}
                    onChange={(e) => onChange({ [r.key]: { price: e.target.value } })}
                  />
                  <span>원</span>
                </div>
              )}
              {r.checked && (
                <Stepper label={r.name} min={minOf(r)} value={r.brought} onChange={(brought) => onChange({ [r.key]: { brought } })} />
              )}
            </li>
          )
        })}
      </ul>

      {some && (
        <GiftPicks
          name={category}
          selfKeys={rows.map((r) => r.key)}
          gifts={groupGifts}
          targets={targets}
          addLabel={`사면 증정 붙이기 (${category} ${checked.length}종 모두에)`}
          onChange={(gifts) => patchEach(checked, () => ({ gifts }))}
        />
      )}

      {some && withSample && (
        <div className="pick-body">
          <span className="muted" style={{ fontSize: 13 }}>
            샘플 · 종류마다{!sameSample && ' (지금은 달라요)'}{' '}
            <span style={{ fontSize: 12 }}>· 전시용, 팔지 않고 내 재고에서 빠져요</span>
          </span>
          <Stepper
            label={`${category} 샘플 종류마다`}
            min={0}
            value={sameSample ? checked[0].sample : Math.max(...checked.map((r) => r.sample))}
            onChange={(sample) => patchEach(checked, () => ({ sample }))}
          />
        </div>
      )}
    </div>
  )
}
