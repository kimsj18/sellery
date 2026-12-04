import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from './Icon'

/** 페이지 제목. back이 있으면 왼쪽에 뒤로 가기 버튼 (앱으로 설치하면 브라우저 뒤로 버튼이 없어서 필요해요) */
export function PageHeader({ title, back, action }: { title: string; back?: string; action?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="page-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {back && (
          <button
            type="button"
            className="icon-btn back"
            aria-label="뒤로"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(back))}
          >
            <Icon name="back" strokeWidth={2} />
          </button>
        )}
        <h1>{title}</h1>
      </div>
      {action}
    </header>
  )
}
