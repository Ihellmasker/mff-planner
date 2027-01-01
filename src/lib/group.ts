import { NO_ABILITY, type OwnedCard } from './types'

export type AbilityGroup = { ability: string; element: string; mains: OwnedCard[]; stacks: OwnedCard[][] }

/** Cards by ability: main cards one by one, then identical fodder stacked together. */
export function byAbility(cards: OwnedCard[]): AbilityGroup[] {
  const groups = new Map<string, AbilityGroup>()
  const stacks = new Map<string, OwnedCard[]>()
  // Ignore case, or differently typed copies of a name would sort apart.
  const text = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' })
  const sorted = [...cards].sort(
    (a, b) => text(a.ability, b.ability) || text(a.name, b.name) || b.rarity - a.rarity || b.level - a.level || a.id - b.id,
  )
  for (const card of sorted) {
    const ability = card.ability.toLowerCase()
    // Cards with no ability share nothing, so they are split by element, to sort and tint with it.
    const id = card.ability === NO_ABILITY ? `${ability}|${card.element}` : ability
    let group = groups.get(id)
    if (!group) groups.set(id, (group = { ability: card.ability, element: card.element, mains: [], stacks: [] }))
    if (group.element === 'None') group.element = card.element
    if (card.role === 'main') {
      group.mains.push(card)
      continue
    }
    const key = [ability, card.card, card.level].join('|')
    let stack = stacks.get(key)
    if (!stack) {
      stacks.set(key, (stack = []))
      group.stacks.push(stack)
    }
    stack.push(card)
  }
  return [...groups.values()]
}
