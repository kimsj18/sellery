import { useEffect, useState } from 'react'

/** 인터넷이 끊기면 맨 위에 안내를 띄워요. 장부 데이터는 기기에 저장하지 않아서 끊기면 못 불러와요. */
export function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  if (online) return null
  return (
    <div className="offline" role="alert">
      인터넷 연결이 끊겼어요. 연결되면 장부를 다시 불러와요.
    </div>
  )
}
