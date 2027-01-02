import type { Kind, Source } from './solver'

export const ELEMENTS = ['None', 'Fire', 'Water', 'Wind', 'Earth', 'Light', 'Dark', 'Life', 'Prismatic'] as const

/** In sort order (user). */
export const JOBS = ['Warrior', 'Mage', 'Ranger', 'Monk', 'Support'] as const
export const jobRank = (card: { job: string }) => (JOBS as readonly string[]).indexOf(card.job)

/** One entry of data/cards.json, built from the card spreadsheet. */
export type CatalogCard = {
  id: string
  name: string
  ability: string
  kind: Kind
  /** The card's class, one of JOBS. */
  job: string
  source: Source
  /** Bought from a shop (the Scroll cards). Fuses as a dropped card. */
  shop?: boolean
  element: string
  rarity: number
  /** Fast Learner (3+, 4+, 5+): comes maxed and can't be used as fodder. */
  fast: boolean
  image: string | null
}
export type Role = 'main' | 'fodder'
/** A saved card: its catalog entry plus what is yours. `card` is the catalog id. */
export type OwnedCard = Omit<CatalogCard, 'id'> & { id: number; card: string; role: Role; level: number }
/** quantity is how many to add; only used when adding fodder. */
export type CardRequest = { card: string; role: Role; level: number; quantity?: number }

export const sourceName = (card: { source: Source; shop?: boolean }) => (card.shop ? 'shop' : card.source)

export const NO_ABILITY = 'No ability'
/** Fast Learners come maxed and some cards have no ability: neither is ever fused, either way round. */
export const unfusable = (card: { fast: boolean; ability: string }) => card.fast || card.ability === NO_ABILITY

export const stars = (card: { rarity: number; fast: boolean }) => `${card.rarity}★${card.fast ? '+' : ''}`
