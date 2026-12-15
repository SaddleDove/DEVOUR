# DESIGN

DEVOUR — Circle I, the Gray Plain. A 320×180 indexed-pixel descent.

This file exists so the look does not drift. If a change contradicts a rule here,
change the rule first, in writing, and then the pixels.

## 1. Temperament

A woodcut of a place where nothing has been alive for a long time, printed once and
left in the rain. The player is not a hero passing through; the player is the most
dangerous thing on the plain and is also starving.

- **Cold, not gory.** Dread comes from proportion, darkness and the sense of being
  looked at. Blood is one accent colour and it is used sparingly.
- **Engraved, not painted.** Every shape is a silhouette with a cut edge, not a
  rendered object with a gradient.
- **Gaunt, not cute.** Nothing on screen should have mascot proportions. Five heads
  tall at minimum, thin limbs, visible joints, negative space between limbs and body.
- **Quiet, not busy.** A screen is allowed to be mostly empty. Emptiness is cheaper
  than detail and reads as larger.

Reference shelf: Dürer's *Knight, Death and the Devil*; Holbein's *Danse Macabre*;
*Return of the Obra Dinn* (1-bit dither as material); *World of Horror* (manga grain,
hard black); *Faith* (thin line, no fill); *Blasphemous* (religious silhouette).

## 2. Visual strategy

Native resolution is 320×180 and is never resampled except by integer scale.

**Value first, colour second.** The palette is a 12-step ash ramp plus one accent ramp
that is allowed to appear. A frame must have at least three distinct value zones:
near-black mass, mid ash, and one small pale note. If a screen is uniformly mid-grey,
it is wrong, no matter how good the sprites are.

- 0–1: mass. Bodies, tree trunks, the inside of a hood, the dark the camera stands in.
- 2–4: ground and cloth.
- 5–7: air, mist, the lit side of cloth.
- 8–11: one or two things only — an eye, a tooth, a word, the edge of a blade.
- 59 (gold) is reserved for one lantern in the whole circle and belongs to Charon.
  The only other warm note permitted in Circle I is blood-red 40–41 in single pixels
  (the Furies' eyes, the player's heart overlay); it stays an accent, never a field.

**Silhouette is the design.** A figure is authored as row spans, not as a blob with
features on it. If the silhouette is not readable at 1× as a black shape, no amount of
interior detail will save it.

**Light comes from the top-left and from whatever the player is carrying.** `form()`
lifts the sky-facing and left-facing edges, `rimLight()` puts one pale cut on the
silhouette, and a dithered pool of lifted ash sits under the player. There are no
second light sources except the lantern. In battle the walker's ash tones 4/5 are
lifted by one slot before the Circle palette is applied (the `hero` LUT in
`src/scenes/battle.ts`) so that the protagonist is not a mid-grey cut-out on a
mid-grey field; he must never outshine the lantern.

**Dither is material, never a gradient.** One shared 64×64 Bayer matrix, jittered by
noise so the pattern reads as grain and not as a halftone screen. Below ~12% coverage
dither stops reading as tone and starts reading as a lattice of dots; gate it, and make
the gate ragged.

## 3. Colour

The palette is locked (`assets/palettes/master_64.gpl`, mirrored in
`src/render/palette.ts`). Circle I uses ramp A plus ivory 58, Charon's gold 59 and
single-pixel blood accents 40–41 as stated above. Ember, abyss, blood and ice exist
for later circles and must not leak into this one beyond those accents.

No alpha. No blending. A sprite pixel is either transparent or one palette index.

## 4. Typography

5×7 caps in a 6×10 cell, fixed advance, hand-authored. Fixed advance is load-bearing:
the EYE corruption filter substitutes glyphs one for one and must not reflow text.

- Title: the same font at 4×, wide tracking, with a bite taken out of it.
- Room names: 1× with 2px tracking, never inside a box, never behind a dithered
  banner. They are letterpressed straight onto the ground with a one-pixel void
  shadow, and they fade out. A veil behind them turns the name into a caption;
  the shadow is what keeps it legible over ash without adding a plate.
- Body: 1×, left-aligned, 10px leading, no justification.
- Written exception: the ending card's chorus may use 9px centred lines, and
  dialogue inscriptions/memory fragments may use 12px centred lines (stone-carved
  voice). Everything else is 10px left-aligned body or 1× room names.
- UI chrome: hairlines and corner brackets. A plate is an ink pool with a ragged
  fringe and rules on two sides only; closing the other two turns a menu into a
  card. Panels are drawn procedurally by `drawPanel` (`src/render/ui.ts`); there is
  no bitmap nine-slice (the old one was deleted), and the HUD never uses a panel.

## 5. Layout and interaction

- The HUD lives in the top-left corner as an incision: portrait, stage, a blood line,
  and a stomach row. The row shows three cavities at the start and grows to eight once
  a belly organ is taken (`src/game/render/hud.ts`). It has no frame and no background
  plate, only a feathered shadow veil so the world does not show through the letters.
  The blood line is the one permitted short bar; it has no ticks and no number.
- Written exception: the pause ledger and the battle organ panel print exact resource
  numbers (BLOOD 100, 12 BLOOD). They are a text record, not a meter, and are exempt
  from the no-numbers rule below.
- The room is the screen. Camera follows at 0.22 lerp and snaps on room change.
- Battle is staged without a border: the ash runs off all four edges and dissolves into
  the dark where the watchers are. Only their eyes are drawn.
- Never put a number on a resource that can be read as a length, an arc, or a row of
  marks.

## 6. Design taboos

- No rounded rectangles. No drop shadows. No cards. No pills.
- No gradients made of bands. No CSS effects, no filters, no scaling that is not an
  integer.
- No outline drawn outside a sprite. Volume comes from `form()` and `rimLight()`.
- No symmetric front-facing figures. Asymmetry is what makes a thing look alive and
  therefore wrong.
- No emoji, no icon fonts, no UI icon set. Icons are hand-made sprites or absent.
- No "atmospheric particle system" of coloured dots. Ash motes are 1px ash, and few.
- No smiling, no chibi, no big heads, no thick cartoon outlines, no saturated colour.
- No explanatory text on screen where an image can carry it.

## 7. Execution requirements

- Every visual is generated in `src/content/art/*` or `src/render/*` and composited by
  `Surface.blit`. Nothing is drawn with DOM, SVG or canvas primitives.
- All randomness in art is seeded and stable across runs.
- Art must survive `npm run screens` (headless 1280×720 renders of title, two rooms,
  battle, devour) and be inspected at 4× before it is called finished.
- A sprite is not done until it has been read at 1× as a black shape, then at 4× for
  the cut edges.
