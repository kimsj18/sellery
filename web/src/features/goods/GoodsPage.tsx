import { Link } from 'react-router'
import { toAppError } from '../../api/errors'
import { ItemTabs } from '../../app/SectionTabs'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { GoodsCard } from './GoodsCard'
import { useGoodsList } from './hooks'

/** 내 굿즈 (/goods): 사진 타일 목록 */
export function GoodsPage() {
  const { data: goods, isPending, error, refetch } = useGoodsList()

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

      {goods && goods.length > 0 && (
        <div className="goods-grid">
          {goods.map((g) => (
            <GoodsCard key={g.goodsId} goods={g} />
          ))}
        </div>
      )}
    </div>
  )
}
