# Deepwood (dive-game; the Russian name is Chasha)

Run, stop, strike: through forest, ruins and a fire dungeon, no ads, works offline. A prototype of the rules, drawn with plain
shapes: one unbroken way up in ten parts, each a locked arena where three kinds of creatures come in waves, with a boss in
the middle and at the end. To touch a creature costs a heart, so the game is played from a distance. A cleared part
leaves a prize (a card or hearts), then the gate opens in two passages, each with a sign of what the next part gives.
Running while creatures are out charges a volley, stopping lets it go: six abilities, the third step of each is its evolution
into one of two forms, and six pairs make links. `node tools/bots.mjs 40 [players|forms|lazy]` plays it and shows the balance.

## Layout

- `public/` — the game, served as it is (no build step):
  - `sim.js` — the rules, the abilities and the check players, no DOM; `view.js` — the picture; `cards.js` — the cards;
  - `client.js` — screens, input, sound; `lang.js` and `lang/<code>.js` — the game's words in 13 languages;
  - `version.js`, `sw.js` — the version and the offline cache (`tools/release.mjs` writes both);
  - `kit/` — the shell from [game-kit](https://github.com/zxibizz/game-kit): screen and canvas, sound, saving,
    updates, languages, settings. **Not edited here**: change it in game-kit and run `tools/kit-sync.mjs`.
- `server/` — Node 22 without dependencies: static files and `/healthz`.
- `test/` — `node --test test/*.test.js`; `kit.test.js` comes from game-kit.

## Develop

```sh
npm start                      # http://localhost:8080
node --test test/*.test.js
node tools/release.mjs --assets   # after adding or removing a file in public/
```

## Release

Every change in `public/` needs a new version, or devices stay on the old one:

```sh
node tools/release.mjs X.Y.Z   # version.js, sw.js, package.json and the offline file list
git commit -am "release: X.Y.Z" && git tag vX.Y.Z && git push origin main vX.Y.Z
```

The tag builds `ghcr.io/zxibizz/dive-game:X.Y.Z` (GitHub Actions, after the tests).

## game-kit

`kit.lock.json` records the version of game-kit and the hashes of its files. To move to another version:

```sh
node tools/kit-sync.mjs ../game-kit --ref vX.Y.Z
node --test test/*.test.js && node tools/release.mjs <next version>
```
