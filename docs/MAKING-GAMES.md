# Making a game for Mega Bit Arcade

A Mega Bit Arcade game is **one JavaScript file**. No libraries, no picture or sound files, no web addresses, no HTML.
Start from [`template-game.js`](template-game.js), which is a complete little game, and read a finished one in
[`app/games`](../app/games) for more ideas (`fishing.js` is a short one).

## House style
- **Real pixel art, typed in by hand.** No 3D-looking shapes, gradients, emoji, smooth circles or shrunken pictures.
- **8-bit or 16-bit only.** Say which with `bits: 8` or `bits: 16`. 8-bit means few colours and flat shading.
- **Original.** Borrow how an old game *plays*, never its characters, name, maps, music or logo.
- Friendly, a bit daft, British spelling, and all on-screen words in CAPITALS.
- Its **own tune and its own sound effects**, not shared with another game.
- It should get harder as it goes, and be playable with arrows and one or two buttons.

## The file
Wrap everything in `{ ... }` so names never clash, then call `game({ ... })` once.

| Part | What it is |
| --- | --- |
| `id` | short, lower case, letters only, never changes |
| `name`, `short` | up to 16 and 8 letters |
| `bits`, `demo: true` | 8 or 16. New games start as demos |
| `blurb` | one line, about 40 letters |
| `tint` | three colours: main, dark, light |
| `how` | up to 8 lines, 21 letters each. Write `BUTTON`, `X`, `C` or `ARROWS` at the start of a line; the arcade swaps in the player's real keys |
| `players` | only for 2 to 4 player games. `update(c, all)` then gets everyone's controls in `all` |
| `skip` | how many frames to play before the picture on the telly wall is taken |
| `tune`, `snd` | see below |
| `make(o)` | returns the running game, `S` |

`S` needs `score`, `over` (set it to `true` when it ends), `update(c)`, `draw(g)` and `bot()`. Add `won = true` for a win.
Keep `lives` and `level` under those names. **`bot()` matters:** it plays the game on the wall and in the tests, so it must be able to have a decent go.

`c` holds `left right up down a b c` (held), the same under `c.hit` (just pressed), and `ax`, `ay` from a stick, -1 to 1.

## Handy things already there
`W` 320, `H` 180, `INK`, `TAU`, `rnd(n)`, `ri(a, b)`, `pick(list)`, `clamp`, `hash(n)`, `sgn`, `near(a, b, r)`, `hits(a, b)`, `idle()`
- Pictures: `spr("rows of letters", colours)`, `sheet(colours, { name: rows })`, `bake(w, h, q => ...)`, `flipped(im)`, `turned(im, quarter)`, `white(im)`
- Drawing: `rect(g, colour, x, y, w, h)`, `put(g, im, x, y, flip)`, `cput(...)` (centred), `box(g, x, y, w, h, fill)`
- Words: `text(g, words, x, y, top, bottom, size)`, `mid(g, words, y, ...)`, `right(...)`. Each letter is 6 wide
- Sparks: `new Bits()` with `burst`, `word`, `update`, `draw`
- Sound: `Snd.fx("name")`. In `snd`, each sound is a list of `[from Hz, to Hz, seconds, loudness, start]`, or `["n", from, to, seconds, loudness, start]` for noise. Keep loudness under 0.3
- Tune: notes are half steps above `root` (0 to 9, then a to z), `.` is a rest, `-` holds the note, 16 to a bar

## Before you hand it over
- Never use `document`, `window`, `fetch`, `eval`, `localStorage` or timers. The arcade does all of that.
- Make no pictures inside `draw`; make them once at the top.
- `draw` must cope at any moment, including the very first frame and after the game ends.

## Handing it over
One plain text file called `<id>.js`, with a short note: what it is, how it plays, what is finished and what is a guess.
Send code as a **plain text file, not pasted into a document**, because documents turn straight quotes into curly ones and break it.
Every game is read through and played by robots before it goes in, and Matt has the last word.

## Joining the arcade

One game, one file, one download. A finished game goes in as `app/games/<id>.js`, gets a line in the `PARTS` table in
`app/games/list.js`, and `packaging/shop.py <id>` takes its picture for the shop. Do not lean on another game's file: whoever
plays yours may not have it.
