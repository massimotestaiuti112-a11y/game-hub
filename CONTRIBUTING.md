# Adding your game

**Got a single `.html` file?** You don't need any of this. Open the hub, drag the file onto the page (or press **Add a game**), give it a name and publish. You'll need the hub passcode from whoever runs it.

The guide below is for games with lots of files, like images, sounds or an engine export.

Any game that runs in a web browser works: plain HTML/JS, canvas, Phaser, PixiJS, Three.js, or an HTML5 export from Godot, Unity, GameMaker, Construct, Scratch (via TurboWarp packager) and so on.

## 1. Make a folder for your game

Copy `games/_template/` and rename the copy. The folder name becomes your game's id, so use lowercase letters, numbers and dashes only:

```
games/space-race/
  game.json      ← info about your game
  index.html     ← your game starts here
  thumb.png      ← optional cover image (16:10 looks best, e.g. 640×400)
  ...            ← any other files your game needs
```

If your engine exported a folder, put everything from that export inside your game folder. Use relative paths (`sprites/ship.png`, not `/sprites/ship.png`).

## 2. Fill in `game.json`

```json
{
  "title": "Space Race",
  "author": "Your name",
  "description": "One or two sentences about your game.",
  "entry": "index.html",
  "thumbnail": "thumb.png",
  "tags": ["racing", "2-player"],
  "controls": "WASD to steer, space to boost.",
  "aspect": "16 / 10"
}
```

| Field | Needed? | What it does |
| --- | --- | --- |
| `title` | yes | Name shown on the card |
| `author` | yes | Your name or nickname |
| `description` | no | Shown on the card and the play page |
| `entry` | no | The HTML file that starts your game (default `index.html`) |
| `thumbnail` | no | Cover image inside your folder. Without one, a colored letter is shown |
| `tags` | no | Up to 5 short words; they become filters on the home page |
| `controls` | no | How to play, shown under the game |
| `aspect` | no | Shape of the game window, like `"16 / 9"`, `"4 / 3"` or `"1 / 1"` (default `"16 / 10"`) |

## 3. Add it to the list

Open `games/index.json` and add your folder name. The order here is the order on the home page:

```json
[
  "snake",
  "dodge",
  "space-race"
]
```

Or run `node scripts/validate.mjs --fix`, which adds it for you.

## 4. Try it

From the repo folder run `python3 -m http.server 8000`, open http://localhost:8000 and play your game. Then run `node scripts/validate.mjs` to check everything is filled in.

## 5. Send it in

- **If you can push to the repo:** commit and push to `main`.
- **Otherwise:** fork the repo, push your game to your fork, and open a pull request. A check runs automatically and tells you if anything is missing.

Not into Git? Send the game folder (zipped) to whoever runs the hub and they can add it.

## Things to know

- **Your game runs in a sandbox.** Scripts, keyboard, mouse, touch, gamepads, fullscreen and pointer lock all work. Your game can't open popups, change the hub page, or use `localStorage`/cookies. If you save high scores, wrap storage in `try { ... } catch {}` so the game still runs.
- **Keyboard focus:** the hub focuses your game when it loads, but players may need to click it first. Calling `preventDefault()` on arrow keys and space stops the page from scrolling.
- **Fill the window:** make your game resize to the window (`innerWidth` / `innerHeight`) so it looks right on phones and in fullscreen.
- **Keep it light:** the whole folder must be under 25 MB. Compress big images and audio.
- **Be nice:** no trackers, no ads, nothing that loads code from sketchy places. Games get a quick look before they're merged.
