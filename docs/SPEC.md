# Last Pick: spec

**Player:** a fan walking past a booth, who has never seen the game. They must understand it in 5 seconds and finish in 90.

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

## A round: 90 seconds

| Time | Rival | Heroes | Time to pick |
|---|---|---|---|
| 0-30 s | 1 trait | 1 tool each | 4 s |
| 30-60 s | 1 trait | 2 tools each | 3 s |
| 60-90 s | a pair, 2 traits | 2 tools each | 5 s, falling to 4 s |

- There are always three heroes, and exactly one beats the rival.
- In the pair phase each wrong hero stops exactly one of the two traits. So it always looks half right.
- The same rival never appears twice in a row. The winning position is random.
- After a right pick, show the result for 0.7 s. After a wrong pick or a timeout, show it for 1.5 s. If the pick was wrong, say why in one line: "Net stops flyers." The 90-second clock keeps running.
- When the clock reaches 0, the round ends, even during a pick.

## Score

- Right: 100, plus up to 50 for speed (50 at once, 0 at the last moment), times the streak multiplier.
- The multiplier is x1, then x2 at 5 in a row, x3 at 10, x4 at 15 and above.
- Wrong or too slow: 0 points, and the streak resets.

## Screens

1. **Idle:** the title, "Tap to play", "How to play", the top 10. After 20 s it plays a demo by itself. Any tap or key starts a round, except on "How to play".
2. **How to play:** the rule in one line, all six pairs with their pictures, the two-strength rule, "Tap to play" and "Back". Escape also goes back. Any other tap or key does nothing. Back to idle after 30 s with no input.
3. **Play:** rival large at the top, three hero buttons below, round clock, pick timer, score, streak.
4. **Score card:** score, right picks out of total, best streak, average pick time, the trait missed most. Three-letter name entry if it is a top-10 score. Back to idle after 30 s.

Input: tap, click, or keys 1, 2 and 3. Enter starts. M turns sound off.

The top 10 is saved on this device only. There is no server and no account. Shift+R on the idle screen clears it, after a second press to confirm.

## Look and sound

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
| `src/sound.ts` | Sounds |
| `src/main.ts` | Screens and input |

## Tests

Test through these functions only: `beats`, `deal`, `start`, `pick`, `tick`, and the top-10 list.

1. Over 10,000 deals in each phase, exactly one hero beats the rival. In the pair phase each wrong hero stops exactly one trait.
2. The same seed and picks give the same round.
3. The pick at 90 s is refused. A timeout resets the streak.
4. Known scores: an instant first pick is 150. The fifth right pick in a row, made instantly, is 300.
5. The top 10 keeps order, drops the 11th, and survives damaged storage.

Then play it: a full round by keyboard, one by touch at 360 px wide, and the idle demo left running for 5 minutes with no console errors.
