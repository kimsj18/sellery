import { useEffect, useState } from 'react'
import { Icon } from './Icon'

// 크롬·엣지: beforeinstallprompt로 설치 창을 바로 띄워요.
// 아이폰·아이패드 사파리: 설치 창이 없어서 "공유 → 홈 화면에 추가" 안내를 보여 줘요.
// 이미 설치한 앱으로 열었으면 아무것도 안 보여요.

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// 설치 창 이벤트는 페이지가 열릴 때 한 번만 와요.
// 이 화면을 나중에 열어도 쓸 수 있게 앱이 시작할 때부터 받아 둬요.
let savedPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  savedPrompt = e as BeforeInstallPromptEvent
  notify()
})
window.addEventListener('appinstalled', () => {
  savedPrompt = null
  notify()
})

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIos(): boolean {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

export function InstallButton() {
  const [promptEvent, setPromptEvent] = useState(savedPrompt)
  const [installed, setInstalled] = useState(isStandalone)
  const [showIosHelp, setShowIosHelp] = useState(false)

  useEffect(() => {
    const update = () => {
      setPromptEvent(savedPrompt)
      if (!savedPrompt && isStandalone()) setInstalled(true)
    }
    listeners.add(update)
    return () => {
      listeners.delete(update)
    }
  }, [])

  if (installed) return null

  if (promptEvent) {
    return (
      <button
        type="button"
        className="btn btn-outline btn-block"
        onClick={async () => {
          await promptEvent.prompt()
          const { outcome } = await promptEvent.userChoice
          savedPrompt = null
          setPromptEvent(null)
          if (outcome === 'accepted') setInstalled(true)
        }}
      >
        <Icon name="download" size={20} />
        앱으로 설치하기
      </button>
    )
  }

  if (isIos()) {
    return (
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button
          type="button"
          className="btn btn-outline btn-block"
          aria-expanded={showIosHelp}
          onClick={() => setShowIosHelp((v) => !v)}
        >
          <Icon name="download" size={20} />
          홈 화면에 추가하는 방법
        </button>
        {showIosHelp && (
          <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.8 }}>
            <li>사파리 아래쪽(아이패드는 위쪽)의 공유 버튼을 눌러요.</li>
            <li>목록에서 "홈 화면에 추가"를 눌러요.</li>
            <li>오른쪽 위 "추가"를 누르면 홈 화면에 sellery가 생겨요.</li>
          </ol>
        )}
      </div>
    )
  }

  return null
}
