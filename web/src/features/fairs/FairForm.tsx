import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Fair, PaymentMethod } from '../../api/types'
import { DateRangeCalendar } from '../../components/DateRangeCalendar'
import { Field } from '../../components/Field'
import { PageHeader } from '../../components/PageHeader'
import { PAYMENT_LABEL, textOrNull } from '../../lib/format'
import { useTeams } from '../teams/hooks'
import { useCreateFair, useUpdateFair } from './hooks'

/** 혼자 나가는 페어를 고르는 값 */
const SOLO = 'solo'

const PAYMENT_METHODS = Object.keys(PAYMENT_LABEL) as PaymentMethod[]

/** 페어 만들기 화면 (/fairs/new) */
export function NewFairPage() {
  const navigate = useNavigate()
  return (
    <div className="page">
      <PageHeader title="페어 만들기" back="/fairs" />
      <FairForm onSaved={(fairId) => navigate(`/fairs/${fairId}`, { replace: true })} onCancel={() => navigate('/fairs')} />
    </div>
  )
}

/** 페어 만들기·고치기. fair가 있으면 고치기예요(누구랑 나가는지는 바꾸지 않아요). */
export function FairForm({
  fair,
  onSaved,
  onCancel,
}: {
  fair?: Fair
  onSaved: (fairId: number) => void
  onCancel: () => void
}) {
  const { data: teams } = useTeams()
  const createFair = useCreateFair()
  const updateFair = useUpdateFair()
  const [name, setName] = useState(fair?.name ?? '')
  const datesLabelId = useId()
  // 새 페어는 비워 두고 달력에서 시작·끝을 차례로 눌러요. 고칠 땐 하루짜리도 끝(= 시작)까지 골라 둔 상태예요.
  const [startOn, setStartOn] = useState(fair?.startOn ?? '')
  const [endOn, setEndOn] = useState(fair ? (fair.endOn ?? fair.startOn) : '')
  const [place, setPlace] = useState(fair?.place ?? '')
  const [owner, setOwner] = useState(SOLO)
  // 새 페어는 현금을 골라 둬요. 판매 등록할 때 이 중에서 골라요.
  const [payments, setPayments] = useState<PaymentMethod[]>(fair?.paymentMethods ?? ['CASH'])
  const [error, setError] = useState<string | null>(null)
  const saving = createFair.isPending || updateFair.isPending

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!name.trim()) return setError('페어 이름을 적어 주세요.')
    if (!startOn) return setError('페어 날짜를 골라 주세요.')
    if (!endOn) return setError('끝나는 날을 골라 주세요. 하루짜리면 같은 날을 한 번 더 눌러요.')

    const input = {
      name: name.trim(),
      startOn,
      endOn: endOn !== startOn ? endOn : null,
      place: textOrNull(place),
      // 늘 같은 순서로 저장해요
      paymentMethods: PAYMENT_METHODS.filter((m) => payments.includes(m)),
    }
    try {
      if (fair) {
        await updateFair.mutateAsync({ fairId: fair.fairId, input })
        onSaved(fair.fairId)
      } else {
        onSaved(await createFair.mutateAsync({ ...input, teamId: owner === SOLO ? null : Number(owner) }))
      }
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <form className="card form" onSubmit={onSubmit}>
      {fair && <h2 className="section-title">페어 수정</h2>}
      <Field label="페어 이름" required>
        {(id) => (
          <input
            id={id}
            className="input"
            required
            maxLength={100}
            placeholder="언리미티드 에디션, 퍼블리셔스 테이블 등"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
      <div className="field">
        <span id={datesLabelId} className="label">
          페어 날짜
          <span className="required" aria-hidden="true">
            *
          </span>
        </span>
        <DateRangeCalendar
          labelledBy={datesLabelId}
          start={startOn}
          end={endOn}
          onChange={(start, end) => {
            setStartOn(start)
            setEndOn(end)
          }}
        />
      </div>
      <Field label="장소">
        {(id) => <input id={id} className="input" maxLength={200} value={place} onChange={(e) => setPlace(e.target.value)} />}
      </Field>
      <div className="field">
        <span id="payment-label" className="label">
          결제 방법
        </span>
        <div role="group" aria-labelledby="payment-label" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {PAYMENT_METHODS.map((m) => (
            <label key={m} className="check-pill">
              <input
                type="checkbox"
                checked={payments.includes(m)}
                onChange={(e) => setPayments((list) => (e.target.checked ? [...list, m] : list.filter((v) => v !== m)))}
              />
              {PAYMENT_LABEL[m]}
            </label>
          ))}
        </div>
        <span className="hint">이 페어에서 받는 것만 골라요. 판매 등록할 때 이 중에서 골라요.</span>
      </div>
      {!fair && (
        <Field label="누구랑" hint="팀으로 나가면 팀원 모두가 이 페어를 보고, 각자 책·굿즈를 넣어요. 만든 뒤에는 바꿀 수 없어요.">
          {(id) => (
            <select id={id} className="input" value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value={SOLO}>혼자</option>
              {teams?.map((t) => (
                <option key={t.teamId} value={t.teamId}>
                  {t.name} (팀원 {t.memberCount}명)
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={onCancel}>
          취소
        </button>
        <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
          {saving ? '저장하는 중…' : fair ? '저장' : '페어 만들기'}
        </button>
      </div>
    </form>
  )
}
