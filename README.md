# Hueloom

**Make colour sing.** Hueloom is a small, tactile colour studio: mix a shade in the well, pull the colour chips into your own order, and take the palette away as CSS.

Built with React 19 and plain CSS — no UI kit, no animation library, no canvas library.

## What it does

- **Mix** — drag inside the saturation/brightness well or the hue rail. Both support the keyboard too (arrow keys; hold Shift for bigger steps).
- **Type it in** — hex codes, `rgb()` / `hsl()`, and CSS colour names such as `tomato` all work. Invalid input shakes and explains itself.
- **Pick from your screen** — on browsers with the EyeDropper API a small "Pick from screen" button appears.
- **Build a deck** — 1 to 8 colour chips. Add a companion colour, remix with a curated set, remove a chip, or reset to the original six. Palette-changing actions can be undone from the toast.
- **Reorder** — hold a chip and drag it left/right (or up/down in the mobile grid). The chip lifts, tilts with your movement, and its neighbours glide out of the way. Keyboard users can focus a chip and press `←` / `→`.
- **Take it with you** — copy the whole palette as CSS custom properties or copy the selected hex.
- **It remembers** — your deck and selection are saved in `localStorage`.

## Mouse-play

The pointer is part of the instrument:

- A pigment-drop cursor chases the pointer while a slower ink ring trails behind and names the action under it (`MIX`, `DRAG`, `COPY`, `ADD`…).
- Soft pools of palette colour drift behind the studio at different depths.
- The eight threads in **the loom** under the studio bow toward the pointer like plucked strings.
- Buttons are magnetic, chips lift on hover, and the well shows crosshair guides while you drag.
- The hand-drawn underline and small accents follow the colour currently in the well.

Everything respects `prefers-reduced-motion`; the custom cursor, parallax, thread physics and FLIP animations switch off.

## Run it

```bash
npm install
npm start      # http://localhost:3000
npm run build  # production build in ./build
```

## A look around

```
src/
  App.js                  state, palette actions, undo, persistence
  App.css                 layout, visual system, pointer animation styles
  index.css               fonts, reset, global tokens
  assets/fonts/           bundled Bricolage Grotesque, Instrument Serif, DM Mono
  lib/
    color.js              colour conversions, contrast, CSS colour parsing, clipboard
    palette.js            curated sets, storage, companion colours, CSS export
  hooks/
    usePointerParallax.js normalised pointer position -> CSS variables
    useReducedMotion.js   listens to the motion preference
  Component/
    Header.jsx            brand, reset, copy CSS
    Hero.jsx              headline + hand-drawn underline
    Backdrop.jsx          drifting colour pools
    Picker.jsx            mixing well + hue rail + eyedropper
    ColorInput.jsx        code / name entry
    PaletteDeck.jsx       chips, drag reordering, remix/add/remove, readout
    LoomThreads.jsx       pointer-reactive thread band
    Cursor.jsx            trailing ring + pigment dot
    Toast.jsx             feedback + undo
```
