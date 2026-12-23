import { expect, test } from 'vitest'
import { pick, start, tick, type Round, type Slot } from './round'
import { beats } from './rules'

const rightSlot = (round: Round) =>
  round.deal.heroes.findIndex((hero) => beats(hero, round.deal.rival)) as Slot
const wrongSlot = (round: Round) => ((rightSlot(round) + 1) % 3) as Slot

/** Makes `count` instant right picks, waiting out the 0.7 s result after each. */
function winStreak(round: Round, count: number): Round {
  for (let i = 0; i < count; i++) {
    round = tick(pick(round, rightSlot(round), round.shownAt), round.shownAt + 700)
  }
  return round
}

/** A perfect round, up to the first rival shown at or after `time`. */
const playTo = (time: number) => winStreak(start(1), Math.ceil(time / 700))

test('an instant first pick scores 150', () => {
  const round = start(1)
  expect(pick(round, rightSlot(round), 0).score).toBe(150)
})

test('the speed bonus falls to 0 over the 4 s timer', () => {
  const round = start(1)
  expect(pick(round, rightSlot(round), 2000).score).toBe(125)
  expect(pick(round, rightSlot(round), 3999).score).toBe(100)
})

test('the multiplier is x2 at 5 in a row, x3 at 10, x4 from 15', () => {
  const gain = (streakBefore: number) => {
    const round = winStreak(start(1), streakBefore)
    return pick(round, rightSlot(round), round.shownAt).score - round.score
  }
  expect([3, 4, 8, 9, 13, 14, 20].map(gain)).toEqual([150, 300, 300, 450, 450, 600, 600])
})

test('a wrong pick scores 0, resets the streak and says which trait got through', () => {
  const before = winStreak(start(1), 5)
  const after = pick(before, wrongSlot(before), before.shownAt)
  expect(after).toMatchObject({ score: before.score, streak: 0, bestStreak: 5 })
  expect(after.result).toMatchObject({ right: false, missed: before.deal.rival })
})

test('a right result shows for 0.7 s, ignores more picks, then a new rival comes', () => {
  const first = start(1)
  const picked = pick(first, rightSlot(first), 1000)
  expect(pick(picked, wrongSlot(first), 1100)).toEqual(picked)
  expect(tick(picked, 1699)).toEqual(picked)
  const next = tick(picked, 1700)
  expect(next).toMatchObject({ result: null, shownAt: 1700 })
  expect(next.deal.rival).not.toEqual(first.deal.rival)
})

test('a wrong pick or a timeout shows for 1.5 s, to leave time to read the reason', () => {
  const first = start(1)
  const wrong = pick(first, wrongSlot(first), 1000)
  expect(pick(wrong, rightSlot(first), 2499)).toEqual(wrong)
  expect(tick(wrong, 2500)).toMatchObject({ result: null, shownAt: 2500 })

  const late = tick(first, 4000)
  expect(tick(late, 5499)).toEqual(late)
  expect(tick(late, 5500)).toMatchObject({ result: null, shownAt: 5500 })
})

test('a timeout scores 0 and resets the streak', () => {
  const before = winStreak(start(1), 5)
  const deadline = before.shownAt + 4000
  expect(tick(before, deadline - 1).streak).toBe(5)
  const after = tick(before, deadline)
  expect(after).toMatchObject({ score: before.score, streak: 0 })
  expect(after.result).toMatchObject({ slot: null, right: false, missed: before.deal.rival })
  expect(pick(before, rightSlot(before), deadline)).toEqual(after)
})

test('the pick at 90 s is refused, even during a pick', () => {
  const round = playTo(88_000)
  expect(pick(round, rightSlot(round), 89_999).score).toBeGreaterThan(round.score)
  const refused = pick(round, rightSlot(round), 90_000)
  expect(refused).toMatchObject({ over: true, score: round.score, total: round.total })
  expect(pick(refused, rightSlot(refused), 90_001)).toEqual(refused)
})

test('the phase and the time to pick follow the clock', () => {
  const shape = (round: Round) => [round.deal.rival.length, round.deal.heroes[0]!.length]

  expect(shape(playTo(29_000))).toEqual([1, 1])
  expect(playTo(29_000).limit).toBe(4000)
  expect(shape(playTo(30_000))).toEqual([1, 2])
  expect(playTo(30_000).limit).toBe(3000)
  expect(shape(playTo(60_000))).toEqual([2, 2])
  expect(playTo(60_000).limit).toBeGreaterThan(4950)
  expect(playTo(75_000).limit).toBeCloseTo(4500, -2)
  expect(playTo(89_000).limit).toBeLessThan(4050)
  expect(playTo(89_000).limit).toBeGreaterThanOrEqual(4000)
})

test('the same seed and picks give the same round', () => {
  // One pick a second, cycling the slots, mixes right, wrong and refused picks.
  const play = (seed: number, frame: number) => {
    let round = start(seed)
    for (let now = 0; now <= 90_000; now += frame) {
      round = tick(round, now)
      if (now % 1000 === 0) round = pick(round, ((now / 1000) % 3) as Slot, now)
    }
    return round
  }
  const round = play(7, 50)
  expect(round.over).toBe(true)
  expect(play(7, 50)).toEqual(round)
  expect(play(7, 100)).toEqual(round) // The frame rate must not matter.
  expect(play(8, 50)).not.toEqual(round)
})

test('counts what the score card needs', () => {
  let round = start(1)
  round = tick(pick(round, rightSlot(round), 1000), 1700)
  const second = round.deal.rival[0]!
  round = tick(pick(round, wrongSlot(round), 1700 + 2000), 5200)
  const third = round.deal.rival[0]!
  round = tick(round, 5200 + 4000)
  // The timeout counts as a miss, but not towards the average pick time.
  expect(round).toMatchObject({ right: 1, total: 3, bestStreak: 1, averagePick: 1500 })
  expect(round.misses).toEqual({ [second]: 1, [third]: 1 })
})
