import { useState } from 'react'

export type ViewMode = 'gallery' | 'list'

/**
 * 갤러리/리스트 보기. 기기마다 따로 기억해요(폰은 갤러리, 컴퓨터는 리스트처럼 쓸 수 있게).
 * 2026-12-07 사용자: "보는 방법 갤러리,리스트 보기 선택해서 할수있게"
 * 2026-12-08 판매 화면(fair-sell)에도 추가
 */
export function useViewMode(list: 'books' | 'goods' | 'fair-sell', initial: ViewMode) {
  const storageKey = `sellery.view.${list}`
  const [mode, setMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      return saved === 'gallery' || saved === 'list' ? saved : initial
    } catch {
      return initial
    }
  })

  function change(next: ViewMode) {
    setMode(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // 기억을 못 해도 지금 화면은 바뀌어요.
    }
  }

  return [mode, change] as const
}
