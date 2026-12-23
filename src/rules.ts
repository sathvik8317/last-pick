export const TOOL_FOR = {
  flying: 'net',
  shielded: 'drill',
  hidden: 'lamp',
  charging: 'wall',
  swarm: 'blast',
  burning: 'hose',
} as const

export type Trait = keyof typeof TOOL_FOR
export type Tool = (typeof TOOL_FOR)[Trait]

/** A rival is its one or two traits. A hero is its one or two tools. */
export type Rival = readonly Trait[]
export type Hero = readonly Tool[]

export function beats(hero: Hero, rival: Rival): boolean {
  return rival.every((trait) => hero.includes(TOOL_FOR[trait]))
}

/** 1: one trait, one tool. 2: one trait, two tools. 3: two traits, two tools. */
export type Phase = 1 | 2 | 3

export type Deal = { rival: Rival; heroes: readonly Hero[] }

const TRAITS = Object.keys(TOOL_FOR) as Trait[]

function shuffle<T>(random: () => number, items: readonly T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/** Deals a rival that differs from `last`, and three heroes of which exactly one beats it. */
export function deal(random: () => number, phase: Phase, last: Rival | null): Deal {
  const size = phase === 3 ? 2 : 1
  let traits: Trait[]
  do {
    traits = shuffle(random, TRAITS)
  } while (last?.length === size && last.every((trait) => traits.slice(0, size).includes(trait)))

  const [a, b, c, d, e, f] = traits.map((trait) => TOOL_FOR[trait]) as [
    Tool, Tool, Tool, Tool, Tool, Tool,
  ]
  // In each phase every dealt tool appears equally often, so the heroes alone never
  // give the answer away: the player has to look at the rival.
  const heroes: Tool[][] =
    phase === 1 ? [[a], [b], [c]]
    : phase === 2 ? [[a, b], [c, d], [e, f]]
    : [[a, b], [a, c], [b, c]]

  return {
    rival: traits.slice(0, size),
    heroes: shuffle(random, heroes.map((hero) => shuffle(random, hero))),
  }
}
