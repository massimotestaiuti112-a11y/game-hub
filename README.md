# Game Hub

A hub for browser games made by friends. Pick a game and play it right in the page. Made one yourself? Drag its `.html` file onto the site, give it a name, and it's live for everyone.

- Drag and drop: drop a single `.html` game anywhere on the page, try it, then publish it.
- Dark-first design with a light mode (follows your system, with a toggle). Works on phones too.
- Every game runs in a sandboxed frame, so a game can't mess with the hub or other games.
- No build step. Plain HTML, CSS and JavaScript, plus three tiny serverless functions that store dropped games.

## Where dropped games are saved

Dropped games are stored with [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) by the functions in `netlify/functions/`. That means drag-and-drop publishing works when the hub runs on **Netlify**:

1. Create a Netlify site from this repo (no build command, publish directory `.`).
2. In the site's settings, add an environment variable `HUB_PASSCODE` with a passcode you share with friends. Uploading and removing games asks for it, so strangers can't post to your hub.
3. Redeploy. The site now accepts drops.

Without `HUB_PASSCODE`, or on a static host like GitHub Pages, the hub still works: built-in games play, and a dropped file can be played on that device, but it isn't saved for others.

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

- **One `.html` file (up to 4 MB):** drag it onto the hub, or press **Add a game**.
- **A game with many files** (images, sounds, an engine export): add it as a folder through GitHub. Copy `games/_template/` to `games/your-game-name/`, fill in `game.json`, and add `"your-game-name"` to `games/index.json`. The full guide is in [CONTRIBUTING.md](CONTRIBUTING.md).

## How it's put together

```
index.html            the game list and drop zone
play.html             plays one game: play.html?game=<folder> or play.html?u=<uploaded id>
assets/               styles and the hub's scripts
netlify/              functions that save, list, serve and remove dropped games
netlify.toml          Netlify settings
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
