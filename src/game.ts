export const upper = ['Enere', 'Toere', 'Treere', 'Firere', 'Femmere', 'Seksere'] as const
export const lower = ['1 par', '2 par', '3 like', '4 like', 'Liten straight', 'Stor straight', 'Hus', 'Sjanse', 'Yatzy'] as const
export type Category = (typeof upper)[number] | (typeof lower)[number]
export type Card = Partial<Record<Category, number[]>>
export type Names = [string, string]
export const defaultNames: Names = ['Spiller 1', 'Spiller 2']
export const computerName = 'Pip'
export type Game = {
  computer?: true
  names: Names
  cards: [Card, Card]
  roll: { dice: number[]; held: boolean[]; count: number } | null
}

function playerNames(value: unknown): Names {
  const name = (i: number) => {
    const text = Array.isArray(value) ? value[i] : undefined
    return typeof text === 'string' && text.trim() ? text.trim() : defaultNames[i]
  }
  return [name(0), name(1)]
}

export function start(names: Names = defaultNames, face?: () => number): Game {
  return roll({ names: playerNames(names), cards: [{}, {}], roll: null }, face)
}

export function startComputer(name: string, face?: () => number): Game {
  return { ...start([name, computerName], face), computer: true }
}

export function computerTurn(game: Game) {
  return game.computer === true && game.roll !== null && active(game) === 1
}

function isHand(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 5 &&
    value.every(face => Number.isInteger(face) && face >= 1 && face <= 6)
}

function isCard(value: unknown): value is Card {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.entries(value).every(([key, dice]) =>
      [...upper, ...lower].some(category => category === key) && isHand(dice))
}

export function restore(value: unknown, face?: () => number): Game | null {
  const game = readGame(value)
  return game && !game.roll ? roll(game, face) : game
}

export function readGame(value: unknown): Game | null {
  if (!value || typeof value !== 'object' || !('cards' in value) || !('roll' in value)) return null
  const { cards, roll: turn } = value
  if (!Array.isArray(cards) || cards.length !== 2 || !isCard(cards[0]) || !isCard(cards[1])) return null
  const difference = Object.keys(cards[0]).length - Object.keys(cards[1]).length
  if (difference !== 0 && difference !== 1) return null
  const names = playerNames('names' in value ? value.names : undefined)
  const game: Game = { names, cards: [cards[0], cards[1]], roll: null }
  if ('computer' in value && value.computer === true) {
    game.computer = true
    names[1] = computerName
  }
  if (turn === null) return game
  if (result(game) !== null || typeof turn !== 'object' ||
    !('dice' in turn) || !isHand(turn.dice) ||
    !('held' in turn) || !Array.isArray(turn.held) || turn.held.length !== 5 ||
    !turn.held.every(held => typeof held === 'boolean') ||
    !('count' in turn) || typeof turn.count !== 'number' || ![1, 2, 3].includes(turn.count)) return null
  return { ...game, roll: { dice: turn.dice, held: turn.held, count: turn.count } }
}

export function active(game: Game) {
  return Object.keys(game.cards[0]).length === Object.keys(game.cards[1]).length ? 0 : 1
}

export function result(game: Game): 0 | 1 | 'draw' | null {
  if (Object.keys(game.cards[1]).length < upper.length + lower.length) return null
  const [a, b] = game.cards.map(card => totals(card).total)
  return a === b ? 'draw' : a > b ? 0 : 1
}

export function totals(card: Card) {
  const add = (sum: number, category: Category) => {
    const dice = card[category]
    return sum + (dice ? points(category, dice) : 0)
  }
  const sum = upper.reduce(add, 0)
  const bonus = sum >= 63 ? 50 : 0
  const target = upper.reduce((n, category, i) => n + (card[category] ? 3 * (i + 1) : 0), 0)
  const pace = bonus ? null : sum - target
  return { sum, pace, bonus, total: lower.reduce(add, sum + bonus) }
}

export function roll(game: Game, face = () => 1 + Math.floor(Math.random() * 6)): Game {
  const previous = game.roll
  if (result(game) !== null) return game
  if (previous && (previous.count === 3 || previous.held.every(Boolean))) return game
  const held = previous?.held ?? [false, false, false, false, false]
  const dice = held.map((keep, i) => keep && previous ? previous.dice[i] : face())
  return { ...game, roll: { dice, count: (previous?.count ?? 0) + 1, held } }
}

export function hold(game: Game, index: number): Game {
  const turn = game.roll
  if (!turn || turn.count === 3) return game
  const held = turn.held.map((keep, i) => i === index ? !keep : keep)
  return { ...game, roll: { ...turn, held } }
}

export function score(game: Game, category: Category, face?: () => number): Game {
  const player = active(game)
  if (!game.roll || game.cards[player][category]) return game
  const cards: Game['cards'] = [...game.cards]
  cards[player] = { ...cards[player], [category]: game.roll.dice }
  return roll({ ...game, cards, roll: null }, face)
}

export function points(category: Category, dice: number[]) {
  const counts = [0, 0, 0, 0, 0, 0, 0]
  for (const die of dice) counts[die]++
  const matching = (n: number) => n * Math.max(0, counts.findLastIndex(count => count >= n))
  const sum = () => dice.reduce((total, die) => total + die, 0)
  switch (category) {
    case '1 par': return matching(2)
    case '2 par': {
      const pairs = counts.flatMap((count, face) => count >= 2 ? [face] : [])
      return pairs.length === 2 ? 2 * (pairs[0] + pairs[1]) : 0
    }
    case '3 like': return matching(3)
    case '4 like': return matching(4)
    case 'Liten straight': return counts.slice(1, 6).every(Boolean) ? 15 : 0
    case 'Stor straight': return counts.slice(2).every(Boolean) ? 20 : 0
    case 'Hus': return counts.includes(3) && counts.includes(2) ? sum() : 0
    case 'Sjanse': return sum()
    case 'Yatzy': return counts.includes(5) ? 50 : 0
    default: {
      const face = upper.indexOf(category) + 1
      return counts[face] * face
    }
  }
}
