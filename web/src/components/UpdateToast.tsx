import { useRegisterSW } from 'virtual:pwa-register/react'

/** 새 버전을 배포하면 "새 버전이 있어요"를 띄워요. 사용자가 누를 때만 바꿔요(입력 중인 내용 보호). */
export function UpdateToast() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // 앱을 오래 켜 두어도 한 시간마다 새 버전을 확인해요.
      if (registration) setInterval(() => registration.update(), 60 * 60 * 1000)
    },
  })

  if (!needRefresh) return null

  return (
    <div className="banner" role="status">
      <span>새 버전이 있어요.</span>
      <span style={{ display: 'flex', gap: 6 }}>
        <button type="button" className="btn btn-ghost" style={{ color: '#fff' }} onClick={() => setNeedRefresh(false)}>
          나중에
        </button>
        <button type="button" className="btn" onClick={() => updateServiceWorker(true)}>
          새로고침
        </button>
      </span>
    </div>
  )
}
