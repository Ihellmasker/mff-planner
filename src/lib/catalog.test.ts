import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import cards from '../../data/cards.json'
import { fixCatalog, searchCatalog } from './search'
import { ELEMENTS, JOBS, type CatalogCard } from './types'

test('imported catalog is usable', () => {
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length)
  for (const c of cards) {
    assert.ok((ELEMENTS as readonly string[]).includes(c.element), c.id)
    assert.ok((JOBS as readonly string[]).includes(c.job), c.id)
    assert.ok(c.rarity >= 1 && c.rarity <= 5 && c.name && c.ability && c.image, c.id)
  }
  const amazon = cards.find((c) => c.name === 'Amazon' && c.rarity === 3)
  assert.deepEqual([amazon?.ability, amazon?.element, amazon?.source, amazon?.fast], ['Flame Cross', 'Fire', 'summoned', false])
})

test('search matches every word against name and ability', () => {
  const found = searchCatalog(cards as CatalogCard[], 'cross amazon', 10)
  assert.deepEqual(found.map((c) => c.rarity), [3, 4, 5])
  assert.equal(searchCatalog(cards as CatalogCard[], '', 5).length, 5)
})

test('the player name placeholder is shown as WoL', () => {
  const named = fixCatalog(cards as CatalogCard[])
  assert.ok(!named.some((c) => c.name.includes('$(')))
  assert.ok(named.some((c) => c.name === 'WoL: FFRK'))
  assert.deepEqual(searchCatalog(named, 'cross amazon', 10).map((c) => c.rarity), [3, 4, 5])
})

test('3★ versions of summoned cards are summoned', () => {
  const source = (list: CatalogCard[], id: string) => list.find((c) => c.id === id)?.source
  assert.equal(source(cards as CatalogCard[], 'c0054'), 'dropped') // Ifrit 3★ as imported
  const fixed = fixCatalog(cards as CatalogCard[])
  assert.equal(source(fixed, 'c0054'), 'summoned')
  assert.equal(fixed.filter((c) => !c.shop && c.source !== source(cards as CatalogCard[], c.id)).length, 40)
  const scrolls = fixed.filter((c) => c.shop)
  assert.equal(scrolls.length, 355)
  assert.ok(scrolls.every((c) => c.source === 'dropped'))
})

test('the errata are applied to the imported data', () => {
  const rows = [...readFileSync('docs/errata.md', 'utf8').matchAll(/^\| (c\d+) \| (rarity|ability) \| (.+?) \|/gm)]
  assert.ok(rows.length >= 14)
  for (const [, id, field, value] of rows) {
    assert.equal(String(cards.find((c) => c.id === id)?.[field as 'rarity' | 'ability']), value, id)
  }
})
