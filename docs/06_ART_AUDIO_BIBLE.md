# DEVOUR — Art & Audio Bible

**Version** 1.0 · **Art style** 16-bit pixel art · **Language** all in-game text English

> **Before you read this file, read `07_ART_ASSET_RULES.md`.**
> Nothing in `images/` ships. Everything is redrawn in pixels.

---

## 1. Visual Motif: THE BITE

DEVOUR is not a SCORN clone. SCORN is biomechanical Giger. DEVOUR has one visual
obsession, and it is this:

> **Everything has been bitten.**

- The ground has bite marks (gnawed stone steps)
- Architecture has bite marks (walls with chunks missing, edges scalloped like teeth)
- The sky has bite marks (clouds with a notch taken out of them, tooth-shaped)
- **Your body has bite marks** — one new one per devour, shaped like the dentition of
  whatever you just ate

The bite is the game's visual signature. If a frame contains no bite mark, redraw it.

---

## 2. Master Palette — 64 colours, locked

The entire game draws from this. No exceptions, no "just one more green". Sampled from
the primary references (Doré's engraving greys, Notre-Dame stone, R'lyeh abyssal green,
circle-blood red), then snapped into 16-bit-friendly ramps.

Every sprite may use **at most 32** of these. Every tileset **24**.

### 2.1 Ramp A — ASH (Circle I, UI chrome, stone)
```
#0B0C0E  #16181C  #23262B  #33373D  #454A51  #5A6068  #71787F  #8E959C
#ABB1B7  #C8CDD1  #E3E6E8  #F2F4F5
```

### 2.2 Ramp B — EMBER (Circle II, VI, fire, Morgoth/Sauron)
```
#1A0A06  #331208  #551D09  #7E2C0A  #A83E0C  #CC5518  #E57724  #F0963A
#F7B45C  #FBD08C  #FEE7BC
```

### 2.3 Ramp C — ABYSS (Circle III, V, damp, rot, cosmic green)
```
#04120C  #08231A  #0E382A  #164C39  #1F6349  #2B7D5B  #3A9870  #4CB386
#67CAA0  #86DFBB  #A8F0D4  #C9FAE7
```

### 2.4 Ramp D — BLOOD (Circle VII, pain, devour UI, wounds)
```
#1C0407  #38090F  #5A1018  #7E1A22  #A3242C  #C43038  #DE4A4E  #EC6A6C
#F48C8C  #F9B0AE  #FCD2D0
```

### 2.5 Ramp E — ICE (Circle IX, cold, Lucifer, sanity loss)
```
#050A14  #0A1524  #122238  #1B3150  #26426B  #335588  #436AA6  #5783BE
#709CD0  #8FB8DC  #B0D4EC  #D3EBF6
```

### 2.6 Accent — IVORY & GOLD (rare, meaningful only)
```
#E8D9B5  (ivory — Circle III, the Idol)      #C9973C  (gold — Silmarils, coin, circles IV/VI)
#7B4FA8  (violet — Circle VII room 2)        #2E7D6E  (verdigris — bronze, old doors)
#4A4A4A  (iron — Morgoth, locks, chains)     #FFFFFF  (WHITE — used ONLY for the last frame of any devour)
```

### 2.7 Circle → palette binding

| Circle | Dominant | Accent | Forbidden |
|---|---|---|---|
| I Gray Plain | ASH | — | all saturated colour |
| II Burning Ladder | EMBER | ASH | ABYSS |
| III Mist-Throat | ABYSS (dark end) | IVORY | EMBER |
| IV Juniper Tree | BLOOD | GOLD | ICE |
| V R'lyeh | ABYSS | ICE | EMBER |
| VI Iron Crown | EMBER + iron | GOLD | ABYSS |
| VII Masque | BLOOD + violet | GOLD | ICE |
| VIII Belltower | ASH + ICE | amber (EMBER dark) | ABYSS |
| IX Ice Hell | ICE | WHITE | EMBER, BLOOD |

**Circle IX forbids warm colours entirely.** This is a hard rule enforced by review: if a
warm pixel appears in Circle IX, it is a bug.

---

## 3. Pixel Specifications

| Asset class | Size | Colours max | Frames | Notes |
|---|---|---|---|---|
| Player, per assimilation stage | 32×32 | 32 | 4 idle / 6 walk / 8 devour / 6 death | 5 sheets: MAN, EATER, BEAST, WRAITH, ABYSS |
| Common demon | 32×32 | 24 | 4 / 6 / 4 | — |
| Elite demon | 48×48 | 28 | 4 / 6 / 6 / 6 | — |
| Boss | 64×64 or 96×96 | 32 | 8–16 | Lucifer 128×128, three face sheets |
| Tile | 16×16 | 24 | — | 3×3 autotile sets per Circle |
| Prop | 16×16 / 32×32 | 16 | ≤4 | — |
| Portrait | 64×64 | 32 | 1 | Devour Window macro frames: 96×96, 3 |
| Backdrop | 320×180 | 32 | parallax ×3 | Native res, never higher |
| Item icon | 16×16 | 16 | 1 | — |
| Part icon (devour UI) | 24×24 | 16 | 1 | Silhouette of the organ |

**Import settings (Unity):** `Filter Mode = Point (no filter)`, `Compression = None`,
`Max Size` ≥ native, `sRGB = true` for colour sprites, `Pixels Per Unit = 16`,
`Mesh Type = Full Rect`.

**Camera:** orthographic, `orthographic size = 5.625` at 1280×720 → exactly 72×40.5
tiles of 16 px. Integer pixel snapping on the camera transform, always.

---

## 4. The Player Silhouette — the game's most important sprite

Five sheets. Each is a **superset** of the previous: features are added, never restyled,
so the player can see their own history in the silhouette.

| Stage | Adds | Readable at a glance |
|---|---|---|
| MAN | hooded pilgrim, no face | a person |
| EATER | one slit eye; one hand hooked | a person, altered |
| BEAST | hunched spine; gills; gait wider | not a person |
| WRAITH | torn wings; second heartbeat bulge; desaturated | a demon |
| ABYSS | no face at all; edges dissolving; faint blue glow | a hole |

**Implementation:** compose the player from **layered overlays**, not five separate sheets.
`base_man` + `part_eye` + `part_hand` + `part_wing`… This way a player who took only an
EYE looks different from a player who took only a HAND, and the game engine assembles the
silhouette from the parts record. This is considerably more work and it is the correct
answer — it makes the body an actual data structure the player can read.

---

## 5. Animation Principles

- **No squash and stretch.** This is not a cartoon. Weight is constant and heavy.
- **Devour anim is the best animation in the game.** 8 frames, 0.9 s: the player's jaw
  unhinges slightly, the demon is pulled in, the shoulders lift once, and the new organ
  *shows through the skin* for two frames before settling.
- **Idle is never fully still.** At stage ≥2 the player breathes visibly; at stage 4
  something inside them shifts, occasionally, on its own.
- **Hit stop:** 90 ms on player hits, 140 ms when the player is hit.
- **No tweening.** Ever. Frame-by-frame or nothing.

---

## 6. UI

- **No health bar.** BLOOD is a thin red arc around the portrait.
- **STARVE is the screen vignette.** See §7.
- **STOMACH is a row of 3 (later 5) organ slots** drawn as empty body-cavity outlines
  that fill with the part icon.
- **Font:** a pixel font with real descenders and a Latin extensions glyph set
  (required for the Circle IV/VIII Latin text). Recommended: a 8×8 or 8×16 bitmap font,
  shipped as a texture atlas, **never** a dynamic TTF at small size.
- **The corruption filter:** when the EYE part is equipped, all text passes through a
  substitution table that swaps glyphs for static/noise glyphs. Implement as a post-step
  on the string, before layout — so layout never breaks.

---

## 7. STARVE as Vignette — the signature UI device

There is no hunger number on screen. Hunger is **the screen being eaten**.

| STARVE | Vignette | Read |
|---|---|---|
| 100–75 | barely visible dark corners | fed |
| 75–50 | corners creep inward; edges of the screen nibble | comfortable |
| 50–25 | a third of the screen gone; you see through a keyhole | hungry |
| 25–10 | a small circle of vision, like looking up from a well | desperate |
| 10–0 | the circle pulses with your heartbeat | dying |
| 0 | the dark closes; you hear chewing | dead |

**Implementation:** a fullscreen shader, `starve_vignette`, driven by one uniform
(`_Starve`, 0..1). Edge noise uses a tiling 64×64 Bayer/dither texture, **not** a smooth
radial gradient — the edge must be *toothed*, like a bite, not a fade.

This one device carries the entire mood of the game. Get it right before anything else.

---

## 8. Audio Bible

### 8.1 The one rule

> **Every sound you hear is something you swallowed, moving.**

### 8.2 The four buses

| Bus | Contents | Behaviour |
|---|---|---|
| `MUSIC` | Score (organ,low  strings, waltz) | Present only Circles I–VIII; attenuated by assimilation |
| `DIEGETIC` | World sound: rain, bells, water, gargoyles | Always present |
| `BODY` | Swallowing, breathing, second heartbeat, chitin clicks, the chewing | **Gains level as assimilation rises** |
| `UI` | Menu, part equip, devour confirm | Re-routable to `BODY` at stage 3+ |

### 8.3 Assimilation → mix

| Stage | MUSIC | BODY | What the player notices |
|---|---|---|---|
| 0 | −0 dB | −24 dB | a normal game |
| 1 | −4 dB | −16 dB | a wet noise under everything |
| 2 | −10 dB | −8 dB | several breaths, not all yours |
| 3 | **−∞ (muted)** | −2 dB | silence, and a body that will not stop |
| 4 | muted | 0 dB + `CHEWING` bed | one distant, rhythmic, chewing sound |

### 8.4 The chewing

From Circle I, a very quiet chewing sound exists in the mix, almost below hearing. It
never stops. It is present in every Circle, every menu, every pause screen.

It is eating **the road behind you**.

Players will not notice it for hours. When they do, they cannot un-hear it.

### 8.5 Circle sound signatures

| Circle | Signature | Rule |
|---|---|---|
| I | **none** | Silence is the design. Only footsteps, and your own swallowing. |
| II | pipe organ, ascending, never resolving | Cuts out entirely if you take PRIDE |
| III | a paddlesteamer whistle, once every ~4 min | Kurtz speaks in your voice, using your recorded dialogue lines |
| IV | one violin, detuning by a quarter-tone per visit | Re-tunes only when you pay |
| V | 19 Hz hum, felt not heard | Sub-bass; ensure it is inaudible on laptop speakers and present on a sub |
| VI | choir + hammered iron | Every save point tolls a funeral bell once you have Morgoth's heart |
| VII | a waltz in 3/4 that never reaches the tonic | Stops while the Ebony Clock strikes |
| VIII | one bell strike every 11 minutes | Bell audio is the loudest sound in the game |
| IX | **none** | Only your heartbeat. Plus Kurtz's whisper, if you refused him. |

### 8.6 Key one-shots

| Event | Sound | Note |
|---|---|---|
| Devour start | inhale, 0.4 s | Always. This is the "oh no" cue. |
| Devour complete | wet, 1.2 s, then the new organ's *first beat* | The first beat is a new sound, added to the BODY bus permanently |
| Part revoked | a *missing* sound — the cue you expected does not play | Implement as an explicit silence event, not a missing file |
| Starve 0 | chewing, close, alone | — |
| Player death | `—— woke up hungry.` + the tune (if Hastur caught you) | — |
| Assimilation up | your own heartbeat, doubled | Added to the bed, permanently |

---

## 9. The Bite Mark System (visual + data)

Each devoured part stamps a bite mark on the player sprite, in the dentition of the
source demon. This is data, not an overlay:

```json
{
  "bite_id": "bite_cerberus_01",
  "anchor": "neck_left",
  "sprite": "sprites/player/bites/cerberus_3px.png",
  "dentition": "three_parallel_gouges",
  "permanent": true
}
```

Bite anchors: `neck_left`, `neck_right`, `shoulder`, `ribs`, `thigh`, `wrist`, `jaw`.
Seven anchors — matching the seven wounds the Nameless woke with. **The pre-existing
wounds are bites too. The game never says whose.**