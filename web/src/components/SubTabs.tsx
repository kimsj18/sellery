import { NavLink } from 'react-router'

export interface SubTab {
  to: string
  label: string
  /** 탭 옆 개수 (예: 책 3) */
  count?: number
  /** 빨간 숫자 (예: 받은 초대) */
  alert?: number
}

/** 메뉴 안의 탭 (디자인 가안 A의 폴더 탭). 탭마다 화면 주소가 달라요. */
export function SubTabs({ label, tabs }: { label: string; tabs: SubTab[] }) {
  return (
    <nav className="subtabs" aria-label={label}>
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end className={({ isActive }) => (isActive ? 'active' : undefined)}>
          {tab.label}
          {tab.count !== undefined && <span className="num subtab-count">{tab.count}</span>}
          {!!tab.alert && (
            <span className="nav-badge subtab-alert">
              {tab.alert}
              <span className="sr-only">개 새로</span>
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
