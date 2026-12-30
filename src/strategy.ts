import { computerTurn, lower, points, roll, score, totals, upper, type Card, type Category, type Game } from './game'

type Turn = NonNullable<Game['roll']>
export type Move = { score: Category } | { held: boolean[] }
const categories = [...upper, ...lower]

export function computerMove(game: Game): Move | null {
  if (!computerTurn(game) || !game.roll) return null
  const [human, robot] = game.cards
  const last = Object.keys(human).length === categories.length
  return decide(robot, game.roll, last ? totals(human).total - totals(robot).total : undefined)
}

export function playMove(game: Game, move: Move, face?: () => number): Game {
  if (!computerTurn(game) || !game.roll) return game
  if ('score' in move) return score(game, move.score, face)
  return roll({ ...game, roll: { ...game.roll, held: move.held } }, face)
}

// Approximate later upper rows as separate turns, each targeting its own face on all three rolls.
function bonusChances(faces: number[]) {
  const miss = (5 / 6) ** 3
  const distribution = new Float64Array(64)
  distribution[0] = 1
  for (const face of faces) {
    for (let die = 0; die < 5; die++) {
      for (let sum = 62; sum >= 0; sum--) {
        distribution[Math.min(63, sum + face)] += distribution[sum] * (1 - miss)
        distribution[sum] *= miss
      }
    }
  }
  for (let i = 62; i >= 0; i--) distribution[i] += distribution[i + 1]
  return distribution
}

function evaluateRolls(values: Float64Array, draws: number[][], holds: number[][], rolls: number) {
  for (let left = rolls; left > 0; left--) {
    // Average one die at a time so every ordered outcome has equal probability.
    for (let i = draws.length - 1; i >= 0; i--) {
      let sum = 0
      for (const child of draws[i]) sum += values[child]
      values[i] = sum / 6
    }
    if (left === 1) return
    for (let i = 0; i < holds.length; i++) {
      const hand = draws.length + i
      for (const subset of holds[i]) values[hand] = Math.max(values[hand], values[subset])
    }
  }
}

function buildHands() {
  const hands: number[][] = [[]]
  for (const dice of hands) {
    if (dice.length === 5) break
    for (let face = dice.at(-1) ?? 1; face <= 6; face++) hands.push([...dice, face])
  }
  const ids = new Map(hands.map((dice, id) => [dice.join(''), id]))
  const idOf = (dice: number[]) => ids.get(dice.toSorted().join(''))!
  const first = hands.findIndex(dice => dice.length === 5)
  const draws = hands.slice(0, first).map(dice =>
    [1, 2, 3, 4, 5, 6].map(face => idOf([...dice, face])))
  const holds = hands.slice(first).map(dice => {
    const subsets = new Set<number>()
    for (let mask = 0; mask < 31; mask++) {
      subsets.add(idOf(dice.filter((_, i) => mask & (1 << i))))
    }
    return [...subsets]
  })
  const rows = categories.map(category => {
    const scores = hands.map(dice => dice.length === 5 ? points(category, dice) : 0)
    // The cost of spending a row is its expected score with a fresh, dedicated turn.
    const values = Float64Array.from(scores)
    evaluateRolls(values, draws, holds, 3)
    return { category, scores, cost: values[0] }
  })
  return { hands, idOf, first, draws, holds, rows }
}

let table: ReturnType<typeof buildHands> | undefined

export function decide(card: Card, turn: Turn, pointsToTie?: number): Move {
  const { hands, idOf, first, draws, holds, rows } = table ??= buildHands()
  const current = idOf(turn.dice)
  const values = new Float64Array(hands.length).fill(-Infinity)
  const needed = Math.max(0, 63 - totals(card).sum)
  const faces = upper.flatMap((row, i) => card[row] ? [] : [i + 1])
  const future = bonusChances(faces)
  let score: Category | undefined
  for (const { category, scores, cost } of rows) {
    if (card[category]) continue
    const face = upper.findIndex(row => row === category) + 1
    const chances = face ? bonusChances(faces.filter(f => f !== face)) : future
    for (let i = first; i < hands.length; i++) {
      const bonus = needed ? 50 * chances[Math.max(0, needed - (face ? scores[i] : 0))] : 0
      const gain = scores[i] + bonus
      const value = pointsToTie === undefined ? gain - cost
        : Math.sign(gain - pointsToTie) + gain * 1e-7
      if (value > values[i]) {
        values[i] = value
        if (i === current) score = category
      }
    }
  }
  if (!score) throw Error('Ingen ledige rader')
  if (turn.count === 3 || (pointsToTie !== undefined && values[current] >= 1)) return { score }

  let best = values[current]
  let keep: number | undefined
  evaluateRolls(values, draws, holds, 3 - turn.count)
  for (const subset of holds[current - first]) {
    if (values[subset] > best + 1e-9) {
      best = values[subset]
      keep = subset
    }
  }
  if (keep === undefined) return { score }
  const held = [...hands[keep]]
  return { held: turn.dice.map(face => {
    const index = held.indexOf(face)
    if (index < 0) return false
    held.splice(index, 1)
    return true
  }) }
}
