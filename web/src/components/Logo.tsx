/** 셀러리 아이콘 (public/logo.svg와 같은 그림) */
export function CeleryMark({ size = 40 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 100 100" fill="none">
      <path
        d="M34 92 Q20 62 9 31.5 Q22 31 33 39 Q38 44 40 50 Q38 25 40 12 Q42 8 46 9 Q51 11 53 18 Q56 28 59 44 Q66 30 76 25 Q83 22 89 23.5 Q80 48 59 92 Z"
        fill="var(--leaf)"
        stroke="var(--brand)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M21 42 Q30 64 42 88 M48 23 Q47 55 47 88 M75 36 Q64 60 54 87"
        stroke="var(--brand)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** "sellery." 글자 로고 */
export function Wordmark({ size = 28 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      sellery.
    </span>
  )
}
