import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useState, type FormEvent } from 'react'
import { updateMyNickname } from '../../api/auth'
import { toAppError } from '../../api/errors'
import type { LoginProvider, Profile } from '../../api/types'
import { queryKeys } from '../../lib/queryKeys'
import { useAuth } from '../auth/useAuth'

const PROVIDER_LABEL: Record<LoginProvider, string | null> = {
  email: null,
  kakao: '카카오로 로그인',
  google: 'Google로 로그인',
}

/** 닉네임 길이 (DB 칸은 50자지만 화면에서 보기 좋게) */
const MAX = 20

/**
 * 나 (/me) 맨 위: 닉네임(작가명)과 로그인 계정. [수정]으로 닉네임을 바꿔요.
 * 카카오·구글 가입은 그 계정 이름(실명)이 처음 닉네임이라, 작가명으로 바꿀 수 있게 했어요.
 * 2026-12-09 사용자: "닉네임 설정해서 이름대신 닉네임 쓸수있게 (작가명)"
 */
export function NicknameCard() {
  const { session, profile } = useAuth()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const inputId = useId()
  const hintId = useId()
  const account = profile ? [profile.email, PROVIDER_LABEL[profile.provider]].filter(Boolean).join(' · ') : ''

  const save = useMutation({
    mutationFn: (nickname: string) => updateMyNickname(profile!.userId, nickname),
    onSuccess: (_, nickname) => {
      queryClient.setQueryData<Profile>(queryKeys.me(session?.user.id), (old) => (old ? { ...old, nickname } : old))
      setEditing(false)
      // 팀원 목록, 페어의 책·굿즈 주인, 판매 기록에 닉네임이 나와요.
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.teamEach }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fairEach }),
      ])
    },
  })

  function start() {
    setValue(profile?.nickname ?? '')
    setError(null)
    save.reset()
    setEditing(true)
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const nickname = value.trim()
    if (!nickname) return setError('닉네임을 적어 주세요.')
    if (nickname === profile?.nickname) return setEditing(false)
    setError(null)
    save.mutate(nickname)
  }

  const shownError = error ?? (save.error ? toAppError(save.error).message : null)

  if (!editing) {
    return (
      <section className="card nickname-card">
        <div className="nickname-head">
          <span className="muted" style={{ fontSize: 13 }}>
            닉네임 (작가명)
          </span>
          <button type="button" className="btn btn-ghost nickname-edit" onClick={start} disabled={!profile}>
            수정
          </button>
        </div>
        <span className="nickname-name">{profile?.nickname ?? '…'}</span>
        <span className="muted" style={{ fontSize: 14 }}>
          {account}
        </span>
      </section>
    )
  }

  return (
    <form className="card form" onSubmit={onSubmit} aria-label="닉네임 수정">
      <div className="field">
        <label htmlFor={inputId}>닉네임 (작가명)</label>
        <input
          id={inputId}
          className="input"
          autoFocus
          autoComplete="nickname"
          maxLength={MAX}
          aria-describedby={hintId}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <span id={hintId} className="hint">
          팀원 화면, 페어 판매 기록, 팀 초대에 이 이름이 보여요. {MAX}자까지 돼요.
        </span>
      </div>
      {shownError && (
        <p className="form-error" role="alert">
          {shownError}
        </p>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setEditing(false)}>
          취소
        </button>
        <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={save.isPending}>
          {save.isPending ? '저장하는 중…' : '저장'}
        </button>
      </div>
    </form>
  )
}
