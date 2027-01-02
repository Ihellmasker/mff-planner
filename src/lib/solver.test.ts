import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chance, idealPlan, solve, solveTo, type Source, type Stack } from './solver'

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

test('ideal plan matches the reference table', () => {
  const { main, cost } = idealPlan('attack', { source: 'summoned' }, { source: 'summoned' }, 3, off)
  assert.deepEqual(main.methods.slice(1, 6), [[1], [1, 1], [1, 1], [1, 1, 2], [1, 1, 1, 1]])
  assert.deepEqual(cost.slice(1, 7).map((c) => c - 1), [0, 1, 3, 5, 9, 13])
  // Ties on cost go to the simplest recipe.
  assert.deepEqual(idealPlan('attack', { source: 'summoned' }, { source: 'summoned' }, 4, off).main.methods[7], [2, 2, 2, 2, 2])
})

test('fodder type picks the rates', () => {
  const { main, fodder } = idealPlan('attack', { source: 'summoned' }, { source: 'dropped' }, 3, off)
  assert.deepEqual(main.methods[1], [1, 1, 1]) // 40% each onto a summoned card
  assert.deepEqual(fodder.methods[1], [1, 1]) // 50% each onto a dropped card
})

// Figures seen in game (user).
const scroll = (level: number) => ({ ...card(level, 2, 'dropped'), shop: true })

test('scrolls fuse as dropped cards with their own name', () => {
  assert.equal(chance('attack', card(6, 4), scroll(2)), 10)
  assert.equal(chance('attack', card(6, 4), scroll(4)), 35)
  assert.equal(chance('attack', scroll(2), scroll(2)), 40) // not the 50% of two identical drops
  assert.deepEqual(idealPlan('attack', { source: 'summoned' }, { source: 'dropped', shop: true }, 3, off).fodder.methods[2], [2, 2, 2])
})

test('a scroll pile that only reaches the max on Mobius Day', () => {
  const pile = [[6, 2], [2, 3], [2, 4]].map(([quantity, level]) => ({ ...scroll(level), quantity }))
  const run = (mobius: boolean) => solveTo('attack', card(6, 3), 4, pile, { mobius, amulet: false }).status
  assert.equal(run(false), 'no')
  assert.equal(run(true), 'yes')
})
