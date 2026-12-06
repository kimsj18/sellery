import type { FairItemKind } from '../../api/types'
import { Icon } from '../../components/Icon'

/** 책 표지·굿즈 사진 작은 그림. 사진이 없으면 아이콘 */
export function ItemThumb({ kind, url }: { kind: FairItemKind; url: string | null }) {
  const className = kind === 'book' ? 'thumb thumb-book' : 'thumb'
  if (url) return <img className={className} src={url} alt="" loading="lazy" decoding="async" />
  return (
    <span className={className} aria-hidden="true">
      <Icon name={kind === 'book' ? 'book' : 'goods'} size={18} />
    </span>
  )
}
