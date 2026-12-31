import type { Kind, Source } from './solver'

export type CardInput = {
  name: string
  ability: string
  kind: Kind
  source: Source
  element: string
  rarity: number
  level: number
  role: 'main' | 'fodder'
  quantity: number
  image: string | null
}
export type OwnedCard = CardInput & { id: number }
/** At most one of these replaces the current image. */
export type CardRequest = CardInput & { imageUrl?: string; imageData?: string }
