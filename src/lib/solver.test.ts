import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chance, solve, type Source, type Stack } from './solver'

const off = { mobius: false, amulet: false }
const card = (level: number, rarity = 3, source: Source = 'summoned') => ({ level, rarity, source })
const stack = (quantity: number, level = 1, rarity = 3, source: Source = 'summoned'): Stack => ({
  ...card(level, rarity, source),
  quantity,
})

test('dropped rarity picks the table', () => {
  assert.equal(chance('attack', card(4, 4, 'dropped'), card(1, 4, 'dropped')), 20)
  assert.equal(chance('attack', card(4, 4, 'dropped'), card(1, 3, 'dropped')), 10)
  assert.equal(chance('attack', card(4, 4, 'dropped'), card(1, 4, 'summoned')), 0)
})

test('levels fodder first when 5 slots are not enough', () => {
  // 6->7 takes 5 x Lv1; 7->8 takes 5 x Lv2, each made from 2 Lv1 cards.
  const yes = solve('attack', card(6, 4), 8, [stack(15)], off)
  assert.equal(yes.status, 'yes')
  assert.equal(yes.steps.filter((s) => s.isMain).length, 2)
  assert.ok(yes.steps.every((s) => s.materials.length <= 5))

  const no = solve('attack', card(6, 4), 8, [stack(14)], off)
  assert.equal(no.status, 'no')
  assert.equal(no.reached, 7)
})

test('toggles lower the fodder needed', () => {
  const both = { mobius: true, amulet: true } // 6->7: 36% each, so 3 cards
  assert.equal(solve('attack', card(6, 4), 7, [stack(3)], both).status, 'yes')
  assert.equal(solve('attack', card(6, 4), 7, [stack(3)], off).status, 'no')
})

test('a large shortfall still finishes', () => {
  assert.notEqual(solve('attack', card(1, 5), 10, [stack(30)], off).status, 'yes')
})
