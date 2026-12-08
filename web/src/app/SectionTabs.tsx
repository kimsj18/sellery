import { SubTabs } from '../components/SubTabs'
import { useBooks } from '../features/books/hooks'
import { useGoodsList } from '../features/goods/hooks'
import { useReceivedInvites } from '../features/teams/hooks'

// 메뉴 4개(내 책 · 입고 · 페어 · 나) 안의 탭. 묶은 두 화면이 같은 탭을 보여 줘요.
// 메뉴와 묶는 주소는 AppLayout의 TABS와 같아야 해요.

/** 내 책 메뉴: 책 · 굿즈 */
export function ItemTabs() {
  const { data: books } = useBooks()
  const { data: goods } = useGoodsList()
  return (
    <SubTabs
      label="내 책 나누기"
      tabs={[
        { to: '/books', label: '책', count: books?.length },
        { to: '/goods', label: '굿즈', count: goods?.length },
      ]}
    />
  )
}

/** 입고 메뉴: 입고 기록 · 정산 · 서점 */
export function DeliveryTabs() {
  return (
    <SubTabs
      label="입고 나누기"
      tabs={[
        { to: '/deliveries', label: '입고 기록' },
        { to: '/settlements', label: '정산' },
        { to: '/shops', label: '서점' },
      ]}
    />
  )
}

/** 페어 메뉴: 페어 · 팀 (받은 팀 초대 수는 팀 옆에) */
export function FairTabs() {
  const { data: invites } = useReceivedInvites()
  return (
    <SubTabs
      label="페어 나누기"
      tabs={[
        { to: '/fairs', label: '페어' },
        { to: '/teams', label: '팀', alert: invites?.length },
      ]}
    />
  )
}
