import { supabase } from './client'
import { AppError, check, toAppError } from './errors'
import { photoUrl, removePhoto, uploadPhoto } from './photos'
import type { Goods, GoodsUpdate, NewGoods } from './types'

// 굿즈: 사진·이름·가격·카테고리·만든 수량. 팀원의 굿즈도 DB에서 보이지만(페어에 같이 넣으려고) 목록에는 내 것만 보여 줘요.

const COLUMNS = 'goods_id, name, price, photo_path, category, quantity'

function toGoods(row: {
  goods_id: number
  name: string
  price: number
  photo_path: string | null
  category: string | null
  quantity: number
}): Goods {
  return {
    goodsId: row.goods_id,
    name: row.name,
    price: row.price,
    photoUrl: row.photo_path ? photoUrl(row.photo_path) : null,
    category: row.category,
    made: row.quantity,
  }
}

/** 로그인한 사람의 id (기기에 저장된 로그인 정보라 네트워크를 안 타요) */
async function myAuthId(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  const authId = data.session?.user.id
  if (!authId) throw new AppError('로그인이 풀렸어요. 다시 로그인해 주세요.')
  return authId
}

/** 내 굿즈 목록. 내가 정한 순서대로(새로 등록한 굿즈는 맨 위). 재고도 같이. */
export async function listGoods(): Promise<Goods[]> {
  const authId = await myAuthId()
  const [rows, stockRows] = await Promise.all([
    supabase
      .from('goods')
      .select(`${COLUMNS}, users!inner(auth_id)`)
      .eq('users.auth_id', authId)
      .order('sort_order', { ascending: true, nullsFirst: true })
      .order('goods_id', { ascending: false })
      .then(check),
    // v_goods_stock은 내 굿즈만 나와요.
    supabase.from('v_goods_stock').select('goods_id, stock').then(check),
  ])
  const stockById = new Map(stockRows.map((r) => [r.goods_id, Number(r.stock ?? 0)]))
  return rows.map((row) => ({ ...toGoods(row), stock: stockById.get(row.goods_id) ?? 0 }))
}

/** 굿즈 하나 (고치기 화면) */
export async function getGoods(goodsId: number): Promise<Goods> {
  if (!Number.isInteger(goodsId)) throw new AppError('굿즈를 찾을 수 없어요.')
  const { data, error } = await supabase.from('goods').select(COLUMNS).eq('goods_id', goodsId).maybeSingle()
  if (error) throw toAppError(error)
  if (!data) throw new AppError('굿즈를 찾을 수 없어요.')
  return toGoods(data)
}

/** 굿즈 등록. 사진이 있으면 먼저 올리고, 저장이 실패하면 올린 사진을 지워요. */
export async function createGoods(input: NewGoods): Promise<number> {
  const photoPath = input.photo ? await uploadPhoto(input.photo) : null
  try {
    const row = check(
      await supabase
        .from('goods')
        .insert({
          name: input.name,
          price: input.price,
          category: input.category,
          quantity: input.made,
          photo_path: photoPath,
        })
        .select('goods_id')
        .single(),
    )
    return row.goods_id
  } catch (err) {
    if (photoPath) await removePhoto(photoPath)
    throw err
  }
}

/**
 * 굿즈 고치기. 순서: 새 사진 올리기 → 굿즈 고치기 → 옛 사진 지우기.
 * 중간에 실패하면 새로 올린 사진을 지워요.
 */
export async function updateGoods(input: GoodsUpdate): Promise<void> {
  const changingPhoto = input.photo !== 'keep'
  const oldPath = changingPhoto
    ? check(await supabase.from('goods').select('photo_path').eq('goods_id', input.goodsId).single()).photo_path
    : null
  const newPath = input.photo instanceof File ? await uploadPhoto(input.photo) : null

  try {
    const updated = check(
      await supabase
        .from('goods')
        .update({
          name: input.name,
          price: input.price,
          category: input.category,
          quantity: input.made,
          ...(changingPhoto ? { photo_path: newPath } : {}),
        })
        .eq('goods_id', input.goodsId)
        .select('goods_id'),
    )
    // 팀원의 굿즈는 보이기만 하고 고칠 수 없어요.
    if (updated.length === 0) throw new AppError('이 굿즈를 수정할 권한이 없어요.')
  } catch (err) {
    if (newPath) await removePhoto(newPath)
    throw err
  }

  if (oldPath) await removePhoto(oldPath)
}

/** 굿즈 지우기. 사진도 같이 지워요. */
export async function deleteGoods(goodsId: number): Promise<void> {
  const { photo_path: photoPath } = check(
    await supabase.from('goods').select('photo_path').eq('goods_id', goodsId).single(),
  )

  const { data, error } = await supabase.from('goods').delete().eq('goods_id', goodsId).select('goods_id')
  // 페어·입고·정산·내보내기 기록이 이 굿즈를 가리키고 있으면 DB가 막아요.
  if (error?.code === '23503') throw new AppError('페어나 입고 기록이 있는 굿즈는 지울 수 없어요.')
  if (error) throw toAppError(error)
  if (!data?.length) throw new AppError('이 굿즈를 지울 권한이 없어요.')

  if (photoPath) await removePhoto(photoPath)
}
