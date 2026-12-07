import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState, type ReactNode } from 'react'
import { Icon } from './Icon'

export interface ReorderItem {
  id: number
  title: string
  sub?: string
  /** 표지·사진 작은 그림 */
  thumb?: ReactNode
}

/**
 * 순서 바꾸기: 줄 오른쪽 손잡이를 잡고 위아래로 끌어요. [완료]를 누르면 한 번에 저장해요.
 * 손잡이에서만 끌려서, 다른 곳을 밀면 화면이 그대로 스크롤돼요. 키보드는 손잡이에서 스페이스 → 화살표 → 스페이스.
 * 2026-12-07 사용자: "책 굿즈 서점 등등 순서변경 되게해야함" → 끌어서 옮기기(@dnd-kit)
 */
export function ReorderList({
  items,
  saving,
  error,
  onSave,
  onCancel,
}: {
  items: ReorderItem[]
  saving: boolean
  error: string | null
  onSave: (ids: number[]) => void
  onCancel: () => void
}) {
  const [order, setOrder] = useState(() => items.map((item) => item.id))
  const byId = new Map(items.map((item) => [item.id, item]))
  const changed = order.some((id, i) => id !== items[i]?.id)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const titleOf = (id: UniqueIdentifier) => byId.get(Number(id))?.title ?? ''
  const placeOf = (id: UniqueIdentifier) => order.indexOf(Number(id)) + 1
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${titleOf(active.id)}, 잡았어요. 지금 ${placeOf(active.id)}번째예요.`,
    onDragOver: ({ over }) => (over ? `${placeOf(over.id)}번째 자리` : ''),
    onDragEnd: ({ active, over }) => (over ? `${titleOf(active.id)}, ${placeOf(over.id)}번째에 놓았어요.` : ''),
    onDragCancel: ({ active }) => `${titleOf(active.id)}, 옮기기를 그만뒀어요.`,
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    setOrder((ids) => arrayMove(ids, ids.indexOf(Number(active.id)), ids.indexOf(Number(over.id))))
  }

  return (
    <section className="form" aria-label="순서 바꾸기">
      <p className="info-box">
        오른쪽 <Icon name="grip" size={14} strokeWidth={3} /> 손잡이를 잡고 위아래로 끌어요. 다 옮기면 완료를 눌러요.
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: '스페이스를 누르면 잡고, 위아래 화살표로 옮기고, 스페이스로 놓아요. Esc는 취소예요.' },
        }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol className="reorder-list">
            {order.map((id, i) => {
              const item = byId.get(id)
              return item ? <ReorderRow key={id} item={item} place={i + 1} disabled={saving} /> : null
            })}
          </ol>
        </SortableContext>
      </DndContext>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="reorder-actions">
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={saving}>
          취소
        </button>
        <button type="button" className="btn btn-primary" onClick={() => (changed ? onSave(order) : onCancel())} disabled={saving}>
          {saving ? '저장하는 중…' : '완료'}
        </button>
      </div>
    </section>
  )
}

function ReorderRow({ item, place, disabled }: { item: ReorderItem; place: number; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled,
  })

  return (
    <li
      ref={setNodeRef}
      className={`reorder-row${isDragging ? ' dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <span className="reorder-place num">{place}</span>
      {item.thumb}
      <span className="reorder-text">
        <span className="book-title">{item.title}</span>
        {item.sub && <span className="muted">{item.sub}</span>}
      </span>
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="reorder-handle"
        {...attributes}
        {...listeners}
        aria-label={`${item.title} 옮기기, 지금 ${place}번째`}
      >
        <Icon name="grip" size={22} strokeWidth={3} />
      </button>
    </li>
  )
}
