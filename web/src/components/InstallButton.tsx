import { useEffect, useState } from 'react'
import { Icon } from './Icon'

// 크롬·엣지: beforeinstallprompt로 설치 창을 바로 띄워요.
// 아이폰·아이패드: 애플이 설치 창을 안 줘서, 같은 "앱으로 설치하기" 버튼을 누르면 "공유 → 홈 화면에 추가" 안내를 펼쳐요.
//   카카오톡·네이버·인스타그램 안 브라우저에서는 홈 화면에 추가가 안 돼서 사파리로 열라고 안내해요.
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

/** 아이폰에서 어떤 브라우저로 열었는지: 공유 버튼 자리가 달라요. */
type IosBrowser = 'safari' | 'chrome' | 'inApp'

function iosBrowser(): IosBrowser {
  const ua = navigator.userAgent
  if (/KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp/i.test(ua)) return 'inApp'
  if (/CriOS|EdgiOS|FxiOS|Whale/i.test(ua)) return 'chrome'
  return 'safari'
}

const isIpad = () => /iPad/.test(navigator.userAgent) || navigator.userAgent.includes('Macintosh')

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
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button
          type="button"
          className="btn btn-outline btn-block"
          aria-expanded={showIosHelp}
          onClick={() => setShowIosHelp((v) => !v)}
        >
          <Icon name="download" size={20} />
          앱으로 설치하기
        </button>
        {showIosHelp && <IosSteps browser={iosBrowser()} />}
      </div>
    )
  }

  return null
}

/** 아이폰 홈 화면에 추가하는 순서 */
function IosSteps({ browser }: { browser: IosBrowser }) {
  if (browser === 'inApp') {
    return (
      <div className="ios-steps">
        <p>카카오톡·네이버 같은 앱 안에서는 설치가 안 돼요.</p>
        <ol>
          <li>
            오른쪽 아래(또는 위) <strong>⋯</strong> 메뉴에서 <strong>Safari로 열기</strong>를 눌러요.
          </li>
          <li>사파리에서 sellery에 로그인하고, 나 화면에서 다시 앱으로 설치하기를 눌러요.</li>
        </ol>
      </div>
    )
  }

  const shareSpot = browser === 'chrome' ? '주소창 오른쪽' : isIpad() ? '화면 위' : '화면 아래'

  return (
    <div className="ios-steps">
      <ol>
        <li>
          {shareSpot} <strong>공유</strong> 버튼 <Icon name="share" size={18} />을 눌러요. 안 보이면{' '}
          <strong>⋯</strong> 버튼을 먼저 눌러요.
        </li>
        <li>
          목록을 내려서 <strong>홈 화면에 추가</strong> <Icon name="addSquare" size={18} />를 눌러요.
        </li>
        <li>
          오른쪽 위 <strong>추가</strong>를 누르면 홈 화면에 sellery가 생겨요.
        </li>
      </ol>
    </div>
  )
}
