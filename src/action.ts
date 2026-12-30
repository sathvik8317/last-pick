// Shows what a pick did. It never decides who wins: that is in rules.ts and round.ts.
import { BROKEN_SHIELD, heroArt, PUFF, rivalArt, thrownArt } from './art'
import type { Result } from './round'
import { TOOL_FOR, type Deal, type Tool, type Trait } from './rules'

const still = matchMedia('(prefers-reduced-motion: reduce)')

/** The rival's size when it appears. Full size is when the time to pick runs out. */
const FAR = 0.55

/** Brings the rival closer. `gone` is how much of the time to pick is used, from 0 to 1. */
export function approach(stage: Element, gone: number): void {
  const near = stage.querySelector<HTMLElement>('.near')!
  near.style.transform = still.matches ? '' : `translateY(${-8 * (1 - gone)}%) scale(${FAR + (1 - FAR) * gone})`
}

/** Which way each copy in a swarm goes around a tool. The fourth is in the middle and gets hit. */
const AROUND = [1, -1, 1, 0, -1, 1, -1, 1]

type Spot = { x: number; y: number; size: number }

/**
 * Runs an animation from `at`, for `length` ms, and holds its end. It also holds its start
 * until then, unless `after` is set: that is for a second move of something already moving.
 */
function move(target: Element | null, at: number, length: number, frames: Keyframe[], easing = 'ease-out', after = false): void {
  target?.animate(frames, { delay: at, duration: length, easing, fill: after ? 'forwards' : 'both' })
}

const shift = (x: number, y: number, rest = '') => ({ transform: `translate(${x}px, ${y}px) ${rest}` })

/** A tool in use, in ms from the pick: when it leaves the hero, and when it reaches the rival. */
export type Use = { tool: Tool; at: number; hit: number }

/**
 * Plays one result on the play screen. It fits in the time round.ts gives the result.
 * Returns the tools used, for the sounds.
 */
export function playAction(stage: HTMLElement, deal: Deal, result: Result): Use[] {
  if (still.matches) return []
  const near = stage.querySelector<HTMLElement>('.near')!
  if (result.slot === null) {
    // Too slow: it reaches the player.
    move(near, 0, 350, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }], 'ease-in')
    move(stage, 300, 350, [0, -9, 8, -6, 4, 0].map((x) => shift(x, 0)))
    return []
  }

  const layer = document.createElement('div')
  layer.className = 'action'
  stage.append(layer)
  const origin = layer.getBoundingClientRect()
  const spotOf = (element: Element): Spot => {
    const box = element.getBoundingClientRect()
    return {
      x: box.x + box.width / 2 - origin.x,
      y: box.y + box.height / 2 - origin.y,
      size: Math.min(box.width, box.height),
    }
  }
  const add = (html: string, { x, y, size }: Spot): HTMLElement => {
    const piece = document.createElement('div')
    piece.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`
    piece.innerHTML = html
    layer.append(piece)
    return piece
  }

  const { slot, right, missed } = result
  const hero = deal.heroes[slot]!
  const rival = spotOf(near.querySelector('svg')!)
  const big = rival.size

  // The hero jumps from its card to beside the rival, on the side its card is on.
  const card = stage.querySelector(`[data-slot="${slot}"] svg`)!
  const home = spotOf(card)
  const side = slot === 2 ? 1 : -1
  // On a big screen the card is larger than the rival, so the hero shrinks to leave it in view.
  const shrink = Math.min(1, (big * 0.7) / home.size)
  const edge = home.size * shrink * 0.5
  const x = Math.min(Math.max(rival.x + side * (big * 0.4 + edge * 0.7), edge), origin.width - edge)
  const y = rival.y + big / 2 - edge * 0.5
  const beside = shift(x - home.x, y - home.y, `scale(${shrink})`)
  const jump = [shift(0, 0, 'scale(1)'), { ...shift((x - home.x) * 0.6, y - home.y - edge * 0.6, `scale(${shrink})`), offset: 0.6 }, beside]
  const actor = add(heroArt(hero), home)
  move(card, 0, 1, [{ opacity: 0 }, { opacity: 0 }])
  move(actor, 0, 180, jump)

  // Which tools are used on which traits, in order. A swarm goes last, so that it scatters whole.
  const stopped = deal.rival.filter((trait) => !missed.includes(trait))
  stopped.sort((a, b) => Number(a === 'swarm') - Number(b === 'swarm'))
  const shots: { tool: Tool; trait: Trait; stops: boolean }[] = stopped.map((trait) => ({ tool: TOOL_FOR[trait], trait, stops: true }))
  if (!right) {
    const spare = hero.find((tool) => !stopped.some((trait) => TOOL_FOR[trait] === tool))!
    shots.push({ tool: spare, trait: missed[0]!, stops: false })
  }

  let body = near.querySelector('svg')!
  const redraw = (html: string, at: number) => {
    const before = body
    before.insertAdjacentHTML('afterend', html)
    body = before.nextElementSibling as SVGSVGElement
    move(before, at, 90, [{ opacity: 1 }, { opacity: 0 }])
    move(body, at, 90, [{ opacity: 0 }, { opacity: 1 }])
  }
  const parts = (name: string) => [...body.querySelectorAll(`.p-${name}`)]

  const two = shots.length === 2
  const pace = right ? 380 : 600
  const flight = two ? 170 : 230

  return shots.map(({ tool, trait, stops }, i) => {
    const at = 180 + i * pace
    const hit = at + flight
    const last = i === shots.length - 1

    // The wall stands low and the drill to one side, so the rival stays in view.
    const goal =
      tool === 'wall' ? { x: rival.x, y: rival.y + big * 0.27, size: big * 0.5 }
      : tool === 'drill' ? { x: rival.x + side * big * 0.36, y: rival.y + big * 0.16, size: big * 0.5 }
      : { ...rival, size: big * 0.7 }
    const thrown = add(thrownArt(tool), goal)
    const art = thrown.firstElementChild!
    if (tool === 'drill' && side === 1) (art as SVGElement).style.transform = 'scaleX(-1)'
    // A wall comes up from the ground. Everything else flies from the hero.
    const from = tool === 'wall' ? shift(0, big * 0.5, 'scale(0.6)') : shift(x - goal.x, y - goal.y - edge * 0.3, 'scale(0.25)')
    move(thrown, at, 60, [{ opacity: 0 }, { opacity: 1 }])
    move(art.parentElement, at, flight, [from, shift(0, 0)], 'ease-in')
    move(actor.firstElementChild, at - 60, 200, [{ transform: 'none' }, { transform: `rotate(${side * 9}deg)` }, { transform: 'none' }])

    if (stops) stop(trait, thrown, hit, last)
    else getPast(trait, thrown, hit)
    return { tool, at, hit }
  })

  /** The tool works. `last`: nothing is left, so the rival is beaten. */
  function stop(trait: Trait, thrown: HTMLElement, hit: number, last: boolean): void {
    const length = last ? 950 - hit : 260
    const art = thrown.firstElementChild!
    const fall = (...frames: Keyframe[]) => move(body, hit, length, [{ transform: 'none' }, ...frames])
    const leave = () => move(art, hit + length - 120, 120, [{ opacity: 1 }, { opacity: 0 }])

    if (trait === 'flying') {
      for (const wings of parts('wings')) move(wings, hit, 160, [{ transform: 'none' }, { transform: 'scale(0.35, 0.6)' }])
      const down = last ? big * 0.12 : 0
      move(art, hit, length, [{ transform: 'scale(1.25)' }, { transform: `translateY(${down}px) scale(1.15, ${last ? 0.95 : 1.1})` }])
      if (last) fall({ transform: 'translateY(4%) scale(1.05, 0.9)', offset: 0.4 }, { transform: 'translateY(12%) scale(1.05, 0.72)' })
      else leave()
    } else if (trait === 'shielded') {
      for (const shield of parts('shield')) {
        shield.innerHTML = `<g>${shield.innerHTML}</g><g>${BROKEN_SHIELD}</g>`
        move(shield.firstElementChild, hit + 50, 1, [{ opacity: 1 }, { opacity: 0 }])
        move(shield.lastElementChild, hit + 50, 1, [{ opacity: 0 }, { opacity: 1 }])
        move(shield.querySelector('.p-left'), hit + 60, 330, [{ transform: 'none' }, { transform: 'translate(-60px, 40px) rotate(-50deg)', opacity: 0 }])
        move(shield.querySelector('.p-right'), hit + 60, 330, [{ transform: 'none' }, { transform: 'translate(60px, 40px) rotate(50deg)', opacity: 0 }])
      }
      const push = -side * big * 0.12
      move(art.parentElement!, hit, 200, [shift(0, 0), shift(push, 3), shift(push * 0.5, -3), shift(push, 0)], 'linear')
      move(art, hit + 180, 120, [{ opacity: 1 }, { opacity: 0 }])
      if (last) fall({ transform: 'none', offset: 0.3 }, { transform: `translate(${-side * 12}%, 14%) rotate(${-side * 88}deg)` })
    } else if (trait === 'hidden') {
      move(art, hit, length, [{ transform: 'none' }, { transform: 'translateY(-55%) scale(0.75)', offset: 0.35 }, { transform: 'translateY(-55%) scale(0.75)' }])
      const glow = add('', { ...rival, size: big * 1.15 })
      glow.className = 'glow'
      layer.prepend(glow)
      move(glow, hit, 200, [{ opacity: 0, transform: 'scale(0.3)' }, { opacity: 1, transform: 'none' }])
      if (last) {
        redraw(rivalArt(deal.rival.length > 1 ? [trait] : deal.rival, true), hit + 40)
        // Caught: it freezes, shivers and shrinks.
        fall(...[-3, 3, -3, 3].map((dx) => ({ transform: `translateX(${dx}%)` })), { transform: 'translateY(16%) scale(0.6)' })
      } else {
        move(glow, hit + 240, 150, [{ opacity: 1 }, { opacity: 0 }])
        leave()
      }
    } else if (trait === 'charging') {
      const crash = add(PUFF, { ...rival, y: rival.y + big * 0.05, size: big * 0.6 })
      move(crash, hit + 90, 330, [{ opacity: 0, transform: 'scale(0.3)' }, { opacity: 0.9, offset: 0.3 }, { opacity: 0, transform: 'scale(1.5)' }])
      if (last) {
        fall({ transform: 'scale(1.18)', offset: 0.2 }, { transform: 'translateY(-14%) scale(0.8) rotate(12deg)', offset: 0.5 }, { transform: 'translateY(-4%) rotate(4deg) scale(0.9)' })
        move(art, hit, 300, [{ transform: 'none' }, { transform: 'translateY(6%) scale(1.06, 0.94)' }, { transform: 'none' }])
      } else leave()
    } else if (trait === 'swarm') {
      move(art, hit, 320, [{ transform: 'none', opacity: 1 }, { transform: 'scale(2.4)', opacity: 0 }])
      const middle = { x: rival.x + origin.x, y: rival.y + origin.y }
      for (const copy of parts('copy')) {
        const box = copy.getBoundingClientRect()
        const dx = box.x + box.width / 2 - middle.x
        const dy = box.y + box.height / 2 - middle.y
        // The one in the middle goes straight up. 5 is far, in units of the copy itself.
        const far = Math.hypot(dx, dy) < big * 0.12 ? [0, -400] : [(dx / big) * 900, (dy / big) * 900]
        move(copy, hit, Math.min(length, 420), [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: `translate(${far[0]}px, ${far[1]}px) rotate(${dx < 0 ? -300 : 300}deg)`, opacity: 0 }])
      }
    } else {
      move(art, hit, 260, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }])
      for (const flames of parts('flames')) move(flames, hit, 240, [{ transform: 'none' }, { transform: 'translateY(30px) scale(0.2)', opacity: 0 }])
      const steam = add(PUFF, { ...rival, y: rival.y - big * 0.2, size: big * 0.6 })
      move(steam, hit + 60, last ? 480 : 300, [{ opacity: 0, transform: 'scale(0.5)' }, { opacity: 0.9, offset: 0.3 }, { opacity: 0, transform: 'translateY(-50%) scale(1.2)' }])
      if (last) fall({ transform: 'none', offset: 0.2 }, { transform: 'translateY(6%) scale(1.06, 0.8)', filter: 'brightness(0.6)' })
    }

    // The stopped trait disappears, and what is left comes on.
    if (!last) redraw(rivalArt(deal.rival.filter((other) => other !== trait)), hit + 200)
  }

  /** The tool does not work on this rival, so it comes through. */
  function getPast(trait: Trait, thrown: HTMLElement, hit: number): void {
    const art = thrown.firstElementChild!
    const flip = art.getAttribute('style') ? 'scaleX(-1)' : ''
    const on = -side * big

    if (trait === 'flying') {
      move(body, hit - 130, 260, [{ transform: 'none' }, { transform: 'translateY(-34%)' }])
      move(art, hit, 420, [{ transform: flip || 'none', opacity: 1 }, { transform: `translate(${on * 0.5}px, ${big * 0.45}px) rotate(${-side * 60}deg) ${flip}`, opacity: 0 }])
    } else if (trait === 'shielded') {
      move(body, hit, 160, [{ transform: 'none' }, { transform: `translateX(${-side * 4}%)` }, { transform: 'none' }])
      move(art, hit, 480, [{ transform: flip || 'none', opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: `translate(${-on * 0.6}px, ${-big * 0.4}px) rotate(${side * 260}deg) scale(0.6) ${flip}`, opacity: 0 }])
    } else if (trait === 'hidden') {
      move(body, hit - 130, 260, [{ transform: 'none' }, { transform: `translateX(${-side * 38}%)` }])
      move(art, hit, 420, [{ transform: flip || 'none', opacity: 1 }, { transform: `translateY(${big * 0.35}px) scale(0.8) ${flip}`, opacity: 0 }])
    } else if (trait === 'charging') {
      move(body, hit - 60, 220, [{ transform: 'none' }, { transform: 'scale(1.12)' }])
      move(art, hit, 420, [{ transform: flip || 'none', opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: `translate(${on * 0.8}px, ${-big * 0.5}px) rotate(${-side * 420}deg) scale(0.6) ${flip}`, opacity: 0 }])
    } else if (trait === 'swarm') {
      const copies = parts('copy')
      copies.forEach((copy, i) => {
        if (!AROUND[i]) move(copy, hit, 300, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(60px) scale(0.5)', opacity: 0 }])
        else move(copy, hit - 60, 260, [{ transform: 'none' }, { transform: `translateX(${AROUND[i]! * 70}px)` }])
      })
      move(art, hit, 380, [{ transform: `scale(0.6) ${flip}`, opacity: 1 }, { transform: `translateY(${big * 0.3}px) scale(0.45) ${flip}`, opacity: 0 }])
    } else {
      for (const flames of parts('flames')) move(flames, hit - 40, 340, [{ transform: 'none' }, { transform: 'scale(1.35)' }, { transform: 'scale(1.1)' }])
      move(art, hit, 520, [
        { transform: `scale(0.8) ${flip}`, filter: 'none', opacity: 1 },
        { transform: `scale(0.75) ${flip}`, filter: 'brightness(0.15)', opacity: 1, offset: 0.45 },
        { transform: `translateY(${big * 0.25}px) scale(0.5, 0.2) ${flip}`, filter: 'brightness(0.15)', opacity: 0 },
      ])
    }

    // Then it comes at the player, and the hero is knocked back to its card.
    move(near, hit + 420, 260, [{ transform: near.style.transform }, { transform: 'scale(1.18)' }], 'ease-in', true)
    if (trait === 'flying' || trait === 'hidden') {
      move(body, hit + 420, 260, [{}, { transform: 'none' }], 'ease-in', true)
    }
    move(actor, hit + 520, 260, [beside, shift(0, 0, `rotate(${side * 25}deg)`)], 'ease-in', true)
    move(actor, hit + 780, 100, [shift(0, 0, `rotate(${side * 25}deg)`), shift(0, 0)], 'ease-out', true)
  }
}

/** Removes the pieces of the last action. */
export function clearAction(stage: Element): void {
  stage.querySelector('.action')?.remove()
}
