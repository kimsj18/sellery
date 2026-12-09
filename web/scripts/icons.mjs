// 앱 아이콘 만들기: npm run icons
// 로고 그림(src/assets/logo-sellery.webp) 하나로 public/의 아이콘을 다 만들어요.
// 2026-12-10 사용자: 아이콘도 이 로고로, "홈 화면 A + 탭 B"
//   홈 화면(아이폰·안드로이드·설치한 앱): 글자 로고 전체를 연두 바탕에
//   브라우저 탭(favicon)·작은 아이콘: 글자는 안 읽혀서 셀러리 줄기(ll)만
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const SOURCE = fileURLToPath(new URL('../src/assets/logo-sellery.webp', import.meta.url))
const PUBLIC = new URL('../public/', import.meta.url)
/** 앱 바탕색 (vite.config.ts의 theme_color와 같아요) */
const BG = '#E8EFDA'

/** 글자 로고 전체 (투명한 가장자리는 잘라요) */
const wordmark = await sharp(SOURCE).trim().png().toBuffer()

/**
 * 셀러리 줄기(ll)만: 진한 초록 글자는 빼고 연한 초록만 남겨요.
 * 줄기는 로고 가로 160~380px 사이에 있어요(640 × 277 그림 기준). 흐린 점은 버려요.
 */
async function celeryMark() {
  const { data, info } = await sharp(SOURCE).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const out = Buffer.alloc(data.length)
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % info.width
    const green = data[i + 1]
    const alpha = data[i + 3]
    if (x >= 160 && x <= 380 && green > 105 && alpha > 40) data.copy(out, i, i, i + 4)
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).trim().png().toBuffer()
}
const celery = await celeryMark()

/** size × size 정사각형 가운데에 그림을 놓아요. fill = 그림이 차지할 비율, background 없으면 투명, round면 모서리를 둥글게 */
async function icon(mark, size, { fill, background = null, round = false }) {
  const box = Math.round(size * fill)
  const resized = await sharp(mark).resize(box, box, { fit: 'inside' }).toBuffer()
  let img = sharp({
    create: { width: size, height: size, channels: 4, background: background ?? { r: 0, g: 0, b: 0, alpha: 0 } },
  }).composite([{ input: resized, gravity: 'center' }])
  if (round) {
    const r = Math.round(size * 0.22)
    const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" fill="#fff"/></svg>`)
    img = sharp(await img.png().toBuffer()).composite([{ input: mask, blend: 'dest-in' }])
  }
  return img.png().toBuffer()
}

/** PNG 여러 장을 favicon.ico 하나로 (요즘 브라우저는 ICO 안의 PNG를 읽어요) */
function toIco(entries) {
  const header = Buffer.alloc(6 + 16 * entries.length)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(entries.length, 4)
  let offset = header.length
  entries.forEach(({ size, png }, n) => {
    const at = 6 + 16 * n
    header.writeUInt8(size >= 256 ? 0 : size, at)
    header.writeUInt8(size >= 256 ? 0 : size, at + 1)
    header.writeUInt16LE(1, at + 4)
    header.writeUInt16LE(32, at + 6)
    header.writeUInt32LE(png.length, at + 8)
    header.writeUInt32LE(offset, at + 12)
    offset += png.length
  })
  return Buffer.concat([header, ...entries.map((e) => e.png)])
}

const files = {
  // 홈 화면: 글자 로고. 아이폰·안드로이드가 모서리를 알아서 깎아요.
  'apple-touch-icon-180x180.png': await icon(wordmark, 180, { fill: 0.84, background: BG }),
  // 안드로이드는 가운데 원(지름 80%) 밖을 자를 수 있어서 글자를 더 작게
  'maskable-icon-512x512.png': await icon(wordmark, 512, { fill: 0.7, background: BG }),
  // 설치 안내·컴퓨터에 설치한 앱: 둥근 연두 바탕
  'pwa-192x192.png': await icon(wordmark, 192, { fill: 0.84, background: BG, round: true }),
  'pwa-512x512.png': await icon(wordmark, 512, { fill: 0.84, background: BG, round: true }),
  // 작은 아이콘: 셀러리 줄기만, 투명 바탕
  'pwa-64x64.png': await icon(celery, 64, { fill: 0.94 }),
  'favicon.ico': toIco(
    await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await icon(celery, size, { fill: 1 }) }))),
  ),
}

for (const [name, data] of Object.entries(files)) {
  await writeFile(new URL(name, PUBLIC), data)
  console.log(`public/${name}`)
}
