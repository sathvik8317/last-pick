import './main.css'
import { approach, clearAction, playAction, type Use } from './action'
import { heroArt, rivalArt } from './art'
import { add, clear, load, type Entry } from './board'
import { clock, multiplierFor, pick, ROUND_MS, start, tick, type Round, type Slot } from './round'
import { beats, TOOL_FOR, type Hero, type Trait } from './rules'
import { play, toggleSound, unlock } from './sound'

const DEMO_AFTER_MS = 20_000
/** How long the score card and How to play stay up with no input. */
const CARD_MS = 30_000
const CONFIRM_MS = 5000
/** Stops the second tap of a double tap from also acting on the screen it opened. */
const START_GUARD_MS = 300
/** Stops a late pick from pressing a button on the score card. */
const CARD_GUARD_MS = 700

const RIVALS: Record<Trait, string> = {
  flying: 'flyers',
  shielded: 'shields',
  hidden: 'hiders',
  charging: 'chargers',
  swarm: 'swarms',
  burning: 'fire',
}

const NO_KEY = /^(Shift|Control|Alt|AltGraph|Meta|CapsLock|Tab|F\d+)$/

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const capital = (word: string) => word[0]!.toUpperCase() + word.slice(1)
const names = (hero: Hero) => hero.map(capital).join(' + ')
const stops = (trait: Trait) => `${capital(TOOL_FOR[trait])} stops ${RIVALS[trait]}`

const app = find('#app')

let screen: 'idle' | 'how' | 'demo' | 'play' | 'card' = 'idle'
let shownAt = 0
/** The last input on the idle screen, How to play or score card, which puts off leaving it. */
let touchedAt = 0
/** When Shift+R was first pressed, while it waits for the second press. */
let clearAskedAt: number | null = null
let round: Round

function show(next: typeof screen, html: string): void {
  screen = next
  shownAt = touchedAt = performance.now()
  clearAskedAt = null
  app.innerHTML = html
  scrollTo(0, 0)
}

// Idle

const HINT = 'Tap a hero, or press 1, 2 or 3. M: sound'

function showIdle(list: Entry[] = load(), latest?: Entry): void {
  show(
    'idle',
    `<section class="idle">
      <h1>Last Pick</h1>
      <p>Pick the hero that stops the rival.</p>
      <div class="example">${rivalArt(['flying'])}<span>Net stops<br>flyers</span>${heroArt(['net'])}</div>
      <button class="main">Tap to play</button>
      <button class="plain" data-how>How to play</button>
      <h2>Top 10</h2>
      <ol class="top"></ol>
      <p class="hint" role="status">${HINT}</p>
    </section>`,
  )
  if (!list.length) find('.top').outerHTML = '<p>No scores yet. Be the first.</p>'
  list.forEach((entry, i) => {
    const row = document.createElement('li')
    row.classList.toggle('latest', entry === latest)
    for (const text of [i + 1, entry.name, entry.score]) {
      row.append(Object.assign(document.createElement('span'), { textContent: String(text) }))
    }
    find('.top').append(row)
  })
}

function askToClear(): void {
  if (clearAskedAt !== null) {
    clear()
    return showIdle()
  }
  if (screen === 'demo') showIdle()
  clearAskedAt = touchedAt = performance.now()
  find('.hint').textContent = 'Press Shift+R again to clear the top 10'
}

// How to play

function showHow(): void {
  const pairs = (Object.keys(TOOL_FOR) as Trait[]).map(
    (trait) => `<li>${rivalArt([trait])}<span>${stops(trait)}</span>${heroArt([TOOL_FOR[trait]])}</li>`,
  )
  show(
    'how',
    `<section class="how">
      <h1>How to play</h1>
      <p>A rival appears. Pick the hero with the right tool before the time runs out.</p>
      <ul class="pairs">${pairs.join('')}</ul>
      <p>After 20 seconds, heroes carry two tools. Only one matters until the last 20 seconds.</p>
      <p>In the last 20 seconds each rival has two strengths. Pick the hero that stops both.</p>
      <div class="actions"><button class="main" data-start>Tap to play</button><button class="plain" data-back>Back</button></div>
    </section>`,
  )
}

// Play

function begin(next: 'play' | 'demo'): void {
  round = start(Math.floor(Math.random() * 2 ** 32))
  show(
    next,
    `<section class="play">
      <div class="hud">
        <div><small>Score</small><span id="score"></span></div>
        <div class="clock" id="clock" role="timer"></div>
        <div><small>Streak</small><span id="streak"></span></div>
      </div>
      <div class="rival"></div>
      <div class="bar"><div></div></div>
      <p class="message" role="status"></p>
      <div class="heroes">${[0, 1, 2].map((slot) => `<button class="hero" data-slot="${slot}"></button>`).join('')}</div>
      ${next === 'demo' ? '<button class="main demo-call">Demo. Tap to play</button>' : ''}
    </section>`,
  )
  drawDeal()
  drawTimers(0)
}

function drawDeal(): void {
  const { rival, heroes } = round.deal
  clearAction(find('.play'))
  find('.play').classList.add('playing')
  find('.play').classList.remove('missed')
  find('.rival').innerHTML = `<div class="near">${rivalArt(rival)}</div>`
  find('.message').textContent = rival.length > 1 ? 'Stop both!' : 'Who stops it?'
  heroes.forEach((hero, slot) => {
    const button = find(`[data-slot="${slot}"]`)
    button.className = 'hero'
    button.innerHTML = `<span class="key">${slot + 1}</span>${heroArt(hero)}<span class="tools">${names(hero)}</span>`
  })
  drawScore()
}

function drawScore(): void {
  const multiplier = multiplierFor(round.streak)
  find('#score').textContent = String(round.score)
  find('#streak').textContent = multiplier > 1 ? `${round.streak} (x${multiplier})` : String(round.streak)
}

/** Returns the tools used, for the sounds. */
function drawResult(): Use[] {
  const { deal, result } = round
  const { slot, right, points, missed } = result!
  const winner = deal.heroes.find((hero) => beats(hero, deal.rival))!
  find('.play').classList.remove('playing')
  find('.message').textContent =
    right ? `Right! +${points}`
    : slot === null ? `Too slow! ${names(winner)} stops it.`
    : missed.map((trait) => `${stops(trait)}.`).join(' ')
  deal.heroes.forEach((hero, i) => {
    find(`[data-slot="${i}"]`).classList.add(hero === winner ? 'right' : i === slot ? 'wrong' : 'out')
  })
  drawScore()
  find('.play').classList.toggle('missed', !right)
  return playAction(find('.play'), deal, result!)
}

function drawTimers(now: number): void {
  const left = 1 - ((round.result?.at ?? now) - round.shownAt) / round.limit
  approach(find('.play'), Math.max(0, Math.min(1, 1 - left)))
  find('.bar div').style.transform = `scaleX(${Math.max(0, Math.min(1, left))})`
  find('#clock').textContent = String(Math.ceil(Math.max(0, ROUND_MS - clock(round, now)) / 1000))
}

/** Shows what changed between the last state of the round and this one. */
function update(next: Round): void {
  const last = round
  round = next
  const silent = screen === 'demo'
  if (next.over) {
    if (silent) return showIdle()
    play('over')
    return showCard()
  }
  if (next.deal !== last.deal) drawDeal()
  if (next.result && next.result !== last.result) {
    const uses = drawResult()
    if (silent) return
    const { right, slot } = next.result
    for (const { tool, at } of uses) play(tool, 1, at)
    play(right ? 'right' : slot === null ? 'late' : 'wrong', multiplierFor(next.streak), uses.at(-1)?.hit)
  }
}

/** The demo gets every seventh pick wrong, to show the streak and the reason line. */
function demoPick(now: number): Round {
  if (round.result || now - round.shownAt < round.limit * 0.55) return tick(round, now)
  const right = round.total % 7 !== 6
  const slot = round.deal.heroes.findIndex((hero) => beats(hero, round.deal.rival) === right)
  return pick(round, slot as Slot, now)
}

// Score card

function showCard(): void {
  const { score, right, total, bestStreak, picks, averagePick, misses } = round
  const list = load()
  const isTop = score > 0 && (list.length < 10 || score > list[9]!.score)
  const [worst] = (Object.entries(misses) as [Trait, number][]).sort((a, b) => b[1] - a[1])
  show(
    'card',
    `<section class="card">
      <h2>Your score</h2>
      <p class="score">${score}</p>
      <dl>
        <dt>Right picks</dt><dd>${right} of ${total}</dd>
        <dt>Best streak</dt><dd>${bestStreak}</dd>
        <dt>Average pick</dt><dd>${picks ? `${(averagePick / 1000).toFixed(1)} s` : 'No picks'}</dd>
        <dt>Missed most</dt><dd>${worst ? `${capital(worst[0])} (use ${capital(TOOL_FOR[worst[0]])})` : 'Nothing'}</dd>
      </dl>
      ${
        isTop
          ? `<form>
              <label for="name">Top 10! Enter three letters</label>
              <input id="name" required pattern="[A-Za-z]{3}" maxlength="3" title="Three letters"
                autocomplete="off" autocapitalize="characters" spellcheck="false" />
              <div class="actions"><button class="main">Save</button><button type="button" class="plain" data-again>Play again</button></div>
            </form>`
          : '<button type="button" class="main" data-again>Play again</button>'
      }
    </section>`,
  )
  if (!isTop) return
  const input = find<HTMLInputElement>('#name')
  input.oninput = () => {
    touchedAt = performance.now()
    const letters = input.value.replace(/[^A-Za-z]/g, '')
    if (letters !== input.value) input.value = letters
  }
  find('form').onsubmit = (event) => {
    event.preventDefault()
    const entry = { name: input.value.toUpperCase(), score }
    showIdle(add(entry), entry)
  }
  input.focus()
}

// Input

function startRound(): void {
  unlock()
  begin('play')
  play('start')
}

document.addEventListener('click', (event) => {
  const target = event.target as Element
  const age = performance.now() - shownAt
  if ((screen === 'idle' || screen === 'how') && age < START_GUARD_MS) return
  if (target.closest('[data-how]')) showHow()
  else if (screen === 'idle' || screen === 'demo') startRound()
  else if (screen === 'how') {
    if (target.closest('[data-start]')) startRound()
    else if (target.closest('[data-back]')) showIdle()
  } else if (screen === 'play') {
    const slot = target.closest<HTMLElement>('[data-slot]')?.dataset.slot
    if (slot && age > START_GUARD_MS) update(pick(round, Number(slot) as Slot, age))
  } else if (age < CARD_GUARD_MS) event.preventDefault()
  else if (target.closest('[data-again]')) startRound()
})

document.addEventListener('keydown', (event) => {
  const { key, target } = event
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || NO_KEY.test(key)) return
  if (target instanceof HTMLInputElement) return

  if (key.toUpperCase() === 'M') {
    find('#mute').hidden = toggleSound()
    touchedAt = performance.now()
  } else if (screen === 'how') {
    if (key === 'Escape') showIdle()
  } else if (screen === 'idle' || screen === 'demo') {
    // The browser turns these into a click on the button.
    if ((key === 'Enter' || key === ' ') && (target as Element).closest('[data-how]')) return
    event.preventDefault() // Or Enter would also press a focused button.
    if (event.shiftKey && key.toUpperCase() === 'R') askToClear()
    else startRound()
  } else if (screen === 'play') {
    if (['1', '2', '3'].includes(key)) {
      update(pick(round, (Number(key) - 1) as Slot, performance.now() - shownAt))
    }
  } else if (key === 'Enter' && !(target instanceof HTMLButtonElement)) {
    event.preventDefault()
    const input = document.querySelector<HTMLInputElement>('#name')
    if (input) input.focus()
    else if (performance.now() - shownAt > CARD_GUARD_MS) startRound()
  }
})

// Reading How to play by scrolling or with Tab also counts as input.
for (const type of ['pointerdown', 'keydown', 'scroll']) {
  document.addEventListener(type, () => {
    if (screen === 'how') touchedAt = performance.now()
  })
}

function frame(): void {
  const now = performance.now()
  if (screen === 'idle') {
    if (clearAskedAt !== null && now - clearAskedAt > CONFIRM_MS) {
      clearAskedAt = null
      find('.hint').textContent = HINT
    }
    if (now - touchedAt > DEMO_AFTER_MS) begin('demo')
  } else if (screen === 'card' || screen === 'how') {
    if (now - touchedAt > CARD_MS) showIdle()
  } else {
    const time = now - shownAt
    update(screen === 'demo' ? demoPick(time) : tick(round, time))
    // The round may just have ended.
    if (!round.over) drawTimers(time)
  }
  requestAnimationFrame(frame)
}

showIdle()
requestAnimationFrame(frame)
