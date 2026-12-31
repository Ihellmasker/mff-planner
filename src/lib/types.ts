import type { Kind, Source } from './solver'

export const ELEMENTS = ['None', 'Fire', 'Water', 'Wind', 'Earth', 'Light', 'Dark', 'Life', 'Prismatic'] as const

export type CardInput = {
  name: string
  ability: string
  kind: Kind
  source: Source
  element: string
  rarity: number
  level: number
  role: 'main' | 'fodder'
  image: string | null
}
export type OwnedCard = CardInput & { id: number }
/** imageData, a data URL, replaces the current image. */
/** quantity is how many to add; only used when adding fodder. */
export type CardRequest = CardInput & { imageData?: string; quantity?: number }
