import { NavLink, Outlet } from 'react-router'
import { Icon, type IconName } from '../components/Icon'
import { CeleryMark, Wordmark } from '../components/Logo'

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/books', label: '내 책', icon: 'book' },
  { to: '/deliveries', label: '입고', icon: 'box' },
  { to: '/shops', label: '서점', icon: 'shop' },
  { to: '/me', label: '나', icon: 'person' },
]

/** 로그인한 뒤의 화면 틀. 폰은 아래 탭, 노트북(900px 이상)은 왼쪽 메뉴 */
export function AppLayout() {
  return (
    <div className="app">
      <nav className="nav" aria-label="메뉴">
        <div className="nav-brand" style={{ alignItems: 'center', gap: 8 }}>
          <CeleryMark size={30} />
          <Wordmark size={24} />
        </div>
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
            <Icon name={tab.icon} />
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
