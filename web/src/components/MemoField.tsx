import { useLayoutEffect, useRef } from 'react'

/**
 * 여러 줄 메모. 쓰는 만큼 칸이 늘어나요(너무 길면 그 안에서 스크롤).
 * 2026-12-07 사용자: "메모에 쓸게 많은데 지금 너무 짧음"
 */
export function MemoField({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  // 글을 바꿀 때마다 높이를 내용에 맞춰요. (CSS field-sizing은 아직 아이폰 사파리에서 안 돼요)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [value])

  return (
    <textarea
      ref={ref}
      id={id}
      className="input memo-input"
      rows={3}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

/** 메모 보여 주기. 줄바꿈을 그대로 살려요. */
export function MemoText({ text }: { text: string }) {
  return <p className="memo-text">{text}</p>
}
