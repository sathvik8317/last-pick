import { beats, deal, type Deal, type Phase, type Rival, type Trait } from './rules'

export const ROUND_MS = 90_000
const RIGHT_RESULT_MS = 700
/** Longer after a wrong pick or a timeout, to leave time to read the reason. */
const MISS_RESULT_MS = 1500

export type Slot = 0 | 1 | 2

export type Result = {
  /** The hero picked, or null when the time ran out. */
  slot: Slot | null
  right: boolean
  points: number
  /** The rival's traits that were not stopped. */
  missed: Rival
  at: number
}

/** All times are in ms since the round started. */
export type Round = {
  /** Where the random numbers have got to. */
  seed: number
  deal: Deal
  shownAt: number
  /** How long this pick may take. */
  limit: number
  /** Set while the result of a pick is showing. */
  result: Result | null
  over: boolean
  score: number
  streak: number
  bestStreak: number
  right: number
  /** Right, wrong and timed out. */
  total: number
  /** Picks made, so without timeouts. */
  picks: number
  averagePick: number
  misses: Partial<Record<Trait, number>>
}

function phaseAt(time: number): Phase {
  return time < 30_000 ? 1 : time < 60_000 ? 2 : 3
}

function limitAt(time: number): number {
  const phase = phaseAt(time)
  if (phase === 1) return 4000
  if (phase === 2) return 3000
  return 5000 - (1000 * (time - 60_000)) / 30_000
}

function nextDeal(seed: number, time: number, last: Rival | null) {
  // mulberry32: a small generator, so a seed always gives the same round.
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const dealt = deal(random, phaseAt(time), last)
  return { seed, deal: dealt, shownAt: time, limit: limitAt(time), result: null }
}

export function start(seed: number): Round {
  return {
    ...nextDeal(seed, 0, null),
    over: false,
    score: 0,
    streak: 0,
    bestStreak: 0,
    right: 0,
    total: 0,
    picks: 0,
    averagePick: 0,
    misses: {},
  }
}

export function multiplierFor(streak: number): number {
  return Math.min(4, 1 + Math.floor(streak / 5))
}

/** Scores a pick, or a timeout when `slot` is null. */
function resolve(round: Round, slot: Slot | null, at: number): Round {
  const hero = slot === null ? [] : round.deal.heroes[slot]!
  const missed = round.deal.rival.filter((trait) => !beats(hero, [trait]))
  const right = missed.length === 0
  const took = at - round.shownAt

  const streak = right ? round.streak + 1 : 0
  const points = right ? (100 + Math.round(50 * (1 - took / round.limit))) * multiplierFor(streak) : 0

  const misses = { ...round.misses }
  for (const trait of missed) misses[trait] = (misses[trait] ?? 0) + 1

  const picks = round.picks + (slot === null ? 0 : 1)
  return {
    ...round,
    result: { slot, right, points, missed, at },
    score: round.score + points,
    streak,
    bestStreak: Math.max(round.bestStreak, streak),
    right: round.right + (right ? 1 : 0),
    total: round.total + 1,
    picks,
    averagePick:
      slot === null ? round.averagePick : round.averagePick + (took - round.averagePick) / picks,
    misses,
  }
}

/** Moves the round on to `now`: timeouts, the next rival, and the end of the round. */
export function tick(round: Round, now: number): Round {
  while (!round.over) {
    const { result } = round
    const next = result
      ? result.at + (result.right ? RIGHT_RESULT_MS : MISS_RESULT_MS)
      : round.shownAt + round.limit
    if (Math.min(next, ROUND_MS) > now) break
    if (next >= ROUND_MS) round = { ...round, over: true }
    else if (result) round = { ...round, ...nextDeal(round.seed, next, round.deal.rival) }
    else round = resolve(round, null, next)
  }
  return round
}

/** Picks a hero. Refused while a result is showing, when too late, and after the round. */
export function pick(round: Round, slot: Slot, now: number): Round {
  round = tick(round, now)
  return round.over || round.result ? round : resolve(round, slot, now)
}
