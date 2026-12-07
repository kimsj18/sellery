import type { BookSummary, DeliveryType } from '../../api/types'
import { Icon } from '../../components/Icon'
import { Stepper } from '../../components/Stepper'
import { num } from '../../lib/format'

export interface DeliveryItem {
  key: number
  bookId: number | null
  quantity: number
  /** 같이 보내는 샘플. "샘플도 보냄"을 켰을 때만 저장해요. */
  sampleQuantity: number
}

/** 입고하기 화면의 책 한 줄: 책 고르기 + 부수 (+ 샘플) */
export function ItemRow({
  item,
  books,
  takenIds,
  deliveryType,
  withSample,
  invalid = false,
  onChange,
  onRemove,
}: {
  item: DeliveryItem
  books: BookSummary[]
  /** 다른 줄에서 이미 고른 책 (같은 책을 두 번 못 고르게) */
  takenIds: Set<number>
  deliveryType: DeliveryType
  /** 샘플 칸을 보여 줄지 (입고 + "샘플도 보냄") */
  withSample: boolean
  /** 책을 안 골라서 저장이 막혔을 때 */
  invalid?: boolean
  onChange: (item: DeliveryItem) => void
  onRemove?: () => void
}) {
  const book = books.find((b) => b.bookId === item.bookId) ?? null
  const sending = item.quantity + (withSample ? item.sampleQuantity : 0)
  const over = deliveryType === 'IN' && book !== null && sending > book.stock
  const selectId = `item-${item.key}`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 0', borderBottom: '1px dashed var(--line)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <label htmlFor={selectId} className="sr-only">
          책
        </label>
        <select
          id={selectId}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${selectId}-error` : undefined}
          className={`input book-title${invalid ? ' invalid' : ''}`}
          style={{ flex: 1, minWidth: 0 }}
          value={item.bookId ?? ''}
          onChange={(e) => onChange({ ...item, bookId: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="" disabled>
            책을 골라요
          </option>
          {books
            .filter((b) => b.bookId === item.bookId || !takenIds.has(b.bookId))
            .map((b) => (
              <option key={b.bookId} value={b.bookId}>
                {b.title}
              </option>
            ))}
        </select>
        {onRemove && (
          <button type="button" className="icon-btn" aria-label="이 줄 빼기" onClick={onRemove}>
            <Icon name="close" size={20} />
          </button>
        )}
      </div>
      {invalid && (
        <span id={`${selectId}-error`} className="field-error">
          {deliveryType === 'IN' ? '보낼 책을 골라 주세요' : '돌려받은 책을 골라 주세요'}
        </span>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 13 }} className={over ? 'warn-text' : 'muted'}>
          {book && deliveryType === 'IN' && (over ? `내 재고(${num(book.stock)}부)보다 많아요` : `내 재고 ${num(book.stock)}부`)}
        </span>
        <Stepper label={book?.title ?? '책'} value={item.quantity} onChange={(quantity) => onChange({ ...item, quantity })} />
      </div>
      {withSample && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span className="muted" style={{ fontSize: 13 }}>
            샘플 <span style={{ fontSize: 12 }}>· 팔지 않고 보내는 것</span>
          </span>
          <Stepper
            label={`${book?.title ?? '책'} 샘플`}
            min={0}
            value={item.sampleQuantity}
            onChange={(sampleQuantity) => onChange({ ...item, sampleQuantity })}
          />
        </div>
      )}
    </div>
  )
}
