import { expect, test } from 'vitest'
import { hold, lower, points, restore, result, roll, score, start, totals, upper } from './game'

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

test('resume keeps the next player’s held dice but rejects broken or out-of-turn saves', () => {
  const next = score(roll(start(), () => 4), 'Hus')
  const saved = hold(roll(next, () => 3), 1)
  expect(restore(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
  expect(restore({ ...saved, cards: [...saved.cards].reverse() })).toBeNull()
  expect(restore({ ...saved, roll: { ...saved.roll, dice: [4, 5, 6, 7, 8] } })).toBeNull()
  expect(restore({ ...saved, cards: [{ Ukjent: [1, 2, 3, 4, 5] }, {}] })).toBeNull()
})

test('only turn 30 settles the match, including a draw or a 63 versus 62 bonus', () => {
  let game = start()
  for (const category of [...lower, ...upper.slice(1), 'Enere'] as const) {
    const face = upper.findIndex(name => name === category) + 1 || 1
    const hand = [face, face, face, 2, 3]
    if (face === 2 || face === 3) hand.splice(3, 2, 4, 5)
    const play = (dice: number[]) => score(roll(game, () => dice.shift()!), category)
    game = play([...hand])
    expect(result(game)).toBeNull()
    if (category === 'Enere') {
      const win = play([1, 1, 3, 4, 5])
      expect(totals(win.cards[0])).toMatchObject({ sum: 63, bonus: 50 })
      expect(totals(win.cards[1])).toMatchObject({ sum: 62, bonus: 0 })
      expect(result(win)).toBe(0)
      expect(roll(win)).toEqual(win)
    }
    game = play(hand)
  }
  expect(result(game)).toBe('draw')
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
  const first = roll(start(), () => 1)
  const allHeld = [0, 1, 2, 3, 4].reduce(hold, first)
  expect(roll(allHeld, () => 6)).toEqual(allHeld)
  const second = roll(hold(allHeld, 2), () => 4)
  expect(second.roll?.dice).toEqual([1, 1, 4, 1, 1])
  const third = roll(hold(second, 0), () => 5)
  expect(third.roll?.dice).toEqual([5, 1, 5, 1, 1])
  expect(hold(third, 0)).toEqual(third)
  expect(roll(third, () => 2)).toEqual(third)
  expect(roll(score(third, 'Sjanse'), () => 6).roll?.dice).toEqual([6, 6, 6, 6, 6])
})

test('players take turns and each can use Sjanse once, only after a roll', () => {
  const empty = start()
  expect(score(empty, 'Sjanse')).toEqual(empty)
  const next = score(roll(empty, () => 2), 'Sjanse')
  expect(next.roll).toBeNull()
  expect(points('Sjanse', next.cards[0].Sjanse!)).toBe(10)
  expect(next.cards[1].Sjanse).toBeUndefined()
  const both = score(roll(next, () => 5), 'Sjanse')
  expect(points('Sjanse', both.cards[1].Sjanse!)).toBe(25)
  const third = roll(both, () => 4)
  expect(score(third, 'Sjanse')).toEqual(third)
})
