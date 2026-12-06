import { Link } from 'react-router'
import { toAppError } from '../../api/errors'
import { FairTabs } from '../../app/SectionTabs'
import type { Fair } from '../../api/types'
import { Icon } from '../../components/Icon'
import { PageHeader } from '../../components/PageHeader'
import { periodDots, today } from '../../lib/format'
import { useFairs } from './hooks'

/** 내 페어 (/fairs): 다가오는 페어(가까운 날부터) + 지난 페어(최근부터) */
export function FairsPage() {
  const { data: fairs, isPending, error, refetch } = useFairs()
  const now = today()
  const upcoming = (fairs ?? []).filter((f) => (f.endOn ?? f.startOn) >= now).reverse()
  const past = (fairs ?? []).filter((f) => (f.endOn ?? f.startOn) < now)

  return (
    <div className="page">
      <PageHeader
        title="페어"
        action={
          <Link to="/fairs/new" className="btn btn-primary">
            <Icon name="plus" size={18} strokeWidth={2} />페어 만들기
          </Link>
        }
      />
      <FairTabs />

      {isPending && <p className="muted">불러오는 중…</p>}
      {error && (
        <div className="form-error" role="alert">
          {toAppError(error).message}{' '}
          <button type="button" className="btn btn-ghost" onClick={() => refetch()}>
            다시 불러오기
          </button>
        </div>
      )}

      {fairs && fairs.length === 0 && (
        <div className="card empty">
          <p>
            아직 페어가 없어요.
            <br />
            페어를 만들고 가져갈 책·굿즈를 골라 두세요. 팀으로 나가면 팀원도 같이 봐요.
          </p>
          <Link to="/fairs/new" className="btn btn-primary">
            첫 페어 만들기
          </Link>
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="form" aria-label="다가오는 페어">
          <h2 className="section-title">다가오는 페어</h2>
          {upcoming.map((f) => (
            <FairCard key={f.fairId} fair={f} />
          ))}
        </section>
      )}

      {past.length > 0 && (
        <section className="form" aria-label="지난 페어">
          <h2 className="section-title">지난 페어</h2>
          {past.map((f) => (
            <FairCard key={f.fairId} fair={f} />
          ))}
        </section>
      )}
    </div>
  )
}

function FairCard({ fair }: { fair: Fair }) {
  return (
    <Link to={`/fairs/${fair.fairId}`} className="card card-link">
      <span className="card-meta">
        <span>{periodDots(fair.startOn, fair.endOn)}</span>
        <span>{fair.teamName ? `팀 · ${fair.teamName}` : '혼자'}</span>
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="book-title" style={{ fontSize: 20 }}>
          {fair.name}
        </span>
        <span className="muted" style={{ fontSize: 13 }}>
          {[fair.place, fair.itemCount > 0 ? `책·굿즈 ${fair.itemCount}가지` : '아직 가져갈 책·굿즈가 없어요']
            .filter(Boolean)
            .join(' · ')}
        </span>
      </span>
    </Link>
  )
}
