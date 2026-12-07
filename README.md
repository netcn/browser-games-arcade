# Browser Games Arcade

Source for [game.netcn.org](https://game.netcn.org/), a collection of 49
instant-play browser games. Static HTML/CSS/JS, no backend, PWA offline support.

## Structure

- `index.html` — arcade home.
- `games.js` — game registry.
- `games/<id>/` — individual game pages.
- `sw.js` — service worker and offline cache.
- `shell/` — shared navigation and theme assets.

## Build

The published site is static. Open `index.html` through any static server; no
npm build is required.

## License

- Content and game code: CC BY 4.0.
- Site shell and build code: MIT.

Commercial use, modification and redistribution are allowed with credit to
**netcn.org**, a link to <https://netcn.org/> and the CC BY 4.0 license. See
`LICENSING.md`.

Open-source entry point:
<https://github.com/netcn/open-web-tools-templates>
