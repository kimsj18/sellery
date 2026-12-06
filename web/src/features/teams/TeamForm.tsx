import { useState, type FormEvent } from 'react'
import { toAppError } from '../../api/errors'
import type { Team } from '../../api/types'
import { Field } from '../../components/Field'
import { textOrNull } from '../../lib/format'
import { useCreateTeam, useUpdateTeam } from './hooks'

/** 팀 만들기와 팀 이름·메모 고치기. team이 있으면 고치기예요. 저장하면 팀 ID를 넘겨줘요. */
export function TeamForm({
  team,
  onSaved,
  onCancel,
}: {
  team?: Team
  onSaved: (teamId: number) => void
  onCancel: () => void
}) {
  const createTeam = useCreateTeam()
  const updateTeam = useUpdateTeam()
  const [name, setName] = useState(team?.name ?? '')
  const [memo, setMemo] = useState(team?.memo ?? '')
  const [error, setError] = useState<string | null>(null)
  const saving = createTeam.isPending || updateTeam.isPending

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!name.trim()) return setError('팀 이름을 적어 주세요.')
    const input = { name: name.trim(), memo: textOrNull(memo) }
    try {
      if (team) {
        await updateTeam.mutateAsync({ teamId: team.teamId, input })
        onSaved(team.teamId)
      } else {
        onSaved(await createTeam.mutateAsync(input))
      }
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <form className="card form" onSubmit={onSubmit}>
      <h2 className="section-title">{team ? '팀 이름 고치기' : '새 팀'}</h2>
      <Field label="팀 이름" required hint="페어 부스 이름으로도 써요">
        {(id) => <input id={id} className="input" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />}
      </Field>
      <Field label="메모">
        {(id) => (
          <input
            id={id}
            className="input"
            placeholder="같이 나가는 페어, 연락 방법 등"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
        )}
      </Field>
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
          {saving ? '저장하는 중…' : team ? '저장' : '팀 만들기'}
        </button>
      </div>
    </form>
  )
}
