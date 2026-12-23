import { expect, test } from 'vitest'
import { beats, deal, type Phase, type Rival } from './rules'

test('each trait is stopped by its own tool and no other', () => {
  const pairs = [
    ['flying', 'net'],
    ['shielded', 'drill'],
    ['hidden', 'lamp'],
    ['charging', 'wall'],
    ['swarm', 'blast'],
    ['burning', 'hose'],
  ] as const
  for (const [trait, own] of pairs) {
    for (const [, tool] of pairs) {
      expect(beats([tool], [trait])).toBe(tool === own)
    }
  }
})

test('a hero must stop every trait of a pair', () => {
  expect(beats(['net', 'hose'], ['burning', 'flying'])).toBe(true)
  expect(beats(['net', 'drill'], ['burning', 'flying'])).toBe(false)
})

/** A small seeded generator, so a failure here can be repeated. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
}

const sizes = [
  { phase: 1, traits: 1, tools: 1 },
  { phase: 2, traits: 1, tools: 2 },
  { phase: 3, traits: 2, tools: 2 },
] as const

test.each(sizes)('10,000 deals in phase $phase are fair', ({ phase, traits, tools }) => {
  const random = seeded(phase)
  const wins = [0, 0, 0]
  const broken: string[] = []
  const names = (list: readonly string[]) => [...list].sort().join('+')
  let last: Rival | null = null

  for (let i = 0; i < 10_000; i++) {
    const { rival, heroes } = deal(random, phase as Phase, last)
    const winners = heroes.filter((hero) => beats(hero, rival))
    const losers = heroes.filter((hero) => !beats(hero, rival))
    const ok =
      heroes.length === 3 &&
      winners.length === 1 &&
      rival.length === traits &&
      new Set(rival).size === traits &&
      heroes.every((hero) => new Set(hero).size === tools) &&
      new Set(heroes.map(names)).size === 3 &&
      (last === null || names(last) !== names(rival)) &&
      (phase !== 3 ||
        losers.every((hero) => rival.filter((trait) => beats(hero, [trait])).length === 1))
    if (!ok) broken.push(JSON.stringify({ last, rival, heroes }))
    wins[heroes.findIndex((hero) => beats(hero, rival))]!++
    last = rival
  }

  expect(broken).toEqual([])
  // An even split is 3,333 each.
  for (const count of wins) expect(count).toBeGreaterThan(3000)
})
