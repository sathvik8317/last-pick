// The action sheet at /actions.html. Only the dev server serves it: it is not in the build.
// Each row is one pick, frozen at a few moments. Click a picture to play it.
import './main.css'
import { approach, clearAction, playAction } from './action'
import { heroArt, rivalArt } from './art'
import type { Result, Slot } from './round'
import { beats, TOOL_FOR, type Deal, type Hero, type Rival, type Tool, type Trait } from './rules'

const traits = Object.keys(TOOL_FOR) as Trait[]
const tools = Object.values(TOOL_FOR) as Tool[]
const pairs = traits.flatMap((a, i) => traits.slice(i + 1).map((b): Rival => [a, b]))
const other = (rival: Rival) => tools.find((tool) => !rival.some((trait) => TOOL_FOR[trait] === tool))!

const SHEETS: Record<string, [Rival, Hero | null][]> = {
  right: traits.map((trait) => [[trait], [TOOL_FOR[trait]]]),
  wrong: traits.flatMap((trait) =>
    tools.filter((tool) => tool !== TOOL_FOR[trait]).map((tool): [Rival, Hero] => [[trait], [tool]]),
  ),
  pairs: pairs.map((rival) => [rival, rival.map((trait) => TOOL_FOR[trait])]),
  half: pairs.flatMap((rival): [Rival, Hero][] => rival.map((trait) => [rival, [TOOL_FOR[trait], other(rival)]])),
  late: [[['flying'], null], [['swarm', 'burning'], null]],
}

const query = new URLSearchParams(location.search)
const name = query.get('sheet') ?? 'right'
const from = Number(query.get('from') ?? 0)
const times = (query.get('t') ?? '150,350,500,700,900').split(',').map(Number)
const side = Number(query.get('slot') ?? 0) as Slot

document.querySelector('nav')!.innerHTML = Object.keys(SHEETS)
  .map((sheet) => `<a href="?sheet=${sheet}${sheet === 'right' || sheet === 'pairs' ? '' : '&t=350,600,900,1300,1700'}">${sheet}</a>`)
  .join('')

function show(stage: HTMLElement, rival: Rival, hero: Hero | null, time: number | null): void {
  clearAction(stage)
  const fill: Hero = hero ?? ['net']
  const deal: Deal = { rival, heroes: [fill, fill, fill] }
  stage.innerHTML =
    `<div class="rival"><div class="near">${rivalArt(rival)}</div></div>` +
    `<div class="heroes">${[0, 1, 2].map((slot) => `<button class="hero" data-slot="${slot}">${heroArt(fill)}</button>`).join('')}</div>`
  approach(stage, Number(query.get('gone') ?? 0.5))
  const missed = rival.filter((trait) => !hero || !beats(hero, [trait]))
  const result: Result = { slot: hero && side, right: !missed.length, points: 0, missed, at: 0 }
  playAction(stage, deal, result)
  if (time === null) return
  for (const animation of stage.getAnimations({ subtree: true })) {
    animation.pause()
    animation.currentTime = time
  }
}

for (const [rival, hero] of SHEETS[name]!.slice(from, from + Number(query.get('count') ?? 99))) {
  const row = document.createElement('div')
  row.className = 'row'
  row.innerHTML = `<p>${rival.join(' + ')}<br>with ${hero?.join(' + ') ?? 'nobody'}</p>`
  document.querySelector('main')!.append(row)
  for (const time of times) {
    const stage = document.createElement('div')
    stage.className = 'play'
    stage.onclick = () => show(stage, rival, hero, null)
    row.append(stage)
    show(stage, rival, hero, time)
  }
}
