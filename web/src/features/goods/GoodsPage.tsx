import { useState } from 'react'
import { Link } from 'react-router'
import { toAppError } from '../../api/errors'
import { ItemTabs } from '../../app/SectionTabs'
import { Icon } from '../../components/Icon'
import { ListTools } from '../../components/ListTools'
import { PageHeader } from '../../components/PageHeader'
import { ReorderList } from '../../components/ReorderList'
import { won } from '../../lib/format'
import { useViewMode } from '../../lib/useViewMode'
import { ItemThumb } from '../fairs/ItemThumb'
import type { Goods } from '../../api/types'
import { groupByCategory } from './category'
import { GoodsCard } from './GoodsCard'
import { GoodsGroup } from './GoodsGroup'
import { GoodsRow } from './GoodsRow'
import { useGoodsList, useReorderGoods } from './hooks'

/**
 * 내 굿즈 (/goods): 갤러리(사진 타일) 또는 리스트. 순서는 [순서 바꾸기]로.
 * 카테고리를 쓴 굿즈가 있으면 카테고리별로 묶고, 묶음마다 몇 종인지와 재고 합계를 보여 줘요(2026-12-08).
 */
export function GoodsPage() {
  const { data: goods, isPending, error, refetch } = useGoodsList()
  const [view, setView] = useViewMode('goods', 'gallery')
  const [reordering, setReordering] = useState(false)
  const reorder = useReorderGoods()

  function closeReorder() {
    reorder.reset()
    setReordering(false)
  }

  return (
    <div className="page">
      <PageHeader
        title="내 책"
        action={
          <Link to="/goods/new" className="btn btn-primary">
            <Icon name="plus" size={18} strokeWidth={2} />굿즈 등록
          </Link>
        }
      />
      <ItemTabs />

      {isPending && <p className="muted">불러오는 중…</p>}

      {error && (
        <div className="form-error" role="alert">
          {toAppError(error).message}{' '}
          <button type="button" className="btn btn-ghost" onClick={() => refetch()}>
            다시 불러오기
          </button>
        </div>
      )}

      {goods && goods.length === 0 && (
        <div className="card empty">
          <p>
            아직 등록한 굿즈가 없어요.
            <br />
            엽서, 스티커처럼 책과 같이 파는 것들을 등록해 두면 페어에 가져갈 수 있어요.
          </p>
          <Link to="/goods/new" className="btn btn-primary">
            첫 굿즈 등록하기
          </Link>
        </div>
      )}

      {goods && goods.length > 0 && reordering && (
        <ReorderList
          items={goods.map((g) => ({
            id: g.goodsId,
            title: g.name,
            sub: won(g.price),
            thumb: <ItemThumb kind="goods" url={g.photoUrl} />,
          }))}
          saving={reorder.isPending}
          error={reorder.error ? toAppError(reorder.error).message : null}
          onSave={(ids) => reorder.mutate(ids, { onSuccess: closeReorder })}
          onCancel={closeReorder}
        />
      )}

      {goods && goods.length > 0 && !reordering && (
        <>
          <ListTools onReorder={goods.length > 1 ? () => setReordering(true) : undefined} view={view} onView={setView} />
          {goods.some((g) => g.category)
            ? groupByCategory(goods).map((group) => (
                <GoodsGroup key={group.category ?? ''} category={group.category} goods={group.goods}>
                  <GoodsItems goods={group.goods} view={view} />
                </GoodsGroup>
              ))
            : <GoodsItems goods={goods} view={view} />}
        </>
      )}
    </div>
  )
}

/** 굿즈 타일 모음(갤러리) 또는 줄 모음(리스트) */
function GoodsItems({ goods, view }: { goods: Goods[]; view: 'gallery' | 'list' }) {
  if (view === 'gallery')
    return (
      <div className="goods-grid">
        {goods.map((g) => (
          <GoodsCard key={g.goodsId} goods={g} />
        ))}
      </div>
    )
  return (
    <div className="goods-rows">
      {goods.map((g) => (
        <GoodsRow key={g.goodsId} goods={g} />
      ))}
    </div>
  )
}
