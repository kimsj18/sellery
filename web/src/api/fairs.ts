import { supabase } from './client'
import { AppError, check, toAppError } from './errors'
import { photoUrl } from './photos'
import type {
  Fair,
  FairDetail,
  FairGiftRule,
  FairInput,
  FairItem,
  FairItemsSave,
  FairSale,
  FairSaleLine,
  NewFair,
  NewFairSale,
  PaymentMethod,
} from './types'

// 페어: 혼자 나가면 fairs.user_id, 팀으로 나가면 fairs.studio_id를 채워요.
// 팀 페어는 팀원 모두가 보고 판매를 등록해요. 페어 정보 수정·지우기와 팀원 것 고치기는 팀장만 해요.
// 품목(fair_books, fair_goods)은 주인만 넣고, 주인과 팀장이 고치고 빼요. (DB가 막아요)

const LIST_COLUMNS =
  'fair_id, name, start_on, end_on, place, payment_methods, studio_id, studios(name), fair_books(count), fair_goods(count)'

type ListRow = {
  fair_id: number
  name: string
  start_on: string
  end_on: string | null
  place: string | null
  payment_methods: string[]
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
    paymentMethods: toPaymentMethods(r.payment_methods),
  }
}

const PAYMENT_ORDER: PaymentMethod[] = ['CASH', 'CARD', 'TRANSFER']

/** DB 값 중 아는 것만, 늘 같은 순서(현금·카드·계좌이체)로 */
function toPaymentMethods(values: string[]): PaymentMethod[] {
  return PAYMENT_ORDER.filter((m) => values.includes(m))
}

/** 내 페어 (혼자 나간 것 + 내 팀 것). 최근 날짜가 위. */
export async function listFairs(): Promise<Fair[]> {
  const rows = check(await supabase.from('fairs').select(LIST_COLUMNS).order('start_on', { ascending: false }))
  return rows.map(toFair)
}

/** 페어 하나와 가져가는 책·굿즈 */
export async function getFair(fairId: number): Promise<FairDetail> {
  if (!Number.isInteger(fairId)) throw new AppError('페어를 찾을 수 없어요.')

  const [{ data: row, error }, canManage] = await Promise.all([
    supabase
      .from('fairs')
      .select(
        `${LIST_COLUMNS}, memo,
         books:fair_books(fair_book_id, book_id, brought_quantity, sold_quantity, gift_quantity, sample_quantity, unit_price, books(title, cover_path, user_id, users(nickname))),
         goods:fair_goods(fair_goods_id, goods_id, brought_quantity, sold_quantity, gift_quantity, sample_quantity, unit_price, goods(name, photo_path, category, user_id, users(nickname))),
         sales:fair_sales(count),
         gift_rules:fair_gift_rules(fair_gift_rule_id, fair_book_id, fair_goods_id, gift_fair_book_id, gift_fair_goods_id, quantity)`,
      )
      .eq('fair_id', fairId)
      .maybeSingle(),
    // 팀장인지는 DB가 막을 때 쓰는 함수로 그대로 물어봐요
    supabase.rpc('can_manage_fair', { p_fair_id: fairId }),
  ])
  if (error) throw toAppError(error)
  if (!row) throw new AppError('페어를 찾을 수 없어요. 팀에서 나왔거나 페어가 지워졌을 수 있어요.')

  const items: FairItem[] = [
    ...row.books.map((b) => ({
      kind: 'book' as const,
      itemId: b.fair_book_id,
      refId: b.book_id,
      name: b.books?.title ?? '볼 수 없는 책',
      photoUrl: b.books?.cover_path ? photoUrl(b.books.cover_path) : null,
      category: null,
      ownerUserId: b.books?.user_id ?? null,
      ownerNickname: b.books?.users?.nickname ?? '',
      brought: b.brought_quantity,
      sold: b.sold_quantity,
      gift: b.gift_quantity,
      sample: b.sample_quantity,
      unitPrice: b.unit_price,
    })),
    ...row.goods.map((g) => ({
      kind: 'goods' as const,
      itemId: g.fair_goods_id,
      refId: g.goods_id,
      name: g.goods?.name ?? '볼 수 없는 굿즈',
      photoUrl: g.goods?.photo_path ? photoUrl(g.goods.photo_path) : null,
      category: g.goods?.category ?? null,
      ownerUserId: g.goods?.user_id ?? null,
      ownerNickname: g.goods?.users?.nickname ?? '',
      brought: g.brought_quantity,
      sold: g.sold_quantity,
      gift: g.gift_quantity,
      sample: g.sample_quantity,
      unitPrice: g.unit_price,
    })),
  ]

  const giftRules: FairGiftRule[] = row.gift_rules.map((r) => ({
    ruleId: r.fair_gift_rule_id,
    kind: r.fair_book_id !== null ? 'book' : 'goods',
    itemId: r.fair_book_id ?? r.fair_goods_id ?? 0,
    giftKind: r.gift_fair_book_id !== null ? 'book' : 'goods',
    giftItemId: r.gift_fair_book_id ?? r.gift_fair_goods_id ?? 0,
    quantity: r.quantity,
  }))

  return {
    ...toFair(row),
    memo: row.memo,
    canManage: canManage.data === true,
    items,
    giftRules,
    saleCount: row.sales[0]?.count ?? 0,
  }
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
      .insert({
        name: input.name,
        start_on: input.startOn,
        end_on: input.endOn,
        place: input.place,
        payment_methods: input.paymentMethods,
        ...owner,
      })
      .select('fair_id')
      .single(),
  )
  return row.fair_id
}

/** 페어 이름·날짜·장소·결제 방법 고치기 (팀장만). 누구랑 나가는지는 바꾸지 않아요. */
export async function updateFair(fairId: number, input: FairInput): Promise<void> {
  const updated = check(
    await supabase
      .from('fairs')
      .update({
        name: input.name,
        start_on: input.startOn,
        end_on: input.endOn,
        place: input.place,
        payment_methods: input.paymentMethods,
      })
      .eq('fair_id', fairId)
      .select('fair_id'),
  )
  if (updated.length === 0) throw new AppError('페어 정보는 팀장만 수정할 수 있어요.')
}

/** 페어 지우기 (팀장만). 가져간 책·굿즈와 판매 기록도 DB가 같이 지워요. */
export async function deleteFair(fairId: number): Promise<void> {
  const deleted = check(await supabase.from('fairs').delete().eq('fair_id', fairId).select('fair_id'))
  if (deleted.length === 0) throw new AppError('페어는 팀장만 지울 수 있어요.')
}

/**
 * 책·굿즈 고르기 저장 (내 것, 또는 팀장이 고치는 팀원 것).
 * 이미 넣은 것은 id로 가져갈 수량·샘플(책은 샘플북)·판매가만 고쳐요(판 수량은 그대로). 새로 넣는 것은 내 것만 돼요.
 * 뺄 것은 지워요. 주인이나 팀장이 아니면 DB가 막아요.
 */
export async function saveFairItems({ fairId, ownerUserId, upsert, remove, gifts }: FairItemsSave): Promise<void> {
  const changed = upsert.filter((i) => i.itemId !== null)
  const added = upsert.filter((i) => i.itemId === null)
  const bookRows = added
    .filter((i) => i.kind === 'book')
    .map((i) => ({
      fair_id: fairId,
      book_id: i.refId,
      brought_quantity: i.brought,
      sample_quantity: i.sample,
      unit_price: i.unitPrice,
    }))
  const goodsRows = added
    .filter((i) => i.kind === 'goods')
    .map((i) => ({
      fair_id: fairId,
      goods_id: i.refId,
      brought_quantity: i.brought,
      sample_quantity: i.sample,
      unit_price: i.unitPrice,
    }))
  const removeBookIds = remove.filter((i) => i.kind === 'book').map((i) => i.itemId)
  const removeGoodsIds = remove.filter((i) => i.kind === 'goods').map((i) => i.itemId)

  const results = await Promise.all([
    // 다른 창에서 먼저 넣었어도 겹치지 않게 upsert
    bookRows.length ? supabase.from('fair_books').upsert(bookRows, { onConflict: 'fair_id,book_id' }).select('fair_book_id') : null,
    goodsRows.length
      ? supabase.from('fair_goods').upsert(goodsRows, { onConflict: 'fair_id,goods_id' }).select('fair_goods_id')
      : null,
    ...changed.map((i) =>
      i.kind === 'book'
        ? supabase
            .from('fair_books')
            .update({ brought_quantity: i.brought, sample_quantity: i.sample, unit_price: i.unitPrice })
            .eq('fair_book_id', i.itemId as number)
            .select('fair_book_id')
        : supabase
            .from('fair_goods')
            .update({ brought_quantity: i.brought, sample_quantity: i.sample, unit_price: i.unitPrice })
            .eq('fair_goods_id', i.itemId as number)
            .select('fair_goods_id'),
    ),
    removeBookIds.length ? supabase.from('fair_books').delete().in('fair_book_id', removeBookIds).select('fair_book_id') : null,
    removeGoodsIds.length
      ? supabase.from('fair_goods').delete().in('fair_goods_id', removeGoodsIds).select('fair_goods_id')
      : null,
  ])

  for (const res of results) {
    if (!res) continue
    if (res.error) {
      // 팀에 없는 사람의 책·굿즈를 넣거나, 팀장이 아닌데 남의 것을 고치면 DB가 막아요.
      if (res.error.code === '42501')
        throw new AppError(
          ownerUserId === null
            ? '이 페어에 넣을 수 없는 책·굿즈가 있어요. 팀에서 나왔는지 확인해 주세요.'
            : '팀원 책·굿즈는 팀장만 고칠 수 있어요. 팀장이 바뀌었는지 확인해 주세요.',
        )
      throw toAppError(res.error)
    }
    // 볼 수 없거나 권한이 없으면 에러 없이 0줄이 돼요.
    if (res.data.length === 0) throw new AppError('고칠 수 없는 책·굿즈가 있어요. 새로고침해서 다시 확인해 주세요.')
  }

  // 사면 증정: 책·굿즈를 넣은 다음에 저장해요(새로 넣은 것도 붙일 수 있게). 그 사람 설정만 통째로 바꿔요.
  if (gifts) {
    const { error } = await supabase.rpc('save_my_fair_gifts', {
      p_fair_id: fairId,
      p_rules: gifts.map((g) => ({
        kind: g.kind,
        ref_id: g.refId,
        gift_kind: g.giftKind,
        gift_ref_id: g.giftRefId,
        quantity: g.quantity,
      })),
      ...(ownerUserId !== null ? { p_owner_user_id: ownerUserId } : {}),
    })
    if (error?.code === '42501' && ownerUserId !== null)
      throw new AppError('팀원 사면 증정은 팀장만 고칠 수 있어요. 팀장이 바뀌었는지 확인해 주세요.')
    if (error) throw toAppError(error)
  }
}

/**
 * 판매 등록: 담은 책·굿즈를 한 번에 저장하고 시간을 찍어요. 팀원 누구나 돼요.
 * 증정으로 체크한 줄은 0원으로 남고 판 수량과 따로 세요.
 * DB가 판 수량·증정 수량까지 한꺼번에 바꾸고, 남은 것보다 많으면 전부 취소해요. 새 판매 ID를 돌려줘요.
 */
export async function registerFairSale({ fairId, paymentMethod, items }: NewFairSale): Promise<number> {
  return check(
    await supabase.rpc('register_fair_sale', {
      p_fair_id: fairId,
      p_items: items.map((i) => ({ kind: i.kind, item_id: i.itemId, quantity: i.quantity, gift: i.gift })),
      // 결제 방법을 안 정한 페어나 증정만 있을 때는 빼고 보내요(DB에서 null)
      ...(paymentMethod ? { p_payment_method: paymentMethod } : {}),
    }),
  )
}

/** 판매 지우기(잘못 등록한 것). 판 수량·증정 수량도 돌아와요. */
export async function cancelFairSale(saleId: number): Promise<void> {
  check(await supabase.rpc('cancel_fair_sale', { p_fair_sale_id: saleId }))
}

/** 페어 판매 기록 (최근이 위) */
export async function listFairSales(fairId: number): Promise<FairSale[]> {
  const rows = check(
    await supabase
      .from('fair_sales')
      .select(
        `fair_sale_id, sold_at, payment_method, user_id, users(nickname),
         fair_sale_items(fair_sale_item_id, fair_book_id, fair_goods_id, quantity, unit_price, is_gift,
           fair_books(books(title)), fair_goods(goods(name)))`,
      )
      .eq('fair_id', fairId)
      .order('sold_at', { ascending: false })
      .order('fair_sale_id', { ascending: false }),
  )

  return rows.map((r) => {
    const lines: FairSaleLine[] = [...r.fair_sale_items]
      .sort((a, b) => a.fair_sale_item_id - b.fair_sale_item_id)
      .map((i) =>
        i.fair_book_id !== null
          ? {
              kind: 'book' as const,
              itemId: i.fair_book_id,
              name: i.fair_books?.books?.title ?? '볼 수 없는 책',
              quantity: i.quantity,
              unitPrice: i.unit_price,
              gift: i.is_gift,
            }
          : {
              kind: 'goods' as const,
              itemId: i.fair_goods_id ?? 0,
              name: i.fair_goods?.goods?.name ?? '볼 수 없는 굿즈',
              quantity: i.quantity,
              unitPrice: i.unit_price,
              gift: i.is_gift,
            },
      )
    return {
      saleId: r.fair_sale_id,
      soldAt: r.sold_at,
      paymentMethod: toPaymentMethods(r.payment_method ? [r.payment_method] : [])[0] ?? null,
      sellerUserId: r.user_id,
      sellerNickname: r.users?.nickname ?? '',
      lines,
      amount: lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0),
    }
  })
}
