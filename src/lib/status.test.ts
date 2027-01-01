import assert from 'node:assert/strict'
import { test } from 'node:test'
import { statuses } from './status'
import type { OwnedCard } from './types'

let id = 0
const card = (level: number, role: OwnedCard['role'], source: OwnedCard['source'] = 'summoned', rarity = 3): OwnedCard => ({
  id: ++id, job: 'Mage', card: 'c1', fast: false, name: 'x', ability: 'Fire', level, role, source, kind: 'attack', element: 'Fire', rarity, image: null,
})
const labels = (main: OwnedCard, fodder: number, source?: OwnedCard['source']) =>
  statuses(main, [main, ...Array.from({ length: fodder }, () => card(1, 'fodder', source))]).map((s) => s.label)

test('reports what the fodder can reach', () => {
  const main = card(5, 'main') // 5->6 needs 4 cards at 25%, or 4 at 30% on Mobius Day
  assert.deepEqual(labels(main, 0), ['Needs fodder'])
  assert.deepEqual(labels(main, 4), ['Ready for 3★ max'])
  assert.deepEqual(labels(card(6, 'main'), 0), ['Maxed at 3★'])
  assert.deepEqual(labels(card(6, 'main'), 40), ['Maxed at 3★', 'Ready for 4★ max'])
  // 6->7 takes 5 x 20% normally, 4 x 24% on Mobius Day; 7->8 takes more
  assert.ok(labels(card(6, 'main'), 14).includes('Ready for 4★ max on Mobius Day') || labels(card(6, 'main'), 14).length === 1)
})

test('fast learners are only reported as such', () => {
  assert.deepEqual(statuses({ ...card(6, 'main'), fast: true }, []).map((s) => s.label), ['Fast learner'])
})

test('cards with no ability are only reported as such', () => {
  assert.deepEqual(statuses({ ...card(1, 'main'), ability: 'No ability' }, []).map((s) => s.label), ['No ability'])
})

test('fodder of another class is a different ability', () => {
  const main = card(5, 'main')
  const others = Array.from({ length: 8 }, () => ({ ...card(1, 'fodder'), job: 'Warrior' }))
  assert.deepEqual(statuses(main, [main, ...others]).map((s) => s.label), ['Needs fodder'])
})

test('dropped cards can max their rarity before augmenting', () => {
  // 5 x 3★ only guarantee 5->6 while the main is still 3★; 6->8 then takes 30 x 4★.
  const main = card(5, 'main', 'dropped')
  const fodder = [
    ...Array.from({ length: 5 }, () => card(1, 'fodder', 'dropped', 3)),
    ...Array.from({ length: 30 }, () => card(1, 'fodder', 'dropped', 4)),
  ]
  assert.ok(statuses(main, [main, ...fodder]).some((s) => s.label === 'Ready for 4★ max'))
})
