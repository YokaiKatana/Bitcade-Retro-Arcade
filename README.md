# Bitcade Retro Arcade

A little arcade of 8-bit and 16-bit pixel games for Linux. Fifty-one games, one room, no quarters needed.

![A few of the games](docs/games.png)

| 8-bit | 16-bit |
| --- | --- |
| Robo Dash | Pixel Kart Run (track builder and racer) |
| Dust Up | Nebula Run |
| Jelly Invasion | Block Drop |
| Mind the Duck | Cable Snake |
| | Brick Buster |
| | Rock Drift |
| | Puddle Jumper |
| | Sunset Sprint |
| | Bubble Bother |
| Rocket Rover | Tin Can Tanks |

Another 36 are in as early demos, marked DEMO on the cabinet:

- **Action:** Bomb Buddies, Pinball Panic, Mole Patrol, Alley Scrap, Dungeon Moggy, Tower Toys, Bat and Ball, Soft Landing, Chopper Rescue, Umbrella Town, Garden Bugs, Light Trails, Skyscraper, Flap Jack, Downhill Duck, Ladder Larks, Tin Can Alley, Hill Blasters, Air Hockey, Egg Panic, Bop the Mole, Beat Street
- **Quieter:** Fishing Frenzy, Claw Machine, Crate Mate, Pixel Golf, Copy Cat, Picture Pairs, Mind Your Step, Double Up, Gem Jam, Slime Stack, Solitaire, Four in a Row, Flip Side, Leaky Pipes

Eleven of them, and Rocket Rover, take 2 or more players. Game pads go to the first players, then the arrow keys with Enter, then WASD with Space.

Press down in the arcade for the whole list. There, C marks a game KEEP, CHANGE or BIN, and X copies the list.

## Playing

| | Keyboard | Game pad |
| --- | --- | --- |
| Move | Arrows or WASD | Stick or D-pad |
| Main button | Z or Space | A |
| Second button | X or Shift | B or X |
| Third button | C | Y or shoulder buttons |
| Pause | Esc | Start |
| Back to the arcade | From the pause menu (Home in the kart game) | Select |
| Full screen | F11 | Settings |
| Music on or off | M | Settings |

## Installing (Debian and friends, 64-bit)

```
sudo apt install ./bitcade-retro-arcade_1.2.1_amd64.deb
```

To remove it: `sudo apt remove bitcade-retro-arcade`

## Updates

Go to **Settings, Check for updates** in the arcade. New games and fixes arrive as a small game pack from the
`updates` folder here, are checked, and go in your own home folder, so there is no reinstalling and no password.
If a new pack will not start, the arcade goes back to the last one that worked. High scores and tracks are kept.

A new `.deb` is only needed when the app around the games changes.

## Working on it

- `app/` the games, in plain JavaScript. Open `app/index.html` in a browser to play without installing.
- `desktop/` the Electron window and the updater.
- `packaging/` scripts for the icon, the game pack and the `.deb`.

To send out an update: change the number in `app/version.js`, then

```
python3 packaging/make_pack.py "WHAT IS NEW"
git add -A && git commit -m "What is new" && git push
```

To build the installer: `python3 packaging/build_deb.py <electron dist folder> <output folder>`
