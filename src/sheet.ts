// The art sheet at /art.html. Only the dev server serves it: it is not in the build.
import { heroArt, rivalArt } from './art'
import { TOOL_FOR, type Hero, type Rival, type Tool, type Trait } from './rules'
import { play, unlock, type Sound } from './sound'

const traits = Object.keys(TOOL_FOR) as Trait[]
const tools = Object.values(TOOL_FOR) as Tool[]
const isSamplePair = (pair: Rival) =>
  ['flying hidden', 'shielded burning', 'charging swarm'].includes(pair.join(' '))
const pairs = traits.flatMap((a, i) => traits.slice(i + 1).map((b): Rival => [a, b]))

const rivals = (list: readonly Rival[]) => list.map((rival) => [rival.join(' + '), rivalArt(rival)] as const)
const heroes = (list: readonly Hero[]) => list.map((hero) => [hero.join(' + '), heroArt(hero)] as const)

/** Booth size, then phone size, each in colour and in greyscale. */
function section(title: string, items: readonly (readonly [string, string])[], phone: number): string {
  const cells = items.map(([name, art]) => `<figure>${art}<figcaption>${name}</figcaption></figure>`).join('')
  const rows = [240, phone].flatMap((size) =>
    ['', ' grey'].map((grey) => `<div class="row${grey}" style="--size:${size}px">${cells}</div>`),
  )
  return `<h2>${title}</h2>${rows.join('')}`
}

document.querySelector('main')!.innerHTML =
  section('Six rivals', rivals(traits.map((trait) => [trait])), 160) +
  section('Three pairs', rivals(pairs.filter(isSamplePair)), 160) +
  section('Six tools', heroes(tools.map((tool) => [tool])), 104) +
  section('Heroes with two tools', heroes([['net', 'drill'], ['lamp', 'wall'], ['blast', 'hose']]), 104) +
  section('The other 12 pairs', rivals(pairs.filter((pair) => !isSamplePair(pair))), 160)

const sounds: [string, Sound, number][] = [
  ['Start', 'start', 1], ['Right x1', 'right', 1], ['Right x2', 'right', 2], ['Right x3', 'right', 3],
  ['Right x4', 'right', 4], ['Wrong', 'wrong', 1], ['Too slow', 'late', 1], ['Round over', 'over', 1],
  ...tools.map((tool): [string, Sound, number] => [tool, tool, 1]),
]
for (const [name, sound, multiplier] of sounds) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => {
    unlock()
    play(sound, multiplier)
  }
  document.querySelector('#sounds')!.append(button)
}
