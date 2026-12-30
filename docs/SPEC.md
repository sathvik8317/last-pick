# Last Pick: spec

**Player:** a fan walking past a booth, who has never seen the game. They must understand it in 5 seconds and finish in about 95.

**What they practise:** the real last-pick decision in a hero draft: one slot left, two problems, pick the hero that solves both.

## Rules

A rival has one or two traits. A hero has one or two tools. A hero beats a rival when its tools stop **every** trait the rival has.

| Rival trait | What you see | Tool that stops it | What you see |
|---|---|---|---|
| Flying | wings, off the ground | Net | net launcher |
| Shielded | shield covering the body | Drill | long drill arm |
| Hidden | see-through, dotted outline | Lamp | bright lamp |
| Charging | horn, speed lines | Wall | brick wall |
| Swarm | many small copies | Blast | shock rings |
| Burning | flames | Hose | water hose |

Each trait has exactly one tool. Shape alone must tell the traits apart, never colour alone.

## A round: 60 seconds of picking

The clock counts picking time only. It pauses while a result plays, so a full round takes about 95 seconds.

| Time | Rival | Heroes | Time to pick |
|---|---|---|---|
| 0-20 s | 1 trait | 1 tool each | 6 s |
| 20-40 s | 1 trait | 2 tools each | 5 s |
| 40-60 s | a pair, 2 traits | 2 tools each | 7 s, falling to 6 s |

- There are always three heroes, and exactly one beats the rival.
- In the pair phase each wrong hero stops exactly one of the two traits. So it always looks half right.
- The same rival never appears twice in a row. The winning position is random.
- After a right pick, the action plays for 1 s. After a wrong pick or a timeout, it plays for 2 s. The clock is paused, and picks are ignored.
- If the pick was wrong, also say why in one line: "Net stops flyers."
- When the clock reaches 0, the round ends, even during a pick. A pick made before 0 always plays its action to the end.
- A wrong pick costs one multiplier level and nothing else. There are no lives.

## Action

What the player picks is what happens, right or wrong. The action explains the rule without words.

**Coming closer.** The rival starts far away and grows until it reaches the player when the time to pick runs out. It follows the same clock as the timer bar. At its smallest, every trait must still be readable at 360 px wide.

**A pick.** The picked hero jumps out of its card and uses its tool on the rival. The other two cards dim.

| Tool | Right pick: what it does |
|---|---|
| Net | flies out, wraps the flyer, and pulls it to the ground |
| Drill | cracks the shield in two, and the rival falls over |
| Lamp | lights the hider, which turns solid and is caught |
| Wall | rises up, and the charger runs into it and slides down |
| Blast | a ring spreads out and throws the whole swarm away |
| Hose | puts out the flames and leaves the rival soaked |

On a wrong pick the hero uses its tool the same way, then the rival gets past it. How it does that depends on the rival, not the tool:

| Rival | Wrong pick: how it gets past |
|---|---|
| Flying | rises over the tool |
| Shielded | the tool bounces off the shield |
| Hidden | the tool hits an empty spot, and the rival slips past |
| Charging | knocks the tool away without slowing down |
| Swarm | the tool stops one copy, and the rest go around |
| Burning | burns the tool black |

Then the right hero flashes.

- **One trait, two tools (20-40 s):** a right pick uses only the tool that matters. A wrong pick uses the first tool shown.
- **Two traits (40-60 s):** a right pick uses both tools, one just after the other. A wrong pick first stops the trait it can, and that trait disappears from the rival. Then the other trait gets past.
- **Too slow:** the rival fills the play area with a small shake, then the right hero flashes.
- **Reduced motion:** the rival stands still at full size, nothing moves or shakes, and the result line and borders explain the pick. The times stay the same.
- The demo shows the same actions. Leaving the screen stops them.

So there are 6 tool actions and 6 ways past, not 36 animations.

## Score

- Right: 100, plus up to 50 for speed (50 at once, 0 at the last moment), times the streak multiplier.
- The multiplier is x1, then x2 at 5 in a row, x3 at 10, x4 at 15 and above.
- Wrong or too slow: 0 points, and the multiplier drops one level: a streak of 15 or more goes to 10, 10-14 to 5, below 10 to 0.

## Screens

1. **Idle:** the title, "Tap to play", "How to play", the top 10. After 20 s it plays a demo by itself. Any tap or key starts a round, except on "How to play".
2. **How to play:** the rule in one line, all six pairs with their pictures, the two-strength rule, "Tap to play" and "Back". Escape also goes back. Any other tap or key does nothing. Back to idle after 30 s with no input.
3. **Play:** rival large at the top, three hero buttons below, round clock, pick timer, score, streak.
4. **Score card:** score, right picks out of total, best streak, average pick time, the trait missed most. Three-letter name entry if it is a top-10 score. Back to idle after 30 s.

Input: tap, click, or keys 1, 2 and 3. Enter starts. M turns sound off.

The top 10 is saved on this device only. There is no server and no account. Shift+R on the idle screen clears it, after a second press to confirm.

## Look and sound

- Each tool has its own short sound, played with its action.
- Dark neutral background, off-white text, one accent colour, used only for the timer, the right answer and the main button.
- Heroes are flat, bold shapes drawn in code. No image files.
- Short sounds made with Web Audio. They start only after the first tap.
- Works at 1080p on a booth screen and on a phone 360 px wide. Follow the system's reduced-motion setting.
- No Riot or Cloud9 names, logos, characters or art.

## Code

TypeScript and Vite. No game engine and no runtime libraries.

| File | Job |
|---|---|
| `src/rules.ts` | Traits, tools, `beats(hero, rival)`, `deal(random, phase, last)` |
| `src/round.ts` | One round: `start(seed)`, `pick(state, slot, now)`, `tick(state, now)`. Time is passed in, no DOM |
| `src/board.ts` | Top 10: add, load, clear. Survives bad or blocked storage |
| `src/art.ts` | Draws rivals and heroes |
| `src/action.ts` | Plays one pick: the tool action, and how the rival gets past. Web Animations, no libraries. Never decides who wins |
| `src/sound.ts` | Sounds |
| `src/main.ts` | Screens and input |

## Tests

Test through these functions only: `beats`, `deal`, `start`, `pick`, `tick`, and the top-10 list.

1. Over 10,000 deals in each phase, exactly one hero beats the rival. In the pair phase each wrong hero stops exactly one trait.
2. The same seed and picks give the same round.
3. The pick at 60 s of picking time is refused. A timeout costs the streak the same as a wrong pick. The clock does not move while a result plays.
4. Known scores: an instant first pick is 150. The fifth right pick in a row, made instantly, is 300.
5. Scores saved before the clock changed do not appear in the top 10.
6. The top 10 keeps order, drops the 11th, and survives damaged storage.

Then watch it: every tool action and every way past, at 360 px wide and at 1080p.

Then play it: a full round by keyboard, one by touch at 360 px wide, and the idle demo left running for 5 minutes with no console errors.
