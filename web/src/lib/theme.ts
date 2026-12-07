/**
 * 배경색. 정해 둔 색 중에서 골라요. 바탕(--paper)과 거기에 맞춘 선·선택 칸 색을 같이 바꿔요.
 * 검은색만은 카드·글씨·버튼까지 어둡게 바꿔요(html data-theme="dark", 색은 tokens.css).
 * 2026-12-07 사용자: "배경색은 사용자가 바꿀수있게 하자" → 계정에 저장(users.bg_color), 정해 둔 색 중에서.
 * 2026-12-07 사용자: "흰색 검은색이 없어서" → 흰색·검은색 추가
 */
export interface Background {
  key: string
  name: string
  /** 바탕 */
  paper: string
  /** 선택된 칸 바탕 (--leaf-soft) */
  soft: string
  line: string
  lineStrong: string
  /** 검은색처럼 화면 전체를 어둡게 바꾸는 색 */
  dark?: boolean
}

export const BACKGROUNDS: Background[] = [
  { key: 'celery', name: '셀러리', paper: '#e8efda', soft: '#dce6c8', line: '#cfd8c2', lineStrong: '#b9c4aa' },
  { key: 'white', name: '흰색', paper: '#ffffff', soft: '#eef1e8', line: '#e1e5da', lineStrong: '#c9cfc0' },
  { key: 'black', name: '검은색', paper: '#121311', soft: '#2a2e26', line: '#2f322d', lineStrong: '#474b44', dark: true },
  { key: 'ivory', name: '아이보리', paper: '#f1ede3', soft: '#e5dfd0', line: '#dbd4c4', lineStrong: '#c6bda9' },
  { key: 'stone', name: '회색', paper: '#e9e9e5', soft: '#dcdcd6', line: '#d2d2cb', lineStrong: '#bbbbb2' },
  { key: 'sky', name: '하늘', paper: '#e3ebef', soft: '#d3e0e7', line: '#c8d6dd', lineStrong: '#afc1ca' },
  { key: 'mint', name: '민트', paper: '#e0eee7', soft: '#cfe3d9', line: '#c4d9ce', lineStrong: '#a9c5b7' },
  { key: 'lavender', name: '라벤더', paper: '#ebe8f1', soft: '#ddd8e8', line: '#d4cee0', lineStrong: '#bdb4cd' },
  { key: 'blush', name: '분홍', paper: '#f3e7e4', soft: '#ead8d3', line: '#e0cdc8', lineStrong: '#cbb3ac' },
  { key: 'apricot', name: '살구', paper: '#f5eadb', soft: '#ecdcc5', line: '#e2d3bb', lineStrong: '#cdb999' },
]

/** 기본색(셀러리). 계정에는 null로 저장해요. */
export const DEFAULT_BACKGROUND = BACKGROUNDS[0].key

/** index.html의 첫 화면 스크립트도 이 이름으로 읽어요. */
const STORAGE_KEY = 'sellery.bg'

export function findBackground(key: string | null | undefined): Background {
  return BACKGROUNDS.find((b) => b.key === key) ?? BACKGROUNDS[0]
}

/** 화면 색을 바로 바꾸고, 다음에 켤 때 먼저 칠하려고 이 기기에도 기억해요. */
export function applyBackground(key: string | null | undefined) {
  const bg = findBackground(key)
  const root = document.documentElement
  if (bg.dark) root.dataset.theme = 'dark'
  else delete root.dataset.theme
  root.style.setProperty('--paper', bg.paper)
  root.style.setProperty('--leaf-soft', bg.soft)
  root.style.setProperty('--line', bg.line)
  root.style.setProperty('--line-strong', bg.lineStrong)
  // 폰 위쪽 상태바 색
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg.paper)
  try {
    localStorage.setItem(STORAGE_KEY, bg.key)
  } catch {
    // 저장을 못 해도(사생활 보호 모드 등) 화면은 바뀌어요.
  }
}

/** 앱을 켤 때: 계정 정보를 받기 전에 지난번 색을 먼저 칠해요. 기본색이 번쩍이지 않게요. */
export function applySavedBackground() {
  let key: string | null = null
  try {
    key = localStorage.getItem(STORAGE_KEY)
  } catch {
    // 읽지 못하면 기본색
  }
  applyBackground(key)
}

/** 미리보기 카드에 칠할 색. 검은색이면 카드·글씨도 어두운 쪽 색으로 */
export function previewColors(bg: Background) {
  return bg.dark
    ? { paper: bg.paper, line: bg.line, card: '#1c1e1b', ink: '#eceee8', muted: '#a4ab9d', brand: '#b3ca88' }
    : { paper: bg.paper, line: bg.line, card: '#fafbf6', ink: '#233021', muted: '#5e6b57', brand: '#354d33' }
}
