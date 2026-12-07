import { supabase } from './client'
import { AppError, toAppError } from './errors'

// 책 표지·굿즈 사진. 둘 다 book-covers 버킷에 둬요(굿즈도 같은 규칙이라 버킷을 나누지 않았어요).
// 버킷은 공개라서 주소를 아는 사람은 볼 수 있어요.
// 올리기·지우기는 자기 폴더({로그인 id}/...)에만 돼요. (docs/미분류실_supabase.sql 참고)

const BUCKET = 'book-covers'
/** 긴 쪽을 이 크기(px)까지 줄여요. 폰 사진(3~10MB)이 200~400KB 정도가 돼요. */
const MAX_SIDE = 1200
const JPEG_QUALITY = 0.85

/** 사진을 긴 쪽 1200px JPEG로 줄여요. 폰 사진의 회전 정보(EXIF)도 반영해요. */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new AppError('이 사진은 열 수 없어요. JPG나 PNG 사진으로 골라 주세요.')
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new AppError('사진을 줄이지 못했어요. 다른 사진으로 해 주세요.')
  ctx.fillStyle = '#fff' // 투명한 PNG가 JPEG에서 까맣게 되지 않게
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
  if (!blob) throw new AppError('사진을 줄이지 못했어요. 다른 사진으로 해 주세요.')
  return blob
}

/** 사진을 줄여서 올리고, 저장 위치(books.cover_path, goods.photo_path)를 돌려줘요. */
export async function uploadPhoto(file: File): Promise<string> {
  const blob = await shrink(file)

  const { data } = await supabase.auth.getSession()
  const authId = data.session?.user.id
  if (!authId) throw new AppError('로그인이 풀렸어요. 다시 로그인해 주세요.')

  // 이름이 매번 달라서 한 번 받은 사진은 오래 저장(캐시)해 둬도 돼요.
  const path = `${authId}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) throw toAppError(error)
  return path
}

/** 올린 사진을 지워요. 실패해도 화면은 멈추지 않아요. (뒷정리용) */
export async function removePhoto(path: string): Promise<void> {
  try {
    await supabase.storage.from(BUCKET).remove([path])
  } catch {
    // 지우지 못한 사진은 버킷에 남아요. 화면에는 영향이 없어요.
  }
}

/** 회원 탈퇴할 때: 내 폴더({로그인 id}/)의 사진을 전부 지워요. 못 지우면 에러(탈퇴를 멈춰요). */
export async function removeAllMyPhotos(authId: string): Promise<void> {
  // 한 번에 100장씩 목록을 받아 지우고, 빌 때까지 되풀이해요. (사진이 아주 많아도 멈추게 50번까지만)
  for (let round = 0; round < 50; round++) {
    const { data, error } = await supabase.storage.from(BUCKET).list(authId, { limit: 100 })
    if (error) throw new AppError('올린 사진을 지우지 못했어요. 잠시 뒤 다시 해 주세요.')
    if (!data.length) return
    const { error: removeError } = await supabase.storage.from(BUCKET).remove(data.map((f) => `${authId}/${f.name}`))
    if (removeError) throw new AppError('올린 사진을 지우지 못했어요. 잠시 뒤 다시 해 주세요.')
  }
}

/** 저장 위치 → 사진 주소. 네트워크를 안 타요. */
export function photoUrl(path: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}
