import { expect, test, vi } from 'vitest'
import { lower, restore, score, startComputer, totals, upper, type Card, type Category } from './game'
import { computerMove, decide, playMove } from './strategy'

test('planning draws no dice; execution rolls only the loose die and hands over once', () => {
  const face = vi.fn(() => 6)
  const first = startComputer('Åse', () => 3)
  const dice = [6, 6, 2, 6, 6]
  const game = score(first, 'Treere', () => dice.shift()!)
  const move = computerMove(game)!
  expect(move).toEqual({ held: [true, true, false, true, true] })
  expect(computerMove(restore(game)!)).toEqual(move)
  expect(playMove(first, move, face)).toEqual(first)
  expect(face).not.toHaveBeenCalled()
  const next = playMove(game, move, face)
  expect(face).toHaveBeenCalledTimes(1)
  expect(next.roll?.count).toBe(2)
  const bank = computerMove(next)!
  expect(bank).toEqual({ score: 'Yatzy' })
  const human = playMove(next, bank, face)
  expect(totals(human.cards[1]).total).toBe(50)
  expect(human.roll?.count).toBe(1)
  expect(face).toHaveBeenCalledTimes(6)
  expect(computerMove(human)).toBeNull()
})

function remaining(...open: Category[]): Card {
  return Object.fromEntries([...upper, ...lower]
    .filter(row => !open.includes(row))
    .map(row => [row, [1, 2, 3, 4, 5]]))
}

function turn(dice: number[], count: number) {
  return { dice, count, held: dice.map(() => false) }
}

test('bank a Yatzy immediately, but never reuse it on the last roll', () => {
  expect(decide({}, turn([6, 6, 6, 6, 6], 1))).toEqual({ score: 'Yatzy' })
  expect(decide(remaining('4 like'), turn([6, 6, 6, 6, 6], 3))).toEqual({ score: '4 like' })
})

test('Sjanse: a four beats one roll (3.5), but not two attempts (4.25)', () => {
  const card = remaining('Sjanse')
  const dice = [2, 6, 4, 1, 5]
  expect(decide(card, turn(dice, 1))).toEqual({ held: [false, true, false, false, true] })
  expect(decide(card, turn(dice, 2))).toEqual({ held: [false, true, true, false, true] })
  expect(decide(card, turn([4, 6, 5, 6, 4], 2))).toEqual({ score: 'Sjanse' })
})

test('save versatile rows for later rather than take the largest number on the card', () => {
  const dice = [5, 5, 4, 2, 1]
  expect(decide(remaining('1 par', 'Sjanse'), turn(dice, 3))).toEqual({ score: '1 par' })
  expect(decide(remaining('Enere', 'Sjanse'), turn(dice, 3))).toEqual({ score: 'Enere' })
  expect(decide(remaining('Hus', '2 par', 'Sjanse'), turn([6, 6, 6, 5, 5], 2))).toEqual({ score: 'Hus' })
})

test('secure the 50 bonus at 63 instead of taking 22 for two pairs', () => {
  const card = remaining('Seksere', '2 par')
  const final = turn([6, 6, 5, 5, 4], 3)
  expect(decide(card, final)).toEqual({ score: '2 par' })
  // 3 + 6 + 9 + 8 + 25 = 51.
  card.Enere = [1, 1, 1, 2, 2]
  card.Toere = [2, 2, 2, 3, 3]
  card.Treere = [3, 3, 3, 1, 1]
  card.Firere = [4, 4, 1, 2, 3]
  card.Femmere = [5, 5, 5, 5, 5]
  expect(decide(card, final)).toEqual({ score: 'Seksere' })
})

test('on the final turn protect a win or risk a four to beat the opponent', () => {
  const card = remaining('Sjanse')
  expect(decide(card, turn([3, 4, 5, 6, 6], 2), 23)).toEqual({ score: 'Sjanse' })
  expect(decide(card, turn([6, 4, 6, 5, 6], 2), 28)).toEqual({ held: [true, false, true, true, true] })
})
