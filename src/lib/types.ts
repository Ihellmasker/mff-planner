import type { Kind, Source } from './solver'

export const ELEMENTS = ['None', 'Fire', 'Water', 'Wind', 'Earth', 'Light', 'Dark', 'Life', 'Prismatic'] as const

/** One entry of data/cards.json, built from the card spreadsheet. */
export type CatalogCard = {
  id: string
  name: string
  ability: string
  kind: Kind
  source: Source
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

export const stars = (card: { rarity: number; fast: boolean }) => `${card.rarity}★${card.fast ? '+' : ''}`
