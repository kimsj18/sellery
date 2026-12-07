import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { updateMyBgColor } from '../../api/auth'
import { toAppError } from '../../api/errors'
import type { Profile } from '../../api/types'
import { Icon } from '../../components/Icon'
import { queryKeys } from '../../lib/queryKeys'
import { applyBackground, BACKGROUNDS, DEFAULT_BACKGROUND, findBackground, previewColors, type Background } from '../../lib/theme'
import { useAuth } from '../auth/useAuth'

/**
 * 나 (/me) 배경색 고르기. 색마다 sellery 화면을 작게 그려 보여 주고(미리보기 카드), 누르면 바로 바뀌어요.
 * 계정에 저장돼서 다른 기기도 같이 바뀌어요. 폰에서는 옆으로 밀어서 봐요.
 * 2026-12-07 사용자: "배경색 바꾸는게 너무 구진대.. 요즘 어떻게 변경하게하는지 찾아보고 적용해"
 *  → 색 동그라미 대신 GitHub·Linear 같은 "앱 미리보기 카드" 방식
 * 2026-12-07 사용자: "흰색 검은색이 없어서" → 흰색·검은색 추가 (검은색은 화면 전체가 어두워져요)
 */
export function BackgroundPicker() {
  const { session, profile } = useAuth()
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: (key: string) => updateMyBgColor(profile!.userId, key === DEFAULT_BACKGROUND ? null : key),
    onMutate: (key) => applyBackground(key),
    onSuccess: (_, key) =>
      queryClient.setQueryData<Profile>(queryKeys.me(session?.user.id), (old) =>
        old ? { ...old, bgColor: key === DEFAULT_BACKGROUND ? null : key } : old,
      ),
    // 저장을 못 하면 원래 색으로 돌려요.
    onError: () => applyBackground(profile?.bgColor),
  })
  const current = findBackground(save.isPending && save.variables ? save.variables : profile?.bgColor)

  // 고른 색이 뒤쪽에 있으면 처음 열 때 그 카드가 보이게 옆으로 밀어 둬요.
  const rowRef = useRef<HTMLDivElement>(null)
  const hasProfile = !!profile
  useLayoutEffect(() => {
    const row = rowRef.current
    const picked = row?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (row && picked && row.scrollWidth > row.clientWidth) {
      row.scrollLeft = picked.offsetLeft - (row.clientWidth - picked.offsetWidth) / 2
    }
  }, [hasProfile])

  return (
    <section className="card form" aria-labelledby="bg-title">
      <div className="section-head">
        <h2 id="bg-title" className="section-title">
          배경색
        </h2>
        <span className="muted" style={{ fontSize: 13 }}>
          {current.name}
        </span>
      </div>

      <div ref={rowRef} className="theme-row" role="radiogroup" aria-labelledby="bg-title">
        {BACKGROUNDS.map((bg) => {
          const checked = bg.key === current.key
          return (
            <button
              key={bg.key}
              type="button"
              role="radio"
              aria-checked={checked}
              className="theme-option"
              disabled={!profile}
              onClick={() => !checked && save.mutate(bg.key)}
            >
              <ThemePreview bg={bg} />
              <span className="theme-name">{bg.name}</span>
              {checked && (
                <span className="theme-check" aria-hidden="true">
                  <Icon name="check" size={14} strokeWidth={3} />
                </span>
              )}
            </button>
          )
        })}
      </div>

      {save.error && (
        <p className="form-error" role="alert">
          {toAppError(save.error).message}
        </p>
      )}
    </section>
  )
}

/** sellery 화면을 작게: 바탕 위에 책 카드, 아래 메뉴. 지금 화면 색과 상관없이 그 색으로 칠해요. */
function ThemePreview({ bg }: { bg: Background }) {
  const c = previewColors(bg)
  const colors = {
    '--tp-paper': c.paper,
    '--tp-line': c.line,
    '--tp-card': c.card,
    '--tp-ink': c.ink,
    '--tp-muted': c.muted,
    '--tp-brand': c.brand,
  } as CSSProperties
  return (
    <span className="theme-preview" style={colors} aria-hidden="true">
      <span className="tp-head" />
      <span className="tp-card">
        <span className="tp-meta" />
        <span className="tp-title" />
        <span className="tp-stats">
          <i />
          <i />
          <i />
        </span>
      </span>
      <span className="tp-card tp-card-short">
        <span className="tp-meta" />
        <span className="tp-title" />
      </span>
      <span className="tp-nav">
        <i className="on" />
        <i />
        <i />
        <i />
      </span>
    </span>
  )
}
