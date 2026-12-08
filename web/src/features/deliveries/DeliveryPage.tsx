import { Link, useParams } from 'react-router'
import { toAppError } from '../../api/errors'
import type { Delivery } from '../../api/types'
import { MemoText } from '../../components/MemoField'
import { PageHeader } from '../../components/PageHeader'
import { DEAL_LABEL, DELIVERY_LABEL, dateDot, dateLabel, num, won } from '../../lib/format'
import { useDelivery } from './hooks'

/**
 * 입고 한 건 보기 (/deliveries/:deliveryId). 고치기는 오른쪽 위 버튼으로.
 * 2026-12-07 사용자: "눌러 들어가면 정보를 보는거지 바로 수정할수있게 뜸"
 */
export function DeliveryPage() {
  const { deliveryId } = useParams()
  const { data: delivery, error } = useDelivery(Number(deliveryId))

  if (!delivery) {
    return (
      <div className="page">
        <PageHeader title="입고 기록" back="/deliveries" />
        {error ? (
          <p className="form-error" role="alert">
            {toAppError(error).message}
          </p>
        ) : (
          <p className="muted">불러오는 중…</p>
        )}
      </div>
    )
  }
  return <DeliveryView delivery={delivery} />
}

function DeliveryView({ delivery: d }: { delivery: Delivery }) {
  const label = DELIVERY_LABEL[d.deliveryType]
  const supplyTotal = d.supplyRate !== null && d.price !== null ? Math.round((d.quantity * d.price * d.supplyRate) / 100) : null

  return (
    <div className="page">
      <PageHeader
        title={`${label} 기록`}
        back="/deliveries"
        action={
          // 굿즈 입고는 아직 고칠 수 없어요.
          d.bookId !== null && (
            <Link to={`/deliveries/${d.deliveryId}/edit`} className="btn btn-outline">
              수정
            </Link>
          )
        }
      />

      <section className="card">
        <div className="card-meta">
          <span>{dateLabel(d.deliveredOn)}</span>
          <span>{d.deliveryType === 'RETURN' ? '반품' : `${DEAL_LABEL[d.dealType]} 입고`}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 12 }}>
          {d.bookId !== null ? (
            <Link to={`/books/${d.bookId}`} className="book-title link-plain" style={{ fontSize: 20 }}>
              {d.itemName}
            </Link>
          ) : (
            <span className="book-title" style={{ fontSize: 20 }}>
              {d.itemName}
            </span>
          )}
          <Link to={`/shops/${d.shopId}`} className="muted link-plain" style={{ fontSize: 14 }}>
            {d.shopName}
          </Link>
        </div>
        <div className="stats">
          <div>
            <span className="label">{d.deliveryType === 'RETURN' ? '돌려받은 부수' : '보낸 부수'}</span>
            <span className="value">{num(d.quantity)}</span>
          </div>
          <div>
            <span className="label">공급률</span>
            <span className="value">{d.supplyRate !== null ? `${d.supplyRate}%` : '–'}</span>
          </div>
          <div>
            <span className="label">공급가</span>
            <span className="value">{supplyTotal !== null ? num(supplyTotal) : '–'}</span>
          </div>
        </div>
      </section>

      <section className="card">
        <dl className="info-rows">
          {d.deliveryType === 'IN' && (
            <div>
              <dt>샘플</dt>
              <dd className="num">{d.sampleQuantity > 0 ? `${num(d.sampleQuantity)}부` : '안 보냄'}</dd>
            </div>
          )}
          <div>
            <dt>거래 방식</dt>
            <dd>{DEAL_LABEL[d.dealType]}</dd>
          </div>
          <div>
            <dt>세금계산서</dt>
            <dd>{d.taxInvoice ? '발행' : '발행 안 함'}</dd>
          </div>
          {d.deliveryType === 'IN' && d.dealType === 'CASH' && (
            <div>
              <dt>현매 입금</dt>
              {d.paidOn ? (
                <dd className="num">{dateDot(d.paidOn)} 입금</dd>
              ) : (
                <dd>
                  <span className="warn-text">입금 대기</span>
                  {' · '}
                  <Link to={`/settlements/new?shop=${d.shopId}&type=cash`}>입금 확인</Link>
                </dd>
              )}
            </div>
          )}
          {d.price !== null && (
            <div>
              <dt>정가</dt>
              <dd className="num">{won(d.price)}</dd>
            </div>
          )}
          <div className="info-block">
            <dt>메모</dt>
            <dd>{d.memo ? <MemoText text={d.memo} /> : <span className="muted">없음</span>}</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
