import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byAbility } from './group'
import type { Status } from './status'
import type { OwnedCard } from './types'
import { NO_FILTERS, viewGroups, type Filters } from './view'

let id = 0
const card = (ability: string, name: string, extra: Partial<OwnedCard> = {}): OwnedCard => ({
  id: ++id, job: 'Mage', card: name, fast: false, ability, name, role: 'main', level: 1, rarity: 3, kind: 'attack', source: 'summoned', element: 'Fire', image: null, ...extra,
})
const cards = [
  card('Aero', 'Sylph', { element: 'Wind' }),
  card('Blizzard', 'Siren', { element: 'Water', rarity: 5 }),
  card('Cura', 'Unicorn', { element: 'Life', rarity: 4 }),
  card('Dark', 'Bomb', { role: 'fodder', element: 'Dark' }),
]
const tones: Record<string, Status['tone'][]> = { Sylph: ['short'], Siren: ['maxed'], Unicorn: ['maxed', 'ready'] }
const show = (filters: Partial<Filters>) =>
  viewGroups(byAbility(cards), (c) => tones[c.name].map((tone) => ({ tone, label: tone })), { ...NO_FILTERS, ...filters }).map(
    (g) => g.ability,
  )

test('sorts', () => {
  assert.deepEqual(show({}), ['Cura', 'Aero', 'Blizzard', 'Dark'])
  assert.deepEqual(show({ sort: 'ability' }), ['Aero', 'Blizzard', 'Cura', 'Dark'])
  assert.deepEqual(show({ sort: 'element' }), ['Blizzard', 'Aero', 'Dark', 'Cura'])
  assert.deepEqual(show({ sort: 'rarity' }), ['Blizzard', 'Cura', 'Aero', 'Dark'])
})

test('filters, keeping fodder-only abilities out of card filters', () => {
  assert.deepEqual(show({ search: 'siren' }), ['Blizzard'])
  assert.deepEqual(show({ search: 'aer' }), ['Aero'])
  assert.deepEqual(show({ search: 'bomb' }), ['Dark'])
  assert.deepEqual(show({ elements: ['Wind', 'Dark'] }), ['Aero', 'Dark'])
  assert.deepEqual(show({ rarity: 4 }), ['Cura'])
  assert.deepEqual(show({ status: 'maxed' }), ['Cura', 'Blizzard'])
  assert.deepEqual(show({ status: 'mobius' }), [])
  const mixed = byAbility([card('Taunt', 'A', { element: 'Fire' }), card('Taunt', 'B', { element: 'Dark' })])
  assert.equal(viewGroups(mixed, () => [], { ...NO_FILTERS, elements: ['Dark'] }).length, 1)
})

test('ties go by class, then ability', () => {
  const same = byAbility([card('Aqua', 'A', { job: 'Support' }), card('Bolt', 'B', { job: 'Monk' }), card('Cut', 'C', { job: 'Warrior' }), card('Dash', 'D', { job: 'Warrior' })])
  const order = (sort: Filters['sort']) => viewGroups(same, () => [], { ...NO_FILTERS, sort }).map((g) => g.ability)
  assert.deepEqual(order('element'), ['Cut', 'Dash', 'Bolt', 'Aqua'])
  assert.deepEqual(order('ability'), ['Aqua', 'Bolt', 'Cut', 'Dash'])
})

test('hiding fast learners keeps the fodder beside them', () => {
  const mixed = byAbility([card('Aqua', 'A', { fast: true }), card('Bolt', 'B', { fast: true }), card('Bolt', 'C', { role: 'fodder' }), card('Cut', 'D')])
  const shown = viewGroups(mixed, () => [], { ...NO_FILTERS, sort: 'ability', hideFast: true })
  assert.deepEqual(shown.map((g) => [g.ability, g.mains.length]), [['Bolt', 0], ['Cut', 1]])
})

test('rarity comes before the name', () => {
  const same = byAbility([card('Aqua', 'A', { rarity: 3 }), card('Bolt', 'B', { rarity: 5 })])
  assert.deepEqual(viewGroups(same, () => [], { ...NO_FILTERS, sort: 'element' }).map((g) => g.ability), ['Bolt', 'Aqua'])
})
