import { MAX_LEVEL, solveTo } from './solver'
import { NO_ABILITY, type OwnedCard } from './types'

export type Status = { label: string; tone: 'maxed' | 'ready' | 'mobius' | 'short' | 'unknown' | 'fast' | 'none' }

export const fodderFor = (main: OwnedCard, cards: OwnedCard[]) =>
  cards.filter(
    (c) => c.role === 'fodder' && c.job === main.job && c.ability.toLowerCase() === main.ability.toLowerCase(),
  )

/** Badges for a main card: its current rarity, then the next one. Amulets are ignored. */
export function statuses(main: OwnedCard, cards: OwnedCard[]): Status[] {
  if (main.ability === NO_ABILITY) return [{ label: NO_ABILITY, tone: 'none' }]
  // Comes maxed and is never fused, so there is nothing to check.
  if (main.fast) return [{ label: 'Fast learner', tone: 'fast' }]

  const stock = fodderFor(main, cards).map((c) => ({ ...c, quantity: 1 }))
  const found: Status[] = []
  let unsure = false

  const ready = (rarity: number, what: string) => {
    const run = (mobius: boolean) => solveTo(main.kind, main, rarity, stock, { mobius, amulet: false }).status
    // Mobius Day only raises rates, so a "no" there settles the normal day too.
    const mobius = run(true)
    const normal = mobius === 'no' ? 'no' : run(false)
    if (normal === 'yes') found.push({ label: `Ready for ${what}`, tone: 'ready' })
    else if (mobius === 'yes') found.push({ label: `Ready for ${what} on Mobius Day`, tone: 'mobius' })
    if (normal === 'unknown' || mobius === 'unknown') unsure = true
  }

  const max = MAX_LEVEL[main.kind][main.rarity - 1]
  if (main.level >= max) found.push({ label: `Maxed at ${main.rarity}★`, tone: 'maxed' })
  else ready(main.rarity, `${main.rarity}★ max`)
  if (main.rarity < 5) ready(main.rarity + 1, `${main.rarity + 1}★ max`)

  if (found.length) return found
  return [unsure ? { label: 'Too many combinations to check', tone: 'unknown' } : { label: 'Needs fodder', tone: 'short' }]
}

/** Everything a card's badges depend on, so unchanged cards aren't checked again. */
export function statusKey(main: OwnedCard, fodder: OwnedCard[]): string {
  const pile = fodder.map((c) => `${c.source}${c.shop ? 's' : ''}${c.rarity}.${c.level}`).sort()
  return [main.kind, main.source, main.shop, main.fast, main.ability === NO_ABILITY, main.rarity, main.level, ...pile].join()
}
