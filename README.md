<p align="center"><a href="https://snope.pages.dev"><img src="media/banner.gif" width="1280" alt="The Snope logo at night. A small snowboarder hops down its letters, backflips past the moon and rides off"></a></p>

<p align="center"><b><a href="https://snope.pages.dev">Play it in your browser</a></b> · <a href="#run-it-yourself">Run it yourself</a></p>

Snope is a cozy snowboard and ski game. You ride hard, you land something you didn't mean to, and then you sit down and look at the mountain.

It's real 3D, drawn small and turned into pixel art while you play. There's no game engine and there are no sprites: every mountain, tree, jacket and rubber duck is built in code.

![Riding four mountains in turn, by board and by skis, from day to night](media/ride.gif)

## What's in it

- **Four open mountains:** the Alps, Japan, Norway and Patagonia, each 3.6 km from summit to village. There are side runs, a lift and ten things to find on each. The sides have no walls.
- **Board or skis,** with the real names for spins, flips and grabs, combos worth up to four times the points, and a guide that shows you how.
- **A wardrobe** with more than eighty things to wear. Some are sensible.
- **Day, golden hour and night,** whenever you like.
- **Sitting down.** Stop, and the rider sits. Look around for as long as you want.

![Five outfits going off jumps: a dragon, a night-shift Santa, a cow, a diver and a picnic](media/outfits.gif)

## Controls

| | Keyboard |
|---|---|
| Steer | Left and right arrows |
| Faster, slower | Up and down arrows |
| Jump | Hold Space, then let go |
| Grab | Shift or G, in the air |
| Pause | Esc |

It works with touch too. The website and the guide in the pause menu show every trick.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints. `npm run build` checks the types and writes the website to `dist/`.

`/lab.html` holds test sheets that draw many versions of one thing in a single picture. Try `/lab.html?sheet=outfits`, `?sheet=press` or `?sheet=fall`.

## How it's put together

| Folder | What's there |
|---|---|
| `src/game` | The ride: input, tricks, falls, finds, score |
| `src/rider` | The rider, from joints and springs to every garment |
| `src/world` | Mountains, woods, buildings, and snow that bends under the board |
| `src/render` | The pass that turns 3D into flat colour, round dots and chunky pixels |
| `src/look` | Colours of every place and time of day |
| `src/site` | The website around the game |
| `src/lab` | The test sheets |
| `brand` | Logo, icons, typeface and pictures the website uses |

Built with TypeScript, [Vite](https://vite.dev) and [Three.js](https://threejs.org), and nothing else.

## Still to come

A companion that rides along, a jazz radio, races, and phones. None of it is in the game yet.

## Credits

Snope is made by [Alessandro Signorile](https://github.com/AleSignorile12): the idea, the design and the game.

## Licence

© 2026 Alessandro Signorile. Snope is source-available, not open source, under the [Business Source License 1.1](LICENSE). You may read, copy and change the code for non-production use. Any production use needs permission first. On 24 December 2030, or four years after a version is first published if that comes sooner, that version changes to the Apache License 2.0.

The licence gives no rights to the Snope name or logo. Three.js and the Tektur font belong to their authors; their licences are in [`public/licences.txt`](public/licences.txt).
