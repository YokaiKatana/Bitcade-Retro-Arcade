# Mega Bit Arcade

Hosted by Bit the frog: a little arcade of 8-bit and 16-bit pixel games for Linux. Sixty-three games, one wall of televisions, no quarters needed.

![The television wall](docs/wall.png)

![A few of the games](docs/games.png)

| 8-bit | 16-bit |
| --- | --- |
| Bit Dash | Super Bit Kart (track builder and racer) |
| Jelly Maze | Nebula Run |
| Jellies from Space | Block Drop (original, attack and puzzle) |
| Hop It! | Cable Snake |
| | Brick Buster |
| | Rock Drift |
| | Frogs of War (run and gun, 1 or 2 players, first mission) |
| | Mind the Ducks (twenty levels of daft ducklings and digging) |
| | Bit Bros (start little, grow big: world one, four levels) |
| | Sunset Sprint |
| | Bubble Blaster |
| Jet Set Bit | Tin Can Tanks |
| Beast of Bramble (find four stones and escape the beast) | |
| Bats in the Attic (a haunted house with three heroes) | Bomb Buddies (battles, teams and an adventure) |
| Frog Knight (climbing puzzles seen from the corner) | |

The rest are in as early demos, marked DEMO on the screen:

- **Action:** Pinball Panic, Dig It!, Dungeon Hopper, Toy Tower Defence, Ping Pong, Moon Lander, Get to the Chopper, Meteor Shower, Wriggler, Neon Riders, Skyscraper, Slippery Slope, King Kaiju, Tin Can Alley, Hill Blasters, Egg Panic, Mallet Time, Gem Grotto, Deep Trouble, Cube Hopper, Flap Attack, Burger Stack, Ducknapped!, Deep Dig, Fly the Coop, Bubble Trouble, Paper Round, Downhill Panic, Sports Day, Dance Frog Dance
- **Quieter:** Gone Fishing, Box Clever, Pixel Golf, Copy Frog, Mine Field, Double Up, Gem Jam, Gloop Drop, Four in a Row, Flip Side, Cut It Out, Go with the Flow

Some of them, and Jet Set Bit, take 2 or more players. Game pads go to the first players, then the arrow keys with Enter, then WASD with Space.

Move along the wall and the television you are on starts playing. The tabs along the top show just some of them:
keepers, 8-bit, 16-bit, 2 or more players, or demos. C marks a game KEEP, CHANGE or BIN, and
**Settings, See my verdicts** shows the list.

## Playing

| | Keyboard | Game pad |
| --- | --- | --- |
| Move | Arrows or WASD | Stick or D-pad |
| Main button | Z or Space | A |
| Second button | X or Shift | B or X |
| Third button | C | Y or shoulder buttons |
| Pause | Esc | Start |
| Back to the wall | From the pause menu (Home in the kart game) | Select |
| Full screen | F11 | Settings |
| Music on or off | M | Settings |

These are only the starting buttons. **Settings, Controls** changes them for every game, and **Game settings** on a
game's title screen changes them for that game alone, on the keyboard and on each game pad. Game pads are noticed when
they are plugged in, the button names on screen follow whichever you last used, and unplugging one pauses the game.

## Settings for each game

Choose **Game settings** on a title screen or the pause menu. Depending on the game there is speed, lives, starting level,
time limit, auto fire and a few of its own, such as how lively the jet pack is in Jet Set Bit.

## Installing (Debian and friends, 64-bit)

```
sudo apt install ./mega-bit-arcade_1.4.0_amd64.deb
```

To remove it: `sudo apt remove mega-bit-arcade`

It used to be called Bitcade Retro Arcade. Installing this one takes the old one away and keeps your scores, games and settings.

## Picking your games

A new arcade opens with five games: Nebula Run, Block Drop, Jet Set Bit, Bats in the Attic and Bomb Buddies. The other
televisions are switched off. Press **GET** on one and it downloads and switches on, or use **GET ALL**. Most are under 20 KB.
To take one away: its title screen, **Game settings, Remove this game**. Its scores and settings stay.

## Updates

Go to **Settings, Check for updates** in the arcade. Only the pieces that changed are fetched, for the
games you have. They come from the `updates` folder here, are checked, and go in your own home folder, so there is no reinstalling and no password.
If an update will not start, the arcade goes back to the last one that worked. High scores and tracks are kept.

A new `.deb` is only needed when the app around the games changes.

## Working on it

- `app/` the games, in plain JavaScript. Open `app/index.html` in a browser to play without installing.
- `desktop/` the Electron window and the updater.
- `packaging/` scripts for the icon, the game pack and the `.deb`.

Each game is a line in the `PARTS` table in `app/games/list.js`, naming the files it needs. `packaging/shop.py` makes its
picture and description for the shop (run it when a game is added or looks different).

To send out an update: change the number in `app/version.js`, then

```
python3 packaging/shop.py my_new_game
python3 packaging/make_pack.py "WHAT IS NEW"
git add -A && git commit -m "What is new" && git push
```

To build the installer: `python3 packaging/build_deb.py <electron dist folder> <output folder>`
