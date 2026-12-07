import { Icon } from '../../components/Icon'
import { Stepper } from '../../components/Stepper'
import type { GiftPick, PickRow } from './bring'

/**
 * 사면 증정: 이것이 1개 팔릴 때마다 같이 나가는 책·굿즈와 개수. 여러 개 붙일 수 있어요.
 * 책·굿즈 한 줄에도, 카테고리 묶음(엽서 4종 모두)에도 써요.
 */
export function GiftPicks({
  name,
  selfKeys,
  gifts,
  targets,
  addLabel = '사면 증정 붙이기',
  onChange,
}: {
  /** 읽어 주는 이름 (예: 바다, 엽서) */
  name: string
  /** 증정을 붙이는 줄들. 한 줄이면 그 줄을 '(같은 것)'으로 보여 줘요 */
  selfKeys: string[]
  gifts: GiftPick[]
  /** 증정으로 줄 수 있는 것: 체크한 줄 */
  targets: PickRow[]
  addLabel?: string
  onChange: (gifts: GiftPick[]) => void
}) {
  const checkedKeys = new Set(targets.map((t) => t.key))
  const self = new Set(selfKeys)
  // 빼 버린(체크 해제한) 것은 안 보여 주고 저장도 안 해요
  const shown = gifts.filter((g) => checkedKeys.has(g.target))
  const used = new Set(shown.map((g) => g.target))
  // 새로 붙일 때: 아직 안 붙인 것 중 굿즈 → 책 → 같은 것(1+1) 순서로
  const next =
    targets.find((t) => !used.has(t.key) && !self.has(t.key) && t.kind === 'goods') ??
    targets.find((t) => !used.has(t.key) && !self.has(t.key)) ??
    targets.find((t) => !used.has(t.key))

  // 엽서 '바다'처럼 이름만으론 헷갈려서 카테고리를 붙여요
  const label = (t: PickRow) => {
    const text = t.category ? `${t.category} · ${t.name}` : t.name
    return selfKeys.length === 1 && self.has(t.key) ? `${text} (같은 것)` : text
  }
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
              aria-label={`${name} 사면 증정할 것`}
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
            <Stepper label={`${name} 증정`} min={1} value={g.quantity} onChange={(quantity) => set(idx, { quantity })} />
            <button
              type="button"
              className="icon-btn gift-remove"
              aria-label={`${name} 증정 빼기`}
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
          + {shown.length > 0 ? '증정 더 붙이기' : addLabel}
        </button>
      )}
    </div>
  )
}
