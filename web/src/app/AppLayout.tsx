import { NavLink, Outlet, useLocation } from 'react-router'
import { Icon, type IconName } from '../components/Icon'
import { CeleryMark, Wordmark } from '../components/Logo'
import { useReceivedInvites } from '../features/teams/hooks'

/**
 * 메뉴 4개. also는 이 메뉴 안에 묶인 다른 화면이에요(메뉴 안의 탭은 app/SectionTabs.tsx).
 * 2026-12-07 사용자 결정: 7개(내 책·굿즈·입고·서점·페어·팀·나)는 너무 많아서 묶었어요.
 */
const TABS: { to: string; label: string; icon: IconName; also: string[] }[] = [
  { to: '/books', label: '내 책', icon: 'book', also: ['/goods'] },
  { to: '/deliveries', label: '입고', icon: 'box', also: ['/shops'] },
  { to: '/fairs', label: '페어', icon: 'fair', also: ['/teams'] },
  { to: '/me', label: '나', icon: 'person', also: [] },
]

/** 로그인한 뒤의 화면 틀. 폰은 아래 탭, 노트북(900px 이상)은 왼쪽 메뉴 */
export function AppLayout() {
  const { pathname } = useLocation()
  // 받은 팀 초대 수는 페어 메뉴 옆에 보여 줘요. (팀은 페어 메뉴 안에 있어요)
  const { data: invites } = useReceivedInvites()
  const inviteCount = invites?.length ?? 0

  return (
    <div className="app">
      <nav className="nav" aria-label="메뉴">
        <div className="nav-brand" style={{ alignItems: 'center', gap: 8 }}>
          <CeleryMark size={30} />
          <Wordmark size={24} />
        </div>
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              isActive || tab.also.some((path) => pathname.startsWith(path)) ? 'active' : undefined
            }
          >
            <Icon name={tab.icon} />
            {tab.label}
            {tab.to === '/fairs' && inviteCount > 0 && (
              <span className="nav-badge">
                {inviteCount}
                <span className="sr-only">개 초대 받음</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
