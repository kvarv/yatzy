import { expect, test, vi } from 'vitest'
import { computerTurn, hold, lower, points, restore, result, roll, score, start, startComputer, totals, upper } from './game'

test('only a computer match automates the second seat, including after a reload', () => {
  const human = startComputer(' Åse ', () => 2)
  expect(human.names).toEqual(['Åse', 'Pip'])
  expect(computerTurn(human)).toBe(false)
  const robot = hold(score(human, 'Toere', () => 5), 3)
  expect(computerTurn(robot)).toBe(true)
  const resumed = restore(JSON.parse(JSON.stringify(robot)))!
  expect(resumed).toEqual(robot)
  expect(computerTurn(resumed)).toBe(true)
  expect(computerTurn(score(resumed, 'Femmere'))).toBe(false)
  const duo = score(start(['Åse', 'Pip']), 'Toere')
  expect(computerTurn(restore(duo)!)).toBe(false)
})

test('chosen names survive a handoff and a reload, with a default for a blank name', () => {
  const game = start(['  Åse Øy  ', '   '])
  expect(game.names).toEqual(['Åse Øy', 'Spiller 2'])
  const next = hold(score(game, 'Sjanse'), 0)
  expect(next.names).toEqual(game.names)
  expect(restore(JSON.parse(JSON.stringify(next)))).toEqual(next)
  expect(restore({ ...next, names: ['Åse Øy', null] })).toEqual(next)
})

test('older saves receive default names without losing scores, dice or holds', () => {
  const cards = [{ Sjanse: [3, 3, 5, 1, 5] }, {}]
  const turn = { dice: [6, 6, 4, 1, 4], count: 2, held: [false, true, false, false, false] }
  const face = vi.fn(() => 1)
  expect(restore({ cards, roll: turn }, face)).toEqual({
    names: ['Spiller 1', 'Spiller 2'], cards, roll: turn,
  })
  expect(face).not.toHaveBeenCalled()
})

test('the opening dice are a real first roll that can score immediately', () => {
  const faces = [5, 2, 6, 3, 4]
  const face = vi.fn(() => faces.shift()!)
  const first = start(undefined, face)
  expect(first.roll?.count).toBe(1)
  expect(face).toHaveBeenCalledTimes(5)
  expect(totals(score(first, 'Stor straight').cards[0]).total).toBe(20)
})

test('bonus pace counts only recorded upper rows and stops at 63 for each player', () => {
  let game = start()
  const take = (category: (typeof upper)[number], ...dice: number[]) => {
    game = score(roll(game, () => dice.shift()!), category)
  }
  take('Seksere', 6, 6, 6, 6, 2)
  expect(totals(game.cards[0])).toEqual({ sum: 24, pace: 6, bonus: 0, total: 24 })
  expect(totals(roll(game, () => 6).cards[1]).pace).toBe(0)
  take('Firere', 2, 2, 2, 2, 2)
  take('Femmere', 5, 5, 1, 2, 3)
  expect(totals(game.cards[0]).pace).toBe(1)
  expect(totals(game.cards[1]).pace).toBe(-12)
  take('Toere', 2, 2, 2, 3, 3)
  take('Firere', 4, 4, 4, 4, 4)
  take('Enere', 1, 1, 1, 3, 3)
  take('Treere', 3, 3, 3, 2, 2)
  expect(totals(game.cards[0])).toEqual({ sum: 63, pace: null, bonus: 50, total: 113 })
  expect(totals(game.cards[1])).toEqual({ sum: 9, pace: -12, bonus: 0, total: 9 })
})

test('resume rolls once for a legacy empty turn but never replaces rolls 1–3 or held dice', () => {
  const cards = [{ Seksere: [6, 6, 6, 6, 3] }, {}]
  const face = vi.fn(() => 4)
  const migrated = restore({ cards, roll: null }, face)!
  expect(migrated.cards).toEqual(cards)
  expect(migrated.roll?.count).toBe(1)
  let game = hold(migrated, 1)
  for (let count = 1; count <= 3; count++) {
    expect(restore(JSON.parse(JSON.stringify(game)), face)).toEqual(game)
    expect(face).toHaveBeenCalledTimes(5)
    game = roll(game, () => 2)
  }
})

test('resume rejects broken or out-of-turn saves', () => {
  const saved = hold(score(start(undefined, () => 4), 'Hus'), 1)
  expect(restore(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
  expect(restore({ ...saved, cards: [...saved.cards].reverse() })).toBeNull()
  expect(restore({ ...saved, roll: { ...saved.roll, dice: [4, 5, 6, 7, 8] } })).toBeNull()
  expect(restore({ ...saved, cards: [{ Ukjent: [1, 2, 3, 4, 5] }, {}] })).toBeNull()
})

test('only turn 30 settles the match, including a draw or a 63 versus 62 bonus', () => {
  let game = start()
  const nextFace = vi.fn(() => 3)
  for (const category of [...lower, ...upper.slice(1), 'Enere'] as const) {
    const face = upper.findIndex(name => name === category) + 1 || 1
    const hand = [face, face, face, 2, 3]
    if (face === 2 || face === 3) hand.splice(3, 2, 4, 5)
    const play = (dice: number[]) => score(roll(game, () => dice.shift()!), category, nextFace)
    game = play([...hand])
    expect(result(game)).toBeNull()
    if (category === 'Enere') {
      nextFace.mockClear()
      const win = play([1, 1, 3, 4, 5])
      expect(totals(win.cards[0])).toMatchObject({ sum: 63, bonus: 50 })
      expect(totals(win.cards[1])).toMatchObject({ sum: 62, bonus: 0 })
      expect(result(win)).toBe(0)
      expect(roll(win)).toEqual(win)
    }
    game = play(hand)
  }
  expect(result(game)).toBe('draw')
  expect(game.roll).toBeNull()
  expect(restore(game, nextFace)).toEqual(game)
  expect(nextFace).not.toHaveBeenCalled()
})

test('the paper card offers the documented points for the same hand', () => {
  const offers = (dice: number[]) => [...upper, ...lower].map(category => points(category, dice))
  expect(offers([6, 6, 6, 5, 5])).toEqual([0, 0, 0, 0, 10, 18, 12, 22, 18, 0, 0, 0, 28, 28, 0])
  expect(points('2 par', [3, 3, 3, 3, 1])).toBe(0)
  expect(points('Hus', [1, 1, 1, 2, 2])).toBe(7)
  expect(offers([2, 5, 2, 3, 5])).toEqual([0, 4, 3, 0, 10, 0, 10, 14, 0, 0, 0, 0, 0, 17, 0])
  expect(offers([5, 5, 5, 5, 5])).toEqual([0, 0, 0, 0, 25, 0, 10, 0, 15, 20, 0, 0, 0, 25, 50])
  expect(points('4 like', [1, 1, 6, 1, 1])).toBe(4)
  expect(points('Liten straight', [4, 2, 3, 1, 5])).toBe(15)
  expect(points('Stor straight', [6, 3, 2, 5, 4])).toBe(20)
})

test('only loose dice change; release a die before the third and final roll', () => {
  const first = start(undefined, () => 1)
  const allHeld = [0, 1, 2, 3, 4].reduce(hold, first)
  expect(roll(allHeld, () => 6)).toEqual(allHeld)
  const second = roll(hold(allHeld, 2), () => 4)
  expect(second.roll?.dice).toEqual([1, 1, 4, 1, 1])
  const third = roll(hold(second, 0), () => 5)
  expect(third.roll?.dice).toEqual([5, 1, 5, 1, 1])
  expect(hold(third, 0)).toEqual(third)
  expect(roll(third, () => 2)).toEqual(third)
  expect(score(third, 'Sjanse', () => 6).roll?.dice).toEqual([6, 6, 6, 6, 6])
})

test('a score gives the next player exactly one fresh hand; reused rows do not roll', () => {
  const face = vi.fn(() => 5)
  const next = score(hold(start(undefined, () => 2), 0), 'Sjanse', face)
  expect(next.roll?.count).toBe(1)
  expect(next.roll?.held).toEqual([false, false, false, false, false])
  expect(face).toHaveBeenCalledTimes(5)
  expect(points('Sjanse', next.cards[0].Sjanse!)).toBe(10)
  expect(next.cards[1].Sjanse).toBeUndefined()
  const both = score(next, 'Sjanse', face)
  expect(points('Sjanse', both.cards[1].Sjanse!)).toBe(25)
  expect(score(both, 'Sjanse', face)).toEqual(both)
  expect(face).toHaveBeenCalledTimes(10)
})
