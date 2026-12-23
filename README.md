# Last Pick

**Play: https://last-pick-game.pages.dev**

A 90-second browser game about the last pick of a draft. A rival appears. You see three heroes and a short timer. Pick the one that beats it.

You need no game knowledge: the answer is in the picture. A net stops a flyer. In the final 30 seconds rivals arrive in pairs, and your one pick has to stop both.

Made for an event booth: big buttons, a demo that plays by itself when nobody is there, and a top-10 list. All heroes, names and art are original.

The design is in [docs/SPEC.md](docs/SPEC.md).

## Run

```sh
npm ci
npm run dev      # play at the address it prints; /art.html shows all the art and sounds
npm test
npm run build && npx wrangler pages deploy --branch main
```

Built in WebStorm, with coding agents running in JetBrains Air.
