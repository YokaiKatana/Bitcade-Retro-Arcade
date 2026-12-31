# Bitcade Retro Arcade

Hosted by Bit the frog: a little arcade of 8-bit and 16-bit pixel games for Linux. Fifty-one games, one wall of televisions, no quarters needed.

![The television wall](docs/wall.png)

![A few of the games](docs/games.png)

| 8-bit | 16-bit |
| --- | --- |
| Robo Dash | Pixel Kart Run (track builder and racer) |
| Dust Up | Nebula Run |
| Jelly Invasion | Block Drop (original, attack and puzzle) |
| Mind the Duck | Cable Snake |
| | Brick Buster |
| | Rock Drift |
| | Puddle Jumper |
| | Sunset Sprint |
| | Bubble Bother |
| Rocket Rover | Tin Can Tanks |
| Bramble Jungle (find four stones and escape the beast) | |
| Bramble Hall (a haunted house with three heroes) | Bomb Buddies (battles, teams and an adventure) |
| Moon Frog (climbing puzzles seen from the corner) | |

Another 35 are in as early demos, marked DEMO on the screen:

- **Action:** Pinball Panic, Mole Patrol, Alley Scrap, Dungeon Moggy, Tower Toys, Bat and Ball, Soft Landing, Chopper Rescue, Umbrella Town, Garden Bugs, Light Trails, Skyscraper, Flap Jack, Downhill Duck, Ladder Larks, Tin Can Alley, Hill Blasters, Air Hockey, Egg Panic, Bop the Mole, Beat Street
- **Quieter:** Fishing Frenzy, Claw Machine, Crate Mate, Pixel Golf, Copy Cat, Picture Pairs, Mind Your Step, Double Up, Gem Jam, Slime Stack, Solitaire, Four in a Row, Flip Side, Leaky Pipes

Eleven of them, and Rocket Rover, take 2 or more players. Game pads go to the first players, then the arrow keys with Enter, then WASD with Space.

Move along the wall and the television you are on starts playing. The tabs along the top show just some of them:
keepers, 8-bit, 16-bit, 2 or more players, or demos. C marks a game KEEP, CHANGE or BIN, and
**Settings, Copy my verdicts** copies the list.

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
time limit, auto fire and a few of its own, such as how lively the jet pack is in Rocket Rover.

## Installing (Debian and friends, 64-bit)

```
sudo apt install ./bitcade-retro-arcade_1.3.0_amd64.deb
```

To remove it: `sudo apt remove bitcade-retro-arcade`

## Picking your games

A new arcade opens with five games: Nebula Run, Block Drop, Rocket Rover, Bramble Hall and Bomb Buddies. The other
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
