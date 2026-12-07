import type { FairDetail, FairItem, FairItemKind } from '../../api/types'

/** 판매 화면 '이번 판매'에 담은 한 줄. 증정이면 0원이에요. */
export interface CartLine {
  item: FairItem
  quantity: number
  gift: boolean
}

export const lineAmount = (l: CartLine) => (l.gift ? 0 : l.quantity * l.item.unitPrice)

/**
 * 이번 판매에 담은 것: 판매 줄과 증정 줄을 따로 세요(같은 굿즈를 사기도 하고 증정도 받을 수 있게).
 * key = `${kind}-${itemId}|sale` 또는 `|gift`, 값 = 개수
 */
export type Cart = Record<string, number>

export const itemKey = (item: { kind: FairItemKind; itemId: number }) => `${item.kind}-${item.itemId}`
export const cartKey = (item: FairItem, gift: boolean) => `${itemKey(item)}|${gift ? 'gift' : 'sale'}`
export const inCart = (cart: Cart, item: FairItem, gift: boolean) => cart[cartKey(item, gift)] ?? 0

/** 아직 더 담을 수 있는 수: 가져감 − 팔림 − 증정 − 이번에 담은 것(판매 + 증정) */
export function room(cart: Cart, item: FairItem) {
  return Math.max(0, item.brought - item.sold - item.gift) - inCart(cart, item, false) - inCart(cart, item, true)
}

function findItem(fair: FairDetail, kind: FairItemKind, itemId: number) {
  return fair.items.find((i) => i.kind === kind && i.itemId === itemId)
}

/** 이 품목에 붙은 사면 증정 */
function rulesOf(fair: FairDetail, item: FairItem) {
  return fair.giftRules.filter((r) => r.kind === item.kind && r.itemId === item.itemId)
}

function bump(cart: Cart, item: FairItem, gift: boolean, by: number) {
  const key = cartKey(item, gift)
  const quantity = (cart[key] ?? 0) + by
  if (quantity > 0) cart[key] = quantity
  else delete cart[key]
}

/**
 * 타일·줄을 눌러 판매로 하나 담기(+1) / 빼기(−1).
 * 사면 증정이 붙어 있으면 증정도 같이 담거나 빼요. 증정할 게 모자라면 남은 만큼만 담아요.
 */
export function addSale(cart: Cart, fair: FairDetail, item: FairItem, delta: 1 | -1): Cart {
  if (delta === 1 ? room(cart, item) < 1 : inCart(cart, item, false) < 1) return cart
  const next = { ...cart }
  bump(next, item, false, delta)
  for (const rule of rulesOf(fair, item)) {
    const target = findItem(fair, rule.giftKind, rule.giftItemId)
    if (!target) continue
    if (delta === 1) bump(next, target, true, Math.min(rule.quantity, room(next, target)))
    else bump(next, target, true, -Math.min(rule.quantity, inCart(next, target, true)))
  }
  return next
}

/** 확인 창에서 증정 체크를 바꾸면 그 개수를 판매 줄 ↔ 증정 줄로 옮겨요(같은 게 있으면 합쳐요). */
export function moveLine(cart: Cart, line: CartLine, gift: boolean): Cart {
  if (line.gift === gift) return cart
  const next = { ...cart }
  delete next[cartKey(line.item, line.gift)]
  bump(next, line.item, gift, line.quantity)
  return next
}

/** 담은 것을 화면 순서대로: 품목마다 판매 줄, 그다음 증정 줄 */
export function cartLines(cart: Cart, fair: FairDetail): CartLine[] {
  return fair.items.flatMap((item) =>
    [false, true].flatMap((gift) => {
      const quantity = inCart(cart, item, gift)
      return quantity > 0 ? [{ item, quantity, gift }] : []
    }),
  )
}

/** 증정 줄이 왜 담겼는지: "테스트 사면" (이번에 판매로 담은 것 중 이걸 증정으로 붙인 것) */
export function giftReason(cart: Cart, fair: FairDetail, item: FairItem): string | null {
  const names = fair.giftRules
    .filter((r) => r.giftKind === item.kind && r.giftItemId === item.itemId)
    .map((r) => findItem(fair, r.kind, r.itemId))
    .filter((trigger): trigger is FairItem => !!trigger && inCart(cart, trigger, false) > 0)
    .map((trigger) => trigger.name)
  return names.length ? `${[...new Set(names)].join(', ')} 사면` : null
}

/** 사면 증정을 다 못 담은 것: 증정할 게 다 나갔을 때 알려 줘요 */
export function giftShortages(cart: Cart, fair: FairDetail): string[] {
  const expected = new Map<FairItem, number>()
  for (const rule of fair.giftRules) {
    const trigger = findItem(fair, rule.kind, rule.itemId)
    const target = findItem(fair, rule.giftKind, rule.giftItemId)
    if (!trigger || !target) continue
    expected.set(target, (expected.get(target) ?? 0) + inCart(cart, trigger, false) * rule.quantity)
  }
  return [...expected].flatMap(([target, want]) => {
    const short = want - inCart(cart, target, true)
    return short > 0 && room(cart, target) === 0 ? [`${target.name}: 다 나가서 증정을 ${short}개 못 담았어요`] : []
  })
}
