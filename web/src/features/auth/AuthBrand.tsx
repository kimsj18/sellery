import { CeleryMark, Wordmark } from '../../components/Logo'

/** 로그인·가입 화면 위쪽 로고와 문구 */
export function AuthBrand() {
  return (
    <div className="brand">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <CeleryMark size={44} />
        <Wordmark size={40} />
      </div>
      <p style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.35, color: 'var(--brand)', marginTop: 8 }}>
        창작은 자유롭게,
        <br />
        관리는 가볍게.
      </p>
      <p className="muted" style={{ fontSize: 14 }}>
        만들고 파는 사람들을 위한 셀러리.
      </p>
    </div>
  )
}
