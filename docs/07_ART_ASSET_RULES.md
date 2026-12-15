# DEVOUR — Art Asset Rules

## ⚠ READ THIS FIRST — THE IMAGES IN THIS PACKAGE ARE REFERENCE ONLY

> **NONE of the `.png` files in the `images/` folder may be shipped inside the game.**
> They are **reference art for the pixel artist** (human or AI). Every sprite, tile and
> portrait in DEVOUR must be **redrawn from scratch in pixels**, by studying these
> references — never by pasting, scaling, downsampling or tracing them into the build.

---

## 1. Why

| Reason | Detail |
|---|---|
| **Wrong format** | The reference renders are 2048×1152 / 1536×1536 / 1328×1776, 24-bit RGB with anti-aliasing and smooth gradients. A 16-bit pixel-art game cannot contain them. |
| **Wrong grammar** | Pixel art is *construction*: individual pixels placed by hand, with a limited palette, readable silhouettes, and dithering **instead of** transparency. A downscaled render is not pixel art — it is a blurry thumbnail, and it looks terrible in motion. |
| **Breaks the art direction** | The whole point of this project is that every demon derives from a **cited primary artwork** (Doré, Blake, Delacroix, Clarke, Tolkien's own drawings, the real gargoyles of Notre-Dame). Shipping an AI render means the game is illustrating *my* interpretation instead of Doré's. That defeats the brief. |
| **Licence uncertainty** | The renders were generated for the purpose of **study**. Their licence status for commercial distribution is unclear. The public-domain originals they are based on are clear. Use the clear ones. |
| **Legal** | Tolkien's own drawings and Ted Nasmith's illustrations are **not** public domain. They may be studied for silhouette only; the resulting pixel art must be original and must not reproduce them. |

---

## 2. The Correct Pipeline

```
 PRIMARY ARTWORK            REFERENCE RENDER            GAME ASSET
 (Doré 1861, Blake 1807,     (images/*.png in this       (pixel art, drawn
  Notre-Dame photos,          package — 2K, smooth)       from scratch)
  Luttrell Psalter)
        │                          │                          │
        └──── study composition ───┴─── study silhouette ─────┤
                                                               ▼
                                              pixels placed by hand / by a
                                              pixel-art AI, at target resolution,
                                              in the locked palette
```

**The reference render is scaffolding.** It exists so the artist does not have to
imagine a Lucifer from nothing — they can look at a Lucifer that is already composed
the way Doré composed his — and then **rebuild it in pixels**.

---

## 3. Hard Target Specifications

Every asset that actually ships in the game must meet all of these.

| Property | Requirement |
|---|---|
| **Resolution** | Characters / demons: **32×32** or **48×48**. Bosses: **64×64**, **96×96**, or **128×128** for the three Circle IX faces. Tiles: **16×16**. Portraits: **64×64**. Full-scene backdrops: **320×180** (native), never more. |
| **Colour depth** | **16-bit equivalent**: max **32 colours per sprite**, and the whole game draws from one shared **64-colour master palette** (see `06_ART_AUDIO_BIBLE.md` §Palette). |
| **Anti-aliasing** | **FORBIDDEN.** Zero semi-transparent edge pixels. `alpha` is either 0 or 255. |
| **Scaler** | Nearest-neighbour only. Sprite import settings: `Filter Mode = Point`, `Compression = None`, `sRGB = off` for palette indices. |
| **Dithering** | Ordered (Bayer 2×2 / 4×4) or checkerboard, used *instead of* gradients. Never use alpha blending to fake a gradient. |
| **Outlines** | 1 px, `SELECTIVE OUTLINE` — darken the sprite's own darkest colour, do not add a new black. |
| **Readability test** | Every sprite must be identifiable at **100 % zoom on a 1280×720 canvas**, and must survive being viewed at 200 % without revealing mush. |
| **Animation** | Frame-by-frame, **not** tweened or warped. Devil/idle = 4 frames, walk = 6, devour = 8, death = 6. |

### Automated gate — add this to CI

```bash
# Fail the build if any shipped asset violates the pixel-art contract.
python tools/check_assets.py --dir assets/ \
    --max-colours 32 \
    --max-size 128 \
    --no-alpha-blend \
    --palette palettes/master_64.gpl
```

`check_assets.py` must reject any image that:
1. exceeds the per-sprite colour cap;
2. contains an alpha value other than 0 or 255;
3. is larger than its class's size limit;
4. uses a colour outside the master palette.

**This is how you stop a 2K reference render from ever reaching the build.**

---

## 4. What the Reference Renders Are For

| Use it for | Do NOT use it for |
|---|---|
| Studying **silhouette** — the shape that must read at 32 px | Shipping as a texture, sprite, backdrop or portrait |
| Studying **composition** — where Doré put Dante, where the light falls | Downscaling to "make it pixel art" (it will look like mud) |
| Studying **palette relationships** — which three colours carry the mood | Tracing with a pen tool and calling it original |
| Pitching the game to a publisher or a new artist | Putting on a loading screen or in a trailer |
| Generating a **palette** — sample 8–12 colours from it, then snap to the master palette | Shipping as a concept frame in-store |
| Being replaced — the moment a real pixel artist draws the sprite, delete the render from the asset folder | Being referenced by a programmer as a placeholder that "they'll swap later" (they won't) |

---

## 5. Replacement Order

The reference renders should be **deleted from the repository** as their corresponding
pixel assets land. Suggested order, matching the critical path:

1. `player_mutation.png` → `sprites/player/assimilation_0..4.png` (5 sheets)
2. `cerberus.png` → `sprites/demons/cerberus_32.png` + 64×64 boss version
3. `lucifer_dore.png` → `sprites/bosses/lucifer_128.png` (three faces, three sheets)
4. `satan_fall.png` → `sprites/bosses/satan_96.png` + Circle II backdrop 320×180
5. `morgoth.png`, `sauron_eye.png` → Circle VI boss + backdrop
6. `cthulhu.png`, `rlyeh_city.png` → Circle V boss + tileset
7. `notre_dame_interior.png` → Circle VIII tileset (3 floors)
8. `cocytus.png` → Circle IX backdrop + ice tileset
9. `concept_gray_plain.png` → Circle I backdrop

**Placeholders:** if a programmer needs something on screen before the artist is ready,
they must draw a **flat-colour blockout sprite** (solid silhouette, 2–3 colours, no
gradient) at the correct resolution — **never** a downscaled reference render.

---

## 6. Instruction to AI Image Tools

If an AI image tool is used as the pixel artist, the prompt **must** contain:

```
16-bit pixel art, [SUBJECT], [SIZE]px sprite,
limited palette of at most 32 colours,
HARD PIXEL EDGES, NO anti-aliasing, NO gradients,
dithering instead of transparency,
1px selective outline,
transparent or flat background,
 centred, facing viewer,
NO text, NO watermark, NO UI,
reference composition only — do not reproduce the source image's rendering style
```

and the result must still pass `check_assets.py`. Generated output is **not** exempt from
the colour-cap and alpha checks — and in practice AI pixel output usually fails them on
the first pass. Budget for a cleanup step in Aseprite: snap to palette, strip
semi-transparent pixels, re-draw the offending edges by hand.

---

## 7. Summary

> **The images in `images/` are homework, not assets.**
> They tell the artist *what to look at*. They are not allowed *in the game*.
> Everything that ships is drawn in pixels, at the locked resolution, from the locked
> palette, and passes the CI gate.
