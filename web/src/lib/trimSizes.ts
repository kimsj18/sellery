/** 자주 쓰는 판형. 크기는 가로×세로(mm) */
export const TRIM_SIZES = [
  { name: 'A6', width: 105, height: 148 },
  { name: 'B6', width: 128, height: 182 },
  { name: '46판', width: 127, height: 188 },
  { name: 'A5', width: 148, height: 210 },
  { name: '신국판', width: 152, height: 225 },
  { name: 'B5', width: 182, height: 257 },
  { name: 'A4', width: 210, height: 297 },
] as const

export type TrimSize = (typeof TRIM_SIZES)[number]

export function findTrimSizeByName(name: string): TrimSize | undefined {
  return TRIM_SIZES.find((t) => t.name === name)
}

export function findTrimSizeBySize(width: number | null, height: number | null): TrimSize | undefined {
  return TRIM_SIZES.find((t) => t.width === width && t.height === height)
}
