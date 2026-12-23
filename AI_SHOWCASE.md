# How Last Pick was built with JetBrains Air

Last Pick went from a written spec to a playable game in one evening. I built it in WebStorm 2026.3, running a coding agent (Claude Code) in Air's terminal view, right beside the code. I made the design calls and played the game. The agent wrote the code and tested it.

The useful part was not the speed. It was giving each session one job and a check it could fail.

## The spec came first

Before any code, I settled five questions and put the answers in [docs/SPEC.md](docs/SPEC.md): can a new player see the answer in the picture, what makes it more than a quiz, what a booth needs, how it looks, and how it is built. The spec also lists the tests. Every session started by reading it.

## Five sessions, one job each

| Session | Job | The check |
|---|---|---|
| Rules | Rules, round, scoring, top 10. No screens | 24 tests, written before the code |
| Art and sound | Six rivals, six tools, five sounds, all drawn or made in code | Name every shape from a small greyscale picture |
| Screens | Idle, play, score card, all input | Full rounds by keyboard and by touch, plus a 5-minute idle run |
| Timing | Longer result after a miss | A failing test, then a full round in the browser |
| How to play | A screen for people who do not play games | Open, leave and time out at phone and booth size, on the live site |

A new session per job kept each one short, and Air kept the old ones in the project for me to go back to.

## Three moments that mattered

**The test that ran forever.** The first run of the round tests hung. A loop in the test waited for time to pass, and the unfinished code never moved the clock. The agent stopped the run, found that its own test was at fault, and put a limit on the loop. Then all eight new tests failed for the right reason, and it wrote the code.

**The blind art test.** Players have about four seconds to read a shape, and some cannot rely on colour. So the check was: shuffle the pictures, remove the labels, turn them grey, shrink them to phone size, and name each one. It got 42 of 42. On the way it redrew the blast, which looked like a target, the drill, which looked like a party hat, and the hose, which looked like a tap. The agent drew the shapes itself, so this is weaker proof than a stranger at a booth.

**My own bad score.** All the tests passed, and then I played: 11 right out of 28. The line that teaches you, such as "Lamp stops hiders", was gone in 0.7 seconds. No test could have told me that. It now stays for 1.5 seconds after a miss.

## A second opinion from WebStorm

After the first four sessions I ran WebStorm's Inspect Code on the whole project. It found no TypeScript problems and 10 in the CSS. Checking each one against the code left one worth fixing, a redundant `%`. The other nine were false alarms: the page sets a size, and the game adds classes, only while running. Deleting those "unused" styles would have removed things like the border on the right answer.

## What I decided, and what the agent did

- **Me:** the idea, the pair phase, the look of two clearly different teams, faces for the rivals, tool names under the heroes, the timing change, and the How to play screen.
- **Agent:** the code, the tests, the drawings, the sounds, and the scripted play tests.

I also used Claude Code outside WebStorm to write the spec, put the game online, check the live site and sort through the inspection results.

## What I would tell another team

1. Write the check before the prompt. "Make it readable" is a wish. "Name all 42 in greyscale" is a check.
2. Give each session one job.
3. Play it yourself early. The biggest problem was one that no test covered.
