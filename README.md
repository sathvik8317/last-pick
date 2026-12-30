# Last Pick

**Play: https://last-pick-game.pages.dev**

A quick browser game, about a minute and a half a round, about the last pick of a draft. A rival appears. You see three heroes and a short timer. Pick the one that beats it.

You need no game knowledge: the answer is in the picture. A net stops a flyer. In the final 20 seconds rivals arrive in pairs, and your one pick has to stop both.

Made for an event booth: big buttons, a demo that plays by itself when nobody is there, and a top-10 list. All heroes, names and art are original.

## How to play

A rival appears. Pick the hero with the right tool before the time runs out.

- Net stops flyers
- Drill stops shields
- Lamp stops hiders
- Wall stops chargers
- Blast stops swarms
- Hose stops fire

You have 60 seconds of picking time. After 20 seconds, heroes carry two tools, but only one matters until the last 20 seconds. In the last 20 seconds each rival has two strengths. Pick the hero that stops both.

![The How to play screen, with a picture of each rival and the hero that stops it](docs/how-to-play.png)

## Design

The design is in [docs/SPEC.md](docs/SPEC.md).

## Run

```sh
npm ci
npm run dev      # play at the address it prints; /art.html shows all the art and sounds
npm test
npm run build && npx wrangler pages deploy --branch main
```

Built in WebStorm, with coding agents running in JetBrains Air. The fight animations, tool sounds and 60-second clock came later, made with Claude Code outside WebStorm.
