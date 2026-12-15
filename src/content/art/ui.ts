/**
 * UI glyphs, authored as pixels like everything else: organ icons and the three battle
 * intent markers. Panels and slots are drawn procedurally in render/ui.ts; there are no
 * bitmap frames or cursors left in the bundle.
 */

import { art } from '../../render/art';

/** Part icons, 14x14 silhouettes of the organ itself. */
export const PART_ICON: Record<string, ReturnType<typeof art>> = {
  eye: art(
    'ash',
    `
....0000....
..00555500..
.0555555550.
05550005550.
05500000550.
.0555555550.
..00555500..
....0000....
`,
  ),
  throat: art(
    'ash',
    `
...000000...
..05555550..
.0550000550.
.0500000050.
.0500000050.
.0550000550.
..05555550..
...000000...
`,
  ),
  hand: art(
    'ash',
    `
..0.0.0.
.0505050
.0555550
.0555550
..05550.
...050..
`,
  ),
  wing: art(
    'ash',
    `
000....000
0550..0550
0555005550
0555555550
.05555550.
..055550..
...0000...
`,
  ),
  heart: art(
    'ash',
    `
..00.00..
.0550550.
055555550
055555550
.0555550.
..05550..
...000...
`,
  ),
  belly: art(
    'ash',
    `
..00000..
.0555550.
055555550
055555550
055555550
.0555550.
..00000..
`,
  ),
  voice: art(
    'ash',
    `
...000...
..05550..
.0555550.
.0500050.
.0555550.
..05550..
...000...
`,
  ),
};

/** Skull intent marker: the demon will strike. */
export const INTENT_ATTACK = art(
  'ash',
  `
..0000..
.033330.
03344330
03300330
03300330
.033330.
..0000..
`,
);

/** Eye intent marker: the demon is watching. */
export const INTENT_WATCH = art(
  'ash',
  `
...000...
.00333300
0334333430
.00333300
...000...
`,
);

/** Kneel marker: the demon is offering. */
export const INTENT_KNEEL = art(
  'ash',
  `
...000...
..03330..
..03330..
.0333330.
033333330
000000000
`,
);
