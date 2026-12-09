import { useState } from 'react'

/**
 * 카톡 안 브라우저에서 열렸을 때 안내.
 * index.html이 같은 주소를 바깥 브라우저(사파리·크롬)로 다시 열어 줘요(kakaotalk://web/openExternal).
 * 안 열렸을 때를 위해 직접 여는 방법을 남기고, 열렸으면 카톡 안 창을 닫을 수 있게 해요.
 * 2026-12-10 사용자: "보통 링크를 카톡으로 전달해줄텐데 그럼 카톡에서 열잖아 그럼 안되니까"
 */
export function KakaoInAppNotice() {
  const [open, setOpen] = useState(() => /KAKAOTALK/i.test(navigator.userAgent))
  if (!open) return null

  return (
    <div className="banner banner-stack" role="status">
      <span>
        카톡 안에서는 앱 설치와 구글 로그인이 안 돼서 사파리·크롬으로 열었어요. 안 열렸으면 <strong>⋯</strong> 메뉴에서{' '}
        <strong>다른 브라우저로 열기</strong>(아이폰은 <strong>Safari로 열기</strong>)를 눌러 주세요.
      </span>
      <span style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
          여기서 계속
        </button>
        <a className="btn" href="kakaotalk://inappbrowser/close">
          이 창 닫기
        </a>
      </span>
    </div>
  )
}
