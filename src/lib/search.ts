import type { CatalogCard } from './types'

/**
 * Fixes applied on top of the imported data, in name order:
 * - the game's placeholder for the player's name shows as WoL;
 * - a 3★ listed as dropped whose higher rarities are summoned is summoned (user);
 * - Scroll cards come from a shop and fuse as dropped cards with their own name (user).
 */
export function fixCatalog(cards: CatalogCard[]): CatalogCard[] {
  const key = (card: CatalogCard) => `${card.name}|${card.ability}|${card.job}`
  const summoned = new Set(cards.filter((card) => card.rarity > 3 && card.source === 'summoned').map(key))
  return cards
    .map((card): CatalogCard => {
      const shop = card.name.endsWith('(Scroll)')
      return {
        ...card,
        name: card.name.replaceAll('$(#player_name)', 'WoL'),
        source: shop ? 'dropped' : card.rarity === 3 && summoned.has(key(card)) ? 'summoned' : card.source,
        shop,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** Cards whose name or ability holds every typed word, in catalog order, up to `limit`. */
export function searchCatalog(catalog: CatalogCard[], query: string, limit: number): CatalogCard[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const found: CatalogCard[] = []
  for (const card of catalog) {
    const text = `${card.name} ${card.ability}`.toLowerCase()
    if (words.every((word) => text.includes(word)) && found.push(card) >= limit) break
  }
  return found
}
