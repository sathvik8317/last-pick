import { expect, test } from 'vitest'
import { clock, pick, start, tick, type Round, type Slot } from './round'
import { beats } from './rules'

const rightSlot = (round: Round) =>
  round.deal.heroes.findIndex((hero) => beats(hero, round.deal.rival)) as Slot
const wrongSlot = (round: Round) => ((rightSlot(round) + 1) % 3) as Slot

/** Makes `count` right picks, each after `took` ms, waiting out the 1 s result after each. */
function winStreak(round: Round, count: number, took = 0): Round {
  for (let i = 0; i < count; i++) {
    const at = round.shownAt + took
    round = tick(pick(round, rightSlot(round), at), at + 1000)
  }
  return round
}

/** A perfect round of 1 s picks, up to the rival shown after `seconds` of picking time. */
const playTo = (seconds: number) => winStreak(start(1), seconds, 1000)

test('an instant first pick scores 150', () => {
  const round = start(1)
  expect(pick(round, rightSlot(round), 0).score).toBe(150)
})

test('the speed bonus falls to 0 over the 6 s timer', () => {
  const round = start(1)
  expect(pick(round, rightSlot(round), 3000).score).toBe(125)
  expect(pick(round, rightSlot(round), 5999).score).toBe(100)
})

test('the multiplier is x2 at 5 in a row, x3 at 10, x4 from 15', () => {
  const gain = (streakBefore: number) => {
    const round = winStreak(start(1), streakBefore)
    return pick(round, rightSlot(round), round.shownAt).score - round.score
  }
  expect([3, 4, 8, 9, 13, 14, 20].map(gain)).toEqual([150, 300, 300, 450, 450, 600, 600])
})

test('a wrong pick scores 0, breaks the streak and says which trait got through', () => {
  const before = winStreak(start(1), 5)
  const after = pick(before, wrongSlot(before), before.shownAt)
  expect(after).toMatchObject({ score: before.score, streak: 0, bestStreak: 5 })
  expect(after.result).toMatchObject({ right: false, missed: before.deal.rival })
})

test('a miss costs one multiplier level, not the whole streak', () => {
  const after = (streak: number) => {
    const round = winStreak(start(1), streak)
    return pick(round, wrongSlot(round), round.shownAt).streak
  }
  expect([4, 5, 9, 10, 12, 15, 23].map(after)).toEqual([0, 0, 0, 5, 5, 10, 10])
})

test('a right result shows for 1 s, ignores more picks, then a new rival comes', () => {
  const first = start(1)
  const picked = pick(first, rightSlot(first), 1000)
  expect(pick(picked, wrongSlot(first), 1100)).toEqual(picked)
  expect(tick(picked, 1999)).toEqual(picked)
  const next = tick(picked, 2000)
  expect(next).toMatchObject({ result: null, shownAt: 2000 })
  expect(next.deal.rival).not.toEqual(first.deal.rival)
})

test('a wrong pick or a timeout shows for 2 s, to leave time to read the reason', () => {
  const first = start(1)
  const wrong = pick(first, wrongSlot(first), 1000)
  expect(pick(wrong, rightSlot(first), 2999)).toEqual(wrong)
  expect(tick(wrong, 3000)).toMatchObject({ result: null, shownAt: 3000 })

  const late = tick(first, 6000)
  expect(tick(late, 7999)).toEqual(late)
  expect(tick(late, 8000)).toMatchObject({ result: null, shownAt: 8000 })
})

test('a timeout scores 0 and costs the same as a wrong pick', () => {
  const before = winStreak(start(1), 10)
  const deadline = before.shownAt + 6000
  expect(tick(before, deadline - 1).streak).toBe(10)
  const after = tick(before, deadline)
  expect(after).toMatchObject({ score: before.score, streak: 5 })
  expect(after.result).toMatchObject({ slot: null, right: false, missed: before.deal.rival })
  expect(pick(before, rightSlot(before), deadline)).toEqual(after)
})

test('the clock counts picking time and stands still while a result shows', () => {
  const first = start(1)
  expect(clock(first, 1500)).toBe(1500)
  const picked = pick(first, rightSlot(first), 1500)
  expect(clock(picked, 2400)).toBe(1500)
  const next = tick(picked, 2500)
  expect(clock(next, 2500)).toBe(1500)
  expect(clock(next, 3000)).toBe(2000)

  const missed = tick(next, 8500) // Too slow, after the whole 6 s.
  expect(clock(missed, 10_000)).toBe(7500)
  expect(clock(tick(missed, 10_500), 10_600)).toBe(7600)
})

test('the pick at 60 s of picking time is refused, even during a pick', () => {
  const round = playTo(59) // 59 s of picking and 59 results of 1 s.
  expect(pick(round, rightSlot(round), 118_999).score).toBeGreaterThan(round.score)
  const refused = pick(round, rightSlot(round), 119_000)
  expect(refused).toMatchObject({ over: true, score: round.score, total: round.total })
  expect(pick(refused, rightSlot(refused), 119_001)).toEqual(refused)
})

test('the result of a last-moment pick still shows to the end', () => {
  const round = playTo(59)
  const last = pick(round, rightSlot(round), 118_999)
  expect(tick(last, 119_998)).toEqual(last)
  expect(tick(last, 120_000)).toMatchObject({ over: true, score: last.score })
})

test('the phase and the time to pick follow the clock', () => {
  const shape = (round: Round) => [round.deal.rival.length, round.deal.heroes[0]!.length]

  expect(shape(playTo(19))).toEqual([1, 1])
  expect(playTo(19).limit).toBe(6000)
  expect(shape(playTo(20))).toEqual([1, 2])
  expect(playTo(39).limit).toBe(5000)
  expect(shape(playTo(40))).toEqual([2, 2])
  expect(playTo(40).limit).toBe(7000)
  expect(playTo(50).limit).toBe(6500)
  expect(playTo(59).limit).toBeCloseTo(6050)
})

test('the same seed and picks give the same round', () => {
  // A pick every 1.5 s, cycling the slots, mixes right, wrong and refused picks.
  const play = (seed: number, frame: number) => {
    let round = start(seed)
    for (let now = 0; now <= 300_000; now += frame) {
      round = tick(round, now)
      if (now % 1500 === 0) round = pick(round, ((now / 1500) % 3) as Slot, now)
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
  round = tick(pick(round, rightSlot(round), 1000), 2000)
  const second = round.deal.rival[0]!
  round = tick(pick(round, wrongSlot(round), 2000 + 2000), 6000)
  const third = round.deal.rival[0]!
  round = tick(round, 6000 + 6000)
  // The timeout counts as a miss, but not towards the average pick time.
  expect(round).toMatchObject({ right: 1, total: 3, bestStreak: 1, averagePick: 1500 })
  expect(round.misses).toEqual({ [second]: 1, [third]: 1 })
})
