import type { AbilityGroup } from './group'
import type { Status } from './status'
import { ELEMENTS, type OwnedCard } from './types'

export type Sort = 'ready' | 'ability' | 'element' | 'rarity'
export type Filters = {
  search: string
  elements: string[] // none means all
  rarity: number // 0 means all
  status: Status['tone'] | 'all'
  sort: Sort
}
export const NO_FILTERS: Filters = { search: '', elements: [], rarity: 0, status: 'all', sort: 'ready' }

const READY_ORDER: Status['tone'][] = ['ready', 'mobius', 'unknown', 'short', 'maxed', 'fast', 'none']

/** Filters and sorts groups that are already in A–Z order. */
export function viewGroups(
  groups: AbilityGroup[],
  statusOf: (card: OwnedCard) => Status[] | undefined,
  { search, elements, rarity, status, sort }: Filters,
): AbilityGroup[] {
  const wanted = search.trim().toLowerCase()
  const matches = (text: string) => text.toLowerCase().includes(wanted)

  const shown = groups.flatMap((group) => {
    // Some abilities come in several elements, so any card of the group counts.
    const owned = [...group.mains, ...group.stacks.flat()]
    if (elements.length && !owned.some((card) => elements.includes(card.element))) return []
    const wholeGroup = matches(group.ability) || group.stacks.some((stack) => matches(stack[0].name))
    const mains = group.mains.filter(
      (card) =>
        (wholeGroup || matches(card.name)) &&
        (!rarity || card.rarity === rarity) &&
        (status === 'all' || !!statusOf(card)?.some((s) => s.tone === status)),
    )
    const fodderOnly = !group.mains.length && wholeGroup && !rarity && status === 'all'
    return mains.length || fodderOnly ? [{ ...group, mains }] : []
  })

  // Lower comes first. Abilities without a main card go last.
  const rank = (group: AbilityGroup): number => {
    if (sort === 'ability') return 0
    if (sort === 'element') return (ELEMENTS as readonly string[]).indexOf(group.element)
    if (sort === 'rarity') return -Math.max(0, ...group.mains.map((c) => c.rarity))
    const ranks = group.mains.flatMap((c) => (statusOf(c) ?? []).map((s) => READY_ORDER.indexOf(s.tone)))
    return Math.min(READY_ORDER.length, ...ranks)
  }
  return shown.sort((a, b) => rank(a) - rank(b))
}
