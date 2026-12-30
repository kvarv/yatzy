import { active, hold, lower, readGame, result, roll, score, upper, type Category, type Game } from './game'

export type Action = { type: 'roll' } | { type: 'hold'; index: number } | { type: 'score'; category: Category }
export type Match = { revision: number; game: Game }
export type Message = { hello: string } | { state: Match } | { revision: number; action: Action }

export function parseMessage(value: unknown): Message | null {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1) return null
  if ('hello' in value && !('state' in value) && !('action' in value)) {
    return typeof value.hello === 'string' && value.hello.length <= 16 ? { hello: value.hello } : null
  }
  if ('state' in value && !('action' in value) && !('hello' in value)) {
    const state = readMatch(value.state)
    return state ? { state } : null
  }
  if ('action' in value && !('state' in value) && !('hello' in value) &&
      'revision' in value && typeof value.revision === 'number' && isAction(value.action)) {
    return { revision: value.revision, action: value.action }
  }
  return null
}

export function readMatch(value: unknown): Match | null {
  if (!value || typeof value !== 'object' || !('game' in value) || !('revision' in value)) return null
  const { revision } = value
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) return null
  const game = readGame(value.game)
  if (!game || game.computer || (!game.roll && result(game) === null)) return null
  return { game, revision }
}

export function apply(game: Game, action: Action, face?: () => number): Game {
  switch (action.type) {
    case 'roll': return roll(game, face)
    case 'hold': return hold(game, action.index)
    case 'score': return score(game, action.category, face)
  }
}

function isAction(value: unknown): value is Action {
  if (!value || typeof value !== 'object' || !('type' in value)) return false
  if (value.type === 'roll') return true
  if (value.type === 'hold' && 'index' in value) {
    const i = value.index
    return typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < 5
  }
  return value.type === 'score' && 'category' in value &&
    [...upper, ...lower].some(row => row === value.category)
}

export function advance(match: Match, seat: 0 | 1, revision: unknown, action: unknown, face?: () => number): Match {
  if (revision !== match.revision || seat !== active(match.game) || !match.game.roll || !isAction(action)) return match
  const game = apply(match.game, action, face)
  return game === match.game ? match : { revision: revision + 1, game }
}
