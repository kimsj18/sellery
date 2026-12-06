import logoUrl from '../assets/logo-sellery.webp'

/** 로고 그림의 가로:세로 (640 × 277) */
const RATIO = 640 / 277

/**
 * sellery 로고 (ll이 셀러리 줄기인 글자 로고).
 * 2026-12-07 사용자가 준 그림(셀러리로고.png)을 잘라 줄였어요. 앱 아이콘(public/)은 아직 예전 셀러리 그림이에요.
 */
export function Logo({ height = 40 }: { height?: number }) {
  return <img className="logo" src={logoUrl} alt="sellery" height={height} width={Math.round(height * RATIO)} />
}
