import './art.css'
import type { Hero, Rival, Tool, Trait } from './rules'

const INK = '#15171c'
const PALE = '#f2efe6'
const SUIT = '#8b929e'

/** Muted, and never shared with a tool, so colour does not give the answer away. */
const COLOUR: Record<Trait, string> = {
  flying: '#6f93b8',
  shielded: '#7d9a86',
  hidden: '#a99bc4',
  charging: '#b0706a',
  swarm: '#a3945c',
  burning: '#b5794a',
}

const eyes = (left: string, right: string) =>
  `<g fill="${PALE}" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${left}${right}</g>`
const pupils = (x: number, y: number, r = 4) =>
  `<g fill="${INK}"><circle cx="${-19 + x}" cy="${y}" r="${r}"/><circle cx="${19 + x}" cy="${y}" r="${r}"/></g>`
const line = (d: string, width = 5, colour = INK) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

/** Eyes stay above y = 2, so they still show over a shield. */
const FACE: Record<Trait, string> = {
  // Smug: half-closed eyes, one-sided smile.
  flying:
    eyes('<path d="M-31 -14H-7Q-8 0 -19 0T-31 -14Z"/>', '<path d="M7 -14H31Q30 0 19 0T7 -14Z"/>') +
    pupils(0, -8) + line('M-12 16Q8 24 20 8'),
  // Wary: round eyes, looking sideways.
  shielded:
    eyes('<circle cx="-19" cy="-10" r="12"/>', '<circle cx="19" cy="-10" r="12"/>') + pupils(6, -10, 5),
  // Sneaky: narrow slits and a long smirk.
  hidden:
    eyes('<path d="M-34 -12L-6 -5Q-18 5 -34 -12Z"/>', '<path d="M34 -12L6 -5Q18 5 34 -12Z"/>') +
    pupils(2, -5, 3) + line('M-22 12Q4 28 26 6', 5, PALE),
  // Angry: heavy brows and gritted teeth.
  charging:
    eyes('<path d="M-32 -18L-6 -5Q-12 4 -21 2T-32 -18Z"/>', '<path d="M32 -18L6 -5Q12 4 21 2T32 -18Z"/>') +
    pupils(0, -5) + line('M-36 -23L-6 -9M36 -23L6 -9', 7) +
    `<path d="M-20 12H20V25H-20Z" fill="${PALE}" stroke="${INK}" stroke-width="4"/>` + line('M-7 12V25M7 12V25', 3),
  // Manic: mismatched eyes and a huge grin.
  swarm:
    eyes('<circle cx="-19" cy="-10" r="13"/>', '<circle cx="19" cy="-10" r="9"/>') + pupils(0, -10) +
    `<path d="M-26 9H26Q18 33 0 33T-26 9Z" fill="${INK}"/><path d="M-19 9L-12 18L-5 9ZM5 9L12 18L19 9Z" fill="${PALE}"/>`,
  // Hot: wide furious eyes, panting with the tongue out.
  burning:
    eyes('<path d="M-33 -18L-6 -10Q-8 3 -19 3T-33 -18Z"/>', '<path d="M33 -18L6 -10Q8 3 19 3T33 -18Z"/>') +
    pupils(0, -7, 3) +
    `<ellipse cx="0" cy="19" rx="16" ry="11" fill="${INK}"/><path d="M-8 20H8V31Q0 39 -8 31Z" fill="${PALE}"/>`,
}

/** In a pair, the face and body colour come from whichever trait is first here. */
const FACE_ORDER: readonly Trait[] = ['charging', 'burning', 'hidden', 'flying', 'shielded', 'swarm']

const BODY =
  'M-46 48L-54 28Q-58 -4 -38 -24L-44 -46L-22 -35Q0 -42 22 -35L44 -46L38 -24Q58 -4 54 28L46 48L33 37L21 48L10 38H-10L-21 48L-33 37Z'
const WING = 'M48 -6L58 -66Q84 -62 96 -28Q84 -30 80 -8Q70 -16 64 10Q58 0 48 6Z'
const WING_BONES = 'M58 -64L80 -10M58 -64L64 6'
const FLAMES =
  'M-50 18Q-76 -18 -56 -54Q-50 -38 -38 -38Q-46 -70 -16 -94Q-16 -70 0 -62Q4 -78 24 -86Q18 -62 38 -40Q50 -44 54 -62Q76 -20 50 18Q0 50 -50 18Z'

const SHIELD_EDGE = `fill="#c3cbc6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"`

/** The shield after the drill has been through it. */
export const BROKEN_SHIELD =
  `<g class="p-left"><path d="M-46 4Q-20 6 0 -1L-7 18L6 34L0 66Q-42 50 -46 24Z" ${SHIELD_EDGE}/></g>` +
  `<g class="p-right"><path d="M46 4Q20 6 0 -1L-7 18L6 34L0 66Q42 50 46 24Z" ${SHIELD_EDGE}/></g>`

/**
 * One rival, standing at the bottom of a box from -100 to 100. `lit` shows a hidden one
 * under the lamp. The `p-` classes are the parts that action.ts moves.
 */
function creature(rival: Rival, lit: boolean): string {
  const has = (trait: Trait) => rival.includes(trait) && !(lit && trait === 'hidden')
  const lead = FACE_ORDER.find((trait) => rival.includes(trait))!
  const skin = has('hidden')
    ? `fill="${COLOUR.hidden}" fill-opacity="0.14" stroke="${PALE}" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"`
    : `fill="${COLOUR[lead]}" stroke="${INK}" stroke-width="4"`
  const bones = line(WING_BONES, 4, has('hidden') ? PALE : INK)
  const wing = `<g class="art-flap"><path d="${WING}" ${skin} stroke-linejoin="round"/>${bones}</g>`

  const parts = [
    has('burning') &&
      `<g class="p-flames"><g class="art-flicker"><path d="${FLAMES}" fill="#c9713a"/><path d="M-34 0Q-44 -30 -14 -66Q-10 -50 4 -46Q14 -52 20 -62Q24 -42 34 -26Q46 -4 24 10Q0 24 -24 10Q-32 6 -34 0Z" fill="#ecc98a"/></g></g>`,
    has('charging') &&
      `<g class="art-rush" stroke="${PALE}" stroke-width="7" stroke-linecap="round"><path d="M64 10H88M62 27H80M60 44H86"/></g>`,
    has('flying') && `<g class="p-wings">${wing}<g transform="scale(-1 1)">${wing}</g></g>`,
    `<path d="${BODY}" ${skin} stroke-linejoin="round"/>`,
    FACE[lead],
    has('charging') &&
      `<path d="M-15 -26Q-22 -62 -56 -80Q-6 -82 15 -28Q0 -18 -15 -26Z" fill="${PALE}" stroke="${INK}" stroke-width="4"/>` +
        line('M-21 -46L0 -54M-31 -61L-14 -70', 4),
    has('shielded') &&
      `<g class="p-shield"><path d="M-46 4Q-20 6 0 -1Q20 6 46 4V24Q42 50 0 66Q-42 50 -46 24Z" ${SHIELD_EDGE}/>` +
        `<path d="M-36 13Q-16 14 0 9Q16 14 36 13V24Q32 43 0 55Q-32 43 -36 24Z" fill="none" stroke="${INK}" stroke-width="4"/>` +
        `<circle cy="29" r="9" fill="${INK}"/></g>`,
  ].filter(Boolean)

  const lean = has('charging') ? ' rotate(-10)' : ''
  return (
    `<ellipse cy="86" rx="${has('flying') ? 26 : 50}" ry="6" fill="#000" fill-opacity="0.45"/>` +
    `<g transform="translate(0 ${has('flying') ? 6 : 34})${lean}">${parts.join('')}</g>`
  )
}

/** x, y and size of each copy in a swarm, back to front. */
const SWARM = [
  [0, -68, 0.32], [-64, -48, 0.32], [64, -48, 0.32], [0, -4, 0.5],
  [-66, 14, 0.32], [66, 14, 0.32], [-34, 66, 0.32], [34, 66, 0.32],
] as const

const svg = (label: string, inside: string) =>
  `<svg viewBox="-100 -100 200 200" role="img" aria-label="${label}">${inside}</svg>`

export function rivalArt(rival: Rival, lit = false): string {
  const copies = rival.includes('swarm')
    ? SWARM.map(
        ([x, y, size], i) =>
          `<g transform="translate(${x} ${y}) scale(${size})"><g class="p-copy"><g class="art-bob" style="animation-delay:${-i * 0.23}s">${creature(rival, lit)}</g></g></g>`,
      ).join('')
    : creature(rival, lit)
  return svg(`Rival: ${rival.join(' and ')}`, copies)
}

const stroke = (d: string, width: number, colour = PALE) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

/** Each tool fills a box from -50 to 50. */
const TOOL: Record<Tool, string> = {
  net:
    `<path d="M-10 18L-46 -32Q0 -56 46 -32L10 18Z" fill="${INK}"/>` +
    stroke('M-10 18L-46 -32Q0 -56 46 -32L10 18M-3 18L-16 -42M3 18L16 -42M-35 -16Q0 -32 35 -16M-23 1Q0 -9 23 1', 4) +
    `<g fill="${PALE}"><circle cx="-45" cy="-32" r="6"/><circle cx="45" cy="-32" r="6"/><path d="M-16 16H16L12 50H-12Z" stroke="${INK}" stroke-width="3"/></g>`,
  drill:
    `<g fill="${PALE}" stroke="${INK}" stroke-width="4" stroke-linejoin="round">` +
    '<path d="M-38 -4H-16L-20 34H-42Z"/><path d="M-48 32H-12V48H-48Z"/>' +
    '<path d="M8 -27H34L50 -17L34 -7H8Z"/><path d="M-48 -36H-2V2H-48Z"/><path d="M-4 -30H10V-4H-4Z"/></g>' +
    stroke('M16 -9L22 -25M27 -9L33 -25M-40 -24H-24M-40 -14H-24', 4, INK),
  lamp:
    `<circle cy="-4" r="26" fill="${INK}"/>` +
    `<g class="art-pulse">${stroke('M-32 -4H-46M32 -4H46M-23 -27L-33 -37M23 -27L33 -37M0 -36V-50', 6)}</g>` +
    `<g fill="${PALE}" stroke="${INK}" stroke-width="3"><path d="M-12 32V18A24 24 0 1 1 12 18V32Z"/><path d="M-13 32H13V41H-13Z"/><path d="M-8 41H8V49H-8Z"/></g>`,
  wall:
    `<path d="M-50 -40H50V46H-50Z" fill="${INK}"/><g fill="${PALE}">` +
    [-36, -9, 18].map((y, i) =>
      i === 1
        ? `<path d="M-46 ${y}h20v23h-20ZM-21 ${y}h42v23h-42ZM26 ${y}h20v23h-20Z"/>`
        : `<path d="M-46 ${y}h43v23h-43ZM3 ${y}h43v23h-43Z"/>`,
    ).join('') + '</g>',
  blast:
    `<path d="M0 -19L5 -7L17 -10L10 0L17 10L5 7L0 19L-5 7L-17 10L-10 0L-17 -10L-5 -7Z" fill="${PALE}"/>` +
    // Broken rings: whole ones look like a target.
    `<g class="art-pulse">${stroke('M-20 -20A28 28 0 0 1 20 -20M-20 20A28 28 0 0 0 20 20', 7)}` +
    `${stroke('M-33 -33A47 47 0 0 1 33 -33M-33 33A47 47 0 0 0 33 33', 7)}` +
    `${stroke('M-34 -12A36 36 0 0 0 -34 12M34 -12A36 36 0 0 1 34 12', 7)}</g>`,
  hose:
    stroke('M-28 -16Q-48 -14 -44 6', 17, INK) +
    stroke('M-28 -16Q-52 -14 -42 28A17 17 0 1 0 -8 28A17 17 0 0 0 -42 28M-25 45H0', 9) +
    `<path d="M-30 -28L-4 -23L2 -30V-2L-4 -9L-30 -4Z" fill="${PALE}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<g class="art-rush">${stroke('M12 -24Q28 -38 46 -36M14 -16Q36 -20 48 -4M12 -8Q26 -4 30 12', 7)}` +
    `<path d="M46 8Q56 24 46 28Q36 24 46 8ZM28 24Q38 40 28 44Q18 40 28 24Z" fill="${PALE}"/></g>`,
}

/** Tall and upright, chest out, feet planted wide, in a cape: nothing like the squat rivals. */
const SOLDIER =
  `<ellipse cy="88" rx="46" ry="6" fill="#000" fill-opacity="0.45"/>` +
  `<g fill="${SUIT}" stroke="${INK}" stroke-width="4" stroke-linejoin="round">` +
  '<path d="M-18 12H0L-14 76L-12 87H-44L-38 74Z"/><path d="M18 12H0L14 76L12 87H44L38 74Z"/>' +
  '<path d="M-36 -46Q-20 -58 0 -54Q20 -58 36 -46L17 18H-17Z"/><path d="M-14 -96H14V-68L7 -56H-7L-14 -68Z"/></g>' +
  `<path d="M-18 9H18V19H-18Z" fill="${INK}"/>` +
  `<path d="M-15 -86L0 -80L15 -86V-74L0 -69L-15 -74Z" fill="${INK}"/><path d="M-11 -80L0 -76L11 -80V-77L0 -73L-11 -77Z" fill="${PALE}"/>`

/** Darker than the suit, so the tools still stand out most. */
const CAPE = `<path d="M-30 -50H30L46 66Q32 58 22 68Q10 58 0 66Q-10 58 -22 68Q-32 58 -46 66Z" fill="#4b515d" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`

const arm = (d: string) => stroke(d, 21, INK) + stroke(d, 14, SUIT)

export function heroArt(hero: Hero): string {
  const [first, second] = hero
  const body = second
    ? `${CAPE}${arm('M-30 -40L-56 -4')}${arm('M30 -40L56 -4')}${SOLDIER}` +
      `<g transform="translate(-55 0) scale(-0.86 0.86)">${TOOL[first!]}</g><g transform="translate(55 0) scale(0.86)">${TOOL[second]}</g>`
    : // One fist on the hip, the other arm holding the tool out.
      `<g transform="translate(-48 0)">${CAPE}${arm('M30 -40L62 0')}${arm('M-29 -39L-40 -12L-18 8')}${SOLDIER}</g>` +
      `<g transform="translate(38 0) scale(1.2)">${TOOL[first!]}</g>`
  return svg(`Hero: ${hero.join(' and ')}`, body)
}

const DROP = 'M0 -20Q16 2 0 14Q-16 2 0 -20Z'

/** What leaves the hero's hands. The net and the water look different once they are in the air. */
const THROWN: Partial<Record<Tool, string>> = {
  net:
    stroke('M-44 -10Q-40 -46 0 -46Q40 -46 44 -10L36 40Q0 52 -36 40ZM-22 -40Q-26 0 -18 45M0 -46V48M22 -40Q26 0 18 45M-43 -14Q0 -4 43 -14M-40 14Q0 24 40 14', 4) +
    `<g fill="${PALE}"><circle cx="-36" cy="40" r="6"/><circle cx="0" cy="48" r="6"/><circle cx="36" cy="40" r="6"/></g>`,
  hose:
    `<g fill="#9cc4de" stroke="${INK}" stroke-width="3">` +
    [[0, 0, 1.5], [-28, -18, 0.9], [28, -14, 1], [-22, 24, 1], [24, 26, 0.8]].map(
      ([x, y, size]) => `<path transform="translate(${x} ${y}) scale(${size})" d="${DROP}"/>`,
    ).join('') + '</g>',
}

export function thrownArt(tool: Tool): string {
  return `<svg viewBox="-55 -55 110 110" aria-hidden="true">${THROWN[tool] ?? TOOL[tool]}</svg>`
}

/** Three puffs: steam, dust or a crash, depending on where it is used. */
export const PUFF =
  `<svg viewBox="-55 -55 110 110" aria-hidden="true"><g fill="${PALE}" fill-opacity="0.8">` +
  '<circle cx="-24" cy="8" r="20"/><circle cx="4" cy="-14" r="26"/><circle cx="28" cy="12" r="18"/></g></svg>'
