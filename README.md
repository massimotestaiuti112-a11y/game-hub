# Game Hub

A tiny, minimalist hub for browser games made by friends. Pick a game, play it right in the page. Made one yourself? Add a folder and it shows up.

- No build step, no backend, no dependencies. Just HTML, CSS and a little JavaScript.
- Light and dark mode (follows your system, with a toggle).
- Works on phones, tablets and desktops.
- Every game runs in a sandboxed frame, so a game can't mess with the hub or other games.

## Run it on your computer

The hub loads small JSON files, so open it through a local web server rather than double-clicking `index.html`. From the project folder, any one of these works:

```bash
python3 -m http.server 8000
```

```bash
npx serve .
```

Then open http://localhost:8000.

## Put it online

It's a plain static site, so any static host works:

- **GitHub Pages:** in the repo, go to Settings → Pages, choose "Deploy from a branch", pick `main` and `/ (root)`. On a free GitHub account this needs the repo to be public; private repos need GitHub Pro.
- **Netlify, Vercel or Cloudflare Pages:** connect the repo, leave the build command empty and set the publish folder to the repo root.

## Add a game

The short version: copy `games/_template/` to `games/your-game-name/`, put your game in it, fill in `game.json`, and add `"your-game-name"` to `games/index.json`. The full guide is in [CONTRIBUTING.md](CONTRIBUTING.md).

## How it's put together

```
index.html            the game list
play.html             plays one game: play.html?game=<folder>
assets/               styles and the hub's scripts
games/index.json      which games show up, in order
games/<name>/         one folder per game, with game.json + the game itself
games/_template/      a starter to copy
scripts/validate.mjs  checks every game (runs automatically on pull requests)
```

A game's `game.json` looks like this:

```json
{
  "title": "Snake",
  "author": "Massi",
  "description": "The classic. Eat, grow, don't bite yourself.",
  "entry": "index.html",
  "thumbnail": "thumb.svg",
  "tags": ["arcade", "classic"],
  "controls": "Arrow keys or WASD. On a phone, swipe.",
  "aspect": "1 / 1"
}
```

Only `title` and `author` are required. `entry` defaults to `index.html`.

## Check your changes

```bash
node scripts/validate.mjs        # check every game
node scripts/validate.mjs --fix  # also adds new game folders to games/index.json
```
