import type { ViewMode } from '../lib/useViewMode'
import { Icon } from './Icon'

/** 목록 위 도구 줄: 왼쪽 [순서 바꾸기], 오른쪽 [갤러리 | 리스트] */
export function ListTools({
  onReorder,
  view,
  onView,
}: {
  /** 없으면 순서 바꾸기 버튼을 숨겨요 (2개 미만일 때) */
  onReorder?: () => void
  view?: ViewMode
  onView?: (view: ViewMode) => void
}) {
  return (
    <div className="list-tools">
      {onReorder && (
        <button type="button" className="btn btn-ghost list-tools-btn" onClick={onReorder}>
          <Icon name="grip" size={16} strokeWidth={3} />
          순서 바꾸기
        </button>
      )}
      {view && onView && (
        <div className="view-toggle" role="group" aria-label="보는 방법">
          <button type="button" aria-pressed={view === 'gallery'} aria-label="갤러리로 보기" title="갤러리" onClick={() => onView('gallery')}>
            <Icon name="grid" size={18} />
          </button>
          <button type="button" aria-pressed={view === 'list'} aria-label="리스트로 보기" title="리스트" onClick={() => onView('list')}>
            <Icon name="list" size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
