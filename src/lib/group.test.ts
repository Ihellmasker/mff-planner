import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byAbility } from './group'
import type { OwnedCard } from './types'

let id = 0
const card = (name: string, level: number, role: OwnedCard['role'] = 'fodder', ability = 'Flame Cross'): OwnedCard => ({
  id: ++id, job: 'Mage', card: name.toLowerCase(), fast: false, name, ability, level, role, kind: 'attack', source: 'dropped', element: '', rarity: 3, image: null,
})

test('stacks identical fodder under its ability, never main cards', () => {
  const groups = byAbility([
    card('Fire Dragon', 1),
    card('Amazon', 3, 'main'),
    card('Amazon', 3, 'main'),
    card('Fire Dragon', 3),
    card('fire dragon', 1, 'fodder', 'flame cross'),
    card('Bomb', 1, 'fodder', 'Blizzard'),
  ])
  assert.deepEqual(groups.map((g) => g.ability.toLowerCase()), ['blizzard', 'flame cross'])
  assert.equal(groups[1].mains.length, 2)
  assert.deepEqual(groups[1].stacks.map((s) => [s[0].level, s.length]), [[3, 1], [1, 2]])
})

test('cards with no ability are grouped by element', () => {
  const egg = (element: string) => ({ ...card('Egg', 1, 'main', 'No ability'), element })
  assert.deepEqual(byAbility([egg('Life'), egg('Fire'), egg('Life')]).map((g) => [g.element, g.mains.length]).sort(), [['Fire', 1], ['Life', 2]])
})

test('one ability name in two classes is two groups', () => {
  const groups = byAbility([card('A', 1, 'main'), { ...card('B', 1, 'main'), job: 'Warrior' }])
  assert.deepEqual(groups.map((g) => g.job).sort(), ['Mage', 'Warrior'])
})
