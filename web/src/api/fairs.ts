import { supabase } from './client'
import { AppError, check, toAppError } from './errors'
import { photoUrl } from './photos'
import type { Fair, FairDetail, FairInput, FairItem, FairItemKind, MyFairItemsSave, NewFair } from './types'

// 페어: 혼자 나가면 fairs.user_id, 팀으로 나가면 fairs.studio_id를 채워요.
// 팀 페어는 팀원 모두가 보고 고쳐요. 품목(fair_books, fair_goods)은 팀원 것만 넣을 수 있어요. (DB가 막아요)

const LIST_COLUMNS = 'fair_id, name, start_on, end_on, place, studio_id, studios(name), fair_books(count), fair_goods(count)'

type ListRow = {
  fair_id: number
  name: string
  start_on: string
  end_on: string | null
  place: string | null
  studio_id: number | null
  studios: { name: string } | null
  fair_books: { count: number }[]
  fair_goods: { count: number }[]
}

function toFair(r: ListRow): Fair {
  return {
    fairId: r.fair_id,
    name: r.name,
    startOn: r.start_on,
    endOn: r.end_on,
    place: r.place,
    teamId: r.studio_id,
    teamName: r.studios?.name ?? null,
    itemCount: (r.fair_books[0]?.count ?? 0) + (r.fair_goods[0]?.count ?? 0),
  }
}

/** 내 페어 (혼자 나간 것 + 내 팀 것). 최근 날짜가 위. */
export async function listFairs(): Promise<Fair[]> {
  const rows = check(await supabase.from('fairs').select(LIST_COLUMNS).order('start_on', { ascending: false }))
  return rows.map(toFair)
}

/** 페어 하나와 가져가는 책·굿즈 */
export async function getFair(fairId: number): Promise<FairDetail> {
  if (!Number.isInteger(fairId)) throw new AppError('페어를 찾을 수 없어요.')

  const { data: row, error } = await supabase
    .from('fairs')
    .select(
      `${LIST_COLUMNS}, memo,
       books:fair_books(fair_book_id, book_id, brought_quantity, sold_quantity, unit_price, books(title, cover_path, user_id, users(nickname))),
       goods:fair_goods(fair_goods_id, goods_id, brought_quantity, sold_quantity, unit_price, goods(name, photo_path, user_id, users(nickname)))`,
    )
    .eq('fair_id', fairId)
    .maybeSingle()
  if (error) throw toAppError(error)
  if (!row) throw new AppError('페어를 찾을 수 없어요. 팀에서 나왔거나 페어가 지워졌을 수 있어요.')

  const items: FairItem[] = [
    ...row.books.map((b) => ({
      kind: 'book' as const,
      itemId: b.fair_book_id,
      refId: b.book_id,
      name: b.books?.title ?? '볼 수 없는 책',
      photoUrl: b.books?.cover_path ? photoUrl(b.books.cover_path) : null,
      ownerUserId: b.books?.user_id ?? null,
      ownerNickname: b.books?.users?.nickname ?? '',
      brought: b.brought_quantity,
      sold: b.sold_quantity,
      unitPrice: b.unit_price,
    })),
    ...row.goods.map((g) => ({
      kind: 'goods' as const,
      itemId: g.fair_goods_id,
      refId: g.goods_id,
      name: g.goods?.name ?? '볼 수 없는 굿즈',
      photoUrl: g.goods?.photo_path ? photoUrl(g.goods.photo_path) : null,
      ownerUserId: g.goods?.user_id ?? null,
      ownerNickname: g.goods?.users?.nickname ?? '',
      brought: g.brought_quantity,
      sold: g.sold_quantity,
      unitPrice: g.unit_price,
    })),
  ]

  return { ...toFair(row), memo: row.memo, items }
}

/** 페어 만들기. 새 페어 ID를 돌려줘요. */
export async function createFair(input: NewFair): Promise<number> {
  // 혼자 나가는 페어는 user_id에 나를 적어야 해요(기본값이 없어요).
  const owner =
    input.teamId === null
      ? { user_id: check(await supabase.rpc('app_user_id')), studio_id: null }
      : { user_id: null, studio_id: input.teamId }

  const row = check(
    await supabase
      .from('fairs')
      .insert({ name: input.name, start_on: input.startOn, end_on: input.endOn, place: input.place, ...owner })
      .select('fair_id')
      .single(),
  )
  return row.fair_id
}

/** 페어 이름·날짜·장소 고치기. 누구랑 나가는지는 바꾸지 않아요. */
export async function updateFair(fairId: number, input: FairInput): Promise<void> {
  const updated = check(
    await supabase
      .from('fairs')
      .update({ name: input.name, start_on: input.startOn, end_on: input.endOn, place: input.place })
      .eq('fair_id', fairId)
      .select('fair_id'),
  )
  if (updated.length === 0) throw new AppError('이 페어를 고칠 권한이 없어요.')
}

/** 페어 지우기. 가져간 책·굿즈와 판매 기록도 DB가 같이 지워요. */
export async function deleteFair(fairId: number): Promise<void> {
  const deleted = check(await supabase.from('fairs').delete().eq('fair_id', fairId).select('fair_id'))
  if (deleted.length === 0) throw new AppError('이 페어를 지울 권한이 없어요.')
}

/**
 * 내 책·굿즈 고르기 저장.
 * 넣을 것은 upsert(이미 있으면 가져갈 수량·판매가만 고쳐요, 판 수량은 그대로), 뺄 것은 지워요.
 */
export async function saveMyFairItems({ fairId, upsert, remove }: MyFairItemsSave): Promise<void> {
  const bookRows = upsert
    .filter((i) => i.kind === 'book')
    .map((i) => ({ fair_id: fairId, book_id: i.refId, brought_quantity: i.brought, unit_price: i.unitPrice }))
  const goodsRows = upsert
    .filter((i) => i.kind === 'goods')
    .map((i) => ({ fair_id: fairId, goods_id: i.refId, brought_quantity: i.brought, unit_price: i.unitPrice }))
  const removeBookIds = remove.filter((i) => i.kind === 'book').map((i) => i.itemId)
  const removeGoodsIds = remove.filter((i) => i.kind === 'goods').map((i) => i.itemId)

  const results = await Promise.all([
    bookRows.length ? supabase.from('fair_books').upsert(bookRows, { onConflict: 'fair_id,book_id' }) : null,
    goodsRows.length ? supabase.from('fair_goods').upsert(goodsRows, { onConflict: 'fair_id,goods_id' }) : null,
    removeBookIds.length ? supabase.from('fair_books').delete().in('fair_book_id', removeBookIds) : null,
    removeGoodsIds.length ? supabase.from('fair_goods').delete().in('fair_goods_id', removeGoodsIds) : null,
  ])

  for (const res of results) {
    if (!res?.error) continue
    // 팀에 없는 사람의 책·굿즈를 넣으려 하면 DB가 막아요.
    if (res.error.code === '42501') throw new AppError('이 페어에 넣을 수 없는 책·굿즈가 있어요. 팀에서 나왔는지 확인해 주세요.')
    throw toAppError(res.error)
  }
}

/**
 * 판매 기록: 팔린 수 +1(팔림) 또는 -1(되돌리기). 팀원 누구나 돼요.
 * DB에서 바로 더해서 여러 명이 동시에 눌러도 꼬이지 않아요. 바뀐 팔린 수를 돌려줘요.
 */
export async function sellFairItem(kind: FairItemKind, itemId: number, delta: 1 | -1): Promise<number> {
  return check(await supabase.rpc('fair_sell', { p_kind: kind, p_item_id: itemId, p_delta: delta }))
}
