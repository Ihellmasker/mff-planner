import type { AbilityGroup } from './group'
import type { Status } from './status'
import { ELEMENTS, jobRank, type OwnedCard } from './types'

export type Sort = 'ready' | 'ability' | 'element' | 'rarity'
export type Filters = {
  search: string
  elements: string[] // none means all
  rarity: number // 0 means all
  status: Status['tone'] | 'all'
  sort: Sort
  hideFast: boolean
}
export const NO_FILTERS: Filters = { search: '', elements: [], rarity: 0, status: 'all', sort: 'ready', hideFast: false }

const READY_ORDER: Status['tone'][] = ['ready', 'mobius', 'unknown', 'short', 'maxed', 'fast', 'none']

/** Filters and sorts groups that are already in A–Z order. */
export function viewGroups(
  groups: AbilityGroup[],
  statusOf: (card: OwnedCard) => Status[] | undefined,
  { search, elements, rarity, status, sort, hideFast }: Filters,
): AbilityGroup[] {
  const wanted = search.trim().toLowerCase()
  const matches = (text: string) => text.toLowerCase().includes(wanted)

  const shown = groups.flatMap((group) => {
    // Some abilities come in several elements, so any card of the group counts.
    const owned = [...group.mains, ...group.stacks.flat()]
    if (elements.length && !owned.some((card) => elements.includes(card.element))) return []
    const wholeGroup = matches(group.ability) || group.stacks.some((stack) => matches(stack[0].name))
    const kept = hideFast ? group.mains.filter((card) => !card.fast) : group.mains
    const mains = kept.filter(
      (card) =>
        (wholeGroup || matches(card.name)) &&
        (!rarity || card.rarity === rarity) &&
        (status === 'all' || !!statusOf(card)?.some((s) => s.tone === status)),
    )
    // Hiding Fast Learners mustn't take the fodder beside them out of sight.
    const fodderOnly = !kept.length && group.stacks.length > 0 && wholeGroup && !rarity && status === 'all'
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
  // Ties go by class, then rarity (high first), then stay A–Z.
  const job = (group: AbilityGroup) => (sort === 'ability' ? 0 : jobRank(group))
  const stars = (group: AbilityGroup) =>
    sort === 'ability' ? 0 : Math.max(...(group.mains.length ? group.mains : group.stacks.flat()).map((c) => c.rarity))
  return shown.sort((a, b) => rank(a) - rank(b) || job(a) - job(b) || stars(b) - stars(a))
}
