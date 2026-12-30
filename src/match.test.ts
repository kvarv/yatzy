import { expect, test, vi } from 'vitest'
import { start, totals } from './game'
import { advance, parseMessage, readMatch } from './match'

test('both devices agree on a version and accept only one kind of message at a time', () => {
  const state = { revision: 0, game: start() }
  expect(parseMessage({ version: 1, hello: 'Bjørk' })).toEqual({ hello: 'Bjørk' })
  expect(parseMessage({ version: 1, state })).toEqual({ state })
  expect(parseMessage({ version: 1, action: { type: 'roll' }, revision: 0 }))
    .toEqual({ action: { type: 'roll' }, revision: 0 })
  expect(parseMessage({ version: 2, state })).toBeNull()
  expect(parseMessage({ version: 1, hello: 'Gjest', state })).toBeNull()
  expect(parseMessage({ version: 1, action: { type: 'score', category: 'Ukjent' }, revision: 0 })).toBeNull()
})

test('the host applies each move once, only for the current seat and revision', () => {
  const first = { revision: 0, game: start(['Åse', 'Bjørk'], () => 4) }
  const face = vi.fn(() => 6)
  const score = { type: 'score', category: 'Firere' } as const
  expect(advance(first, 1, 0, score, face)).toBe(first)
  const next = advance(first, 0, 0, score, face)
  expect(totals(next.game.cards[0]).total).toBe(20)
  expect(next.revision).toBe(1)
  expect(advance(next, 1, 0, score, face)).toBe(next)
  const hold = { type: 'hold', index: 2 } as const
  const held = advance(next, 1, 1, hold, face)
  expect(advance(held, 1, 1, hold, face)).toBe(held)
  expect(held.game.roll?.held).toEqual([false, false, true, false, false])
  expect(face).toHaveBeenCalledTimes(5)
  const second = advance(held, 1, 2, { type: 'roll' }, face)
  expect(second.game.roll?.count).toBe(2)
  expect(face).toHaveBeenCalledTimes(9)
})

test('malformed guest actions cannot change the scorecard or advance a revision', () => {
  const match = { revision: 3, game: start() }
  for (const action of [null, { type: 'hold', index: -1 }, { type: 'hold', index: 5 },
    { type: 'hold', index: 1.5 }, { type: 'score', category: 'Ukjent' }, { type: 'restart' }]) {
    expect(advance(match, 0, 3, action)).toBe(match)
  }
})

test('a guest can resume a snapshot but never repairs an invalid snapshot by rolling', () => {
  const match = { revision: 4, game: start() }
  const random = vi.spyOn(Math, 'random')
  try {
    expect(readMatch(JSON.parse(JSON.stringify(match)))).toEqual(match)
    expect(readMatch({ ...match, game: { ...match.game, roll: null } })).toBeNull()
    expect(readMatch({ ...match, game: { ...match.game, computer: true } })).toBeNull()
    expect(readMatch({ ...match, revision: -1 })).toBeNull()
    expect(random).not.toHaveBeenCalled()
  } finally {
    random.mockRestore()
  }
})
