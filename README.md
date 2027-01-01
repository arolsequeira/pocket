# pocket

A Game Boy-style handheld in the browser with 4 mini-games and 3 LCD palettes.

[**Live demo**](https://arolsequeira.github.io/pocket/)

<p align="center">
  <img src="assets/console.png" alt="console" width="23%" />
  <img src="assets/blocks.png" alt="blocks" width="23%" />
  <img src="assets/breaker.png" alt="breaker" width="23%" />
  <img src="assets/shooter.png" alt="shooter" width="23%" />
</p>

## About

I made this to mess around with a scaled `160x144` pixel canvas and clickable CSS controls. Everything runs right inside the handheld screen. You pick a game from the menu with the D-pad, press **A** or **Start** to play, and hit **Select** / **Shift** to jump back.

Includes Blocks, Brick Breaker, Space Shooter, and Dodge, plus DMG/Pocket/Amber palettes, an optional pixel grid, pause screen, power switch, and high scores saved in `localStorage`. Written in plain HTML, CSS, and vanilla JS with no dependencies.

## Controls

* **Move:** Arrow keys / `WASD` (or click the D-pad)
* **A:** `Z` / `Space`
* **B:** `X`
* **Start / Pause:** `Enter`
* **Select / Menu:** `Shift`

## Run locally

```bash
git clone https://github.com/arolsequeira/pocket.git
cd pocket
```

Open `index.html` in your browser, or run a local server:

```bash
python -m http.server 8000
```
Made by Arol :)