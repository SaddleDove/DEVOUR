# DEVOUR — Technical Specification

**Version** 1.0 · Written so that an engineer (or an AI coding agent) can start building
from this document alone.

---

## 1. Recommended Stack

| Layer | Choice | Why |
|---|---|---|
| Engine | **Unity 2022 LTS** (URP, 2D Renderer) | Best pixel-art pipeline: pixel-perfect camera, tilemaps, Aseprite importer |
| Alt engine | Godot 4.x | Free, excellent 2D, simpler if budget is zero |
| Language | C# (Unity) / GDScript+C# (Godot) | — |
| Level editor | Tiled → `.tmx` importer | Writers can edit rooms without opening the engine |
| Sprite authoring | **Aseprite** | Palette locking, indexed colour, animation, CLI export for CI |
| Data | JSON (ScriptableObject wrappers) | All balance numbers external |
| Save | JSON + checksum, 3 slots + autosave | Must survive name erasure |
| Audio | FMOD or Unity Audio Mixer | Need runtime bus re-routing for assimilation |
| Version control | Git + Git LFS | PNGs in LFS |
| CI gate | `tools/check_assets.py` | Rejects non-pixel-art assets — see `07_ART_ASSET_RULES.md` |

---

## 2. Repository Layout

```
DEVOUR/
├── docs/                     ← the 11 design documents
├── images/                   ← REFERENCE RENDERS ONLY — never imported by the build
│   ├── 01_gray_plain/
│   ├── 02_burning_ladder/
│   ├── 05_rlyeh/
│   ├── 06_iron_crown/
│   ├── 08_belltower/
│   ├── 09_ice_hell/
│   └── reference_art/
├── assets/                   ← everything that actually ships
│   ├── art/
│   │   ├── sprites/          ← 32/48/64/128 px, ≤32 colours, no AA
│   │   ├── tilesets/         ← 16 px
│   │   ├── backdrops/        ← 320×180
│   │   └── ui/
│   ├── palettes/master_64.gpl
│   ├── audio/{music,sfx,body}/
│   ├── data/{parts,demons,circles,balance,text}/
│   └── levels/*.tmx
├── tools/check_assets.py
└── src/
```

**Rule:** `images/` is in `.gitignore` for the runtime project, or lives in a sibling
`reference/` repo. It must be impossible to accidentally ship a 2K render.

---

## 3. Core Data Schemas

### 3.1 Part
```json
{
  "id": "part_throat_cerberus",
  "slot": "throat",
  "source_demon": "cerberus",
  "display_name": "ACID BREATH",
  "stomach_slots": 1,
  "grants": ["acid_breath"],
  "revokes": ["speak", "pact", "persuade"],
  "bite_anchor": "neck_left",
  "bite_sprite": "sprites/player/bites/cerberus_3px.png",
  "memory_fragment": "mem_cerberus_01",
  "overlay_sprite": "sprites/player/parts/throat_cerberus.png",
  "taste_text": "Sour, like a fruit bitten before it ripened."
}
```

### 3.2 Demon
```json
{
  "id": "cerberus",
  "circle": 1,
  "tier": "boss",
  "size": "64x64",
  "sprite": "sprites/demons/cerberus_64.png",
  "blood": 320,
  "starve_reward": 45,
  "resists_devour": true,
  "qte_difficulty": 0.55,
  "observation_states": {
    "predatory": "aggro_on_sight",
    "wary": "hold_and_probe",
    "reverent": "kneel_and_offer"
  },
  "parts": ["part_throat_cerberus"],
  "memory": "mem_cerberus_01",
  "reference": "Gustave Doré, Cerberus, 1861 (Inferno Canto VI)"
}
```

### 3.3 Save
```json
{
  "version": 1,
  "slot": 0,
  "display_name": "——",
  "display_name_derived": true,
  "circle": 5,
  "room": "V-11",
  "assimilation": 11,
  "parts": ["part_eye_sauron", "part_throat_cerberus", "..."],
  "assimilation_locked": true,
  "blood": 74,
  "starve": 51,
  "san": 62,
  "stomach_slots_used": 3,
  "flags": { "name_lost": false, "heart_iron": false, "seven_parts": false },
  "counters": { "self": 34, "debt": 12, "devours": 11, "refusals": 4 },
  "memory_chain": { "circle_1": 6, "circle_2": 3 },
  "shrines_consumed": ["I-3", "II-3"],
  "corpses_left": ["phlegyas@I-10"],
  "part_order": ["eye_sauron", "throat_cerberus", "..."],
  "checksum": "sha256:..."
}
```

**Two fields that must never be aliased:** `blood` and `starve`. And
`assimilation_locked` is **write-once** — no code path may clear it, including New
Game+.

---

## 4. The Assimilation Overlay System

The player sprite is **composed at runtime from part overlays**, not swapped for a
pre-drawn stage sprite.

```
PlayerRenderer
 ├─ base:  sprites/player/base_man_32.png        (4-frame idle, 6-frame walk)
 ├─ overlay[slot=eye]:    parts/eye_sauron_32.png
 ├─ overlay[slot=throat]: parts/throat_cerberus_32.png
 ├─ overlay[slot=hand]:   parts/hand_phlegyas_32.png
 ├─ overlay[slot=wing]:   parts/wing_beelzebub_32.png
 ├─ overlay[slot=heart]:  parts/heart_mephisto_32.png
 ├─ overlay[slot=belly]:  parts/belly_shoggoth_32.png
 ├─ overlay[slot=voice]:  parts/voice_lilith_32.png
 └─ bites[]:              bites/cerberus_3px.png @ neck_left
```

- Each overlay is a 32×32 indexed sprite sharing the master palette, drawn at a fixed
  `sortingOrder` above base.
- Overlays are **animated in lockstep** with base (same frame index). Author them as
  same-frame-count sheets.
- **Palette remap at stage 3+:** a GPU-side palette swap (`_RemapLut`) desaturates the
  base toward ASH and pushes the overlays toward ABYSS. One shader, one LUT per stage.
- Bite marks are drawn last, at `sortingOrder + 2`, anchored to named sockets on the
  base rig.

**Why:** a player who took only an EYE must look different from a player who took only a
HAND. Five pre-drawn stage sheets cannot express that. Overlays can, and they make the
body an actual data structure the player reads.

---

## 5. Systems Inventory

| System | Key classes | Notes |
|---|---|---|
| Turn engine | `BattleController`, `TurnQueue`, `ActionResolver` | Deterministic, seeded RNG for replay |
| Grid / pathing | `HexGrid`, `Pathfinder` (A*) | Diagonal = 2 cost |
| Parts | `PartDatabase`, `PartInstance`, `OverlayComposer` | `revokes` enforced by interaction layer, **not** UI greying |
| Devour | `DevourWindow`, `DevourQTE`, `BiteStamp` | Hold 1.2 s, unskippable ×3 |
| Hunger | `StarveMeter`, `VignetteController` | One shader uniform |
| Assimilation | `AssimilationTracker` | Monotonic; raises `OnStageChanged` → audio reroute |
| SAN | `SanityMeter` | Circle V only; 0 → Shoggoth route |
| Observation AI | `DemonBrain` (3 modes) | Reads assimilation, not player stats |
| Text corruption | `TextFilter`, `GlyphSubstitutionTable` | Length-preserving |
| Corpses | `CorpseManager` | Persistent per Circle, landmark behaviour |
| Memory chains | `MemoryChainTracker` | Completing a chain unlocks one narrative |
| Endings | `EndingResolver` | Reads hidden vars + flags only at IX-3 |
| Save | `SaveService` | Display name is **derived**, never a key |

---

## 6. The Vignette Shader

The signature UI device. Keep it simple and make it *toothed*.

```hlsl
// starve_vignette.shader  — fullscreen blit, after post-processing
Properties {
    _MainTex   ("Source", 2D) = "white" {}
    _NoiseTex  ("Bayer 64x64", 2D) = "gray" {}
    _Starve    ("Starve 0..1", Float) = 0.0   // 1 = full belly
    _Color     ("Edge colour", Color) = (0.02,0.02,0.03,1)
}
// fragment:
//   float d  = distance(uv, float2(0.5,0.5));
//   float edge = _NoiseTex.Sample(s, uv* ScreenParams.xy / 64.0).r;
//   float mask = smoothstep(_Starve*0.75 + edge*0.06, _Starve*0.75 + edge*0.06 + 0.04, d);
//   return lerp(col, _Color, mask);
```

**Critical:** the edge must be **dithered and toothed**, not a soft radial fade. The dark
is *biting* inward. A smooth gradient reads as "vignette"; a Bayer-noise edge reads as
"something is eating the screen".

`_Starve` is the only value the game writes. Everything else is in the shader.

---

## 7. Audio Routing

```
Mixer buses:  MUSIC ─┐
              DIEGETIC ─┤
              BODY ─────┼──► Master
              UI ───────┘

OnAssimilationStageChanged(stage):
    music.SetVolume( db[stage] )        // 0, -4, -10, -inf, -inf
    body.SetVolume( bod[stage] )        // -24, -16, -8, -2, 0
    if stage >= 3: ui.SendTo(BODY)      // UI sounds become body sounds
    if stage == 4: chewing.Play(loop)
```

`db[] = { 0, -4, -10, -144, -144 }` · `bod[] = { -24, -16, -8, -2, 0 }`

The chewing bed is **one looping asset, always playing from Circle I at −40 dB**, ramped
up. It must exist in the mix from the first minute or the reveal in Circle V does not
land.

---

## 8. Performance Targets

| Target | Budget |
|---|---|
| Resolution | 1280×720 native, integer-scaled to display |
| Frame time | 16.6 ms (60 fps), 8.3 ms on modern hardware |
| Draw calls | < 250 (sprite atlas per Circle, GPU instancing for tiles) |
| Texture memory | < 400 MB (all sprites indexed/16-bit where possible) |
| Load time | < 3 s between rooms; < 8 s between Circles |
| Save write | < 100 ms, atomic (write temp + rename) |

---

## 9. Testing Checklist

- [ ] A player who devours nothing can reach Circle IX (route exists, is brutal)
- [ ] A player at ASSIMILATION 4 cannot read any text and can still finish the game
- [ ] Every `revokes` entry actually removes the interaction from the interaction layer
- [ ] No save slot ever displays a name after VOICE is taken
- [ ] `assimilation` never decreases, including across New Game+
- [ ] The chewing sound is audible on a sub and inaudible on laptop speakers (by design)
- [ ] Circle IX contains zero warm-coloured pixels
- [ ] `check_assets.py` passes on every asset in `assets/`
- [ ] No file from `images/` is referenced by any scene, prefab or addressable
- [ ] Ending `DEVOUR` is reachable and the part order is discoverable
- [ ] Corpses from refused devours persist for the whole Circle and appear on the lake in IX-2

---

## 10. Build Order (suggested milestones)

| Milestone | Contents | Exit criteria |
|---|---|---|
| **M1 — Vertical slice** | Circle I rooms I-1…I-4, player overlay system, devour window, vignette, one demon (Cerberus) | You can get hungry, fight, eat, and see your silhouette change |
| **M2 — The verb** | All 7 part slots, `revokes` enforcement, memory chains, bite stamps | Every part both grants and removes something; CI gate live |
| **M3 — Circles I–III** | 3 Circles, 30 demons, observation AI modes | The world visibly changes how it treats you |
| **M4 — Circles IV–VI** | Pact system, SAN, Circle rules | Three different pressure models working |
| **M5 — Circles VII–IX** | 10 s rule, obsession geometry, the three faces | All 6 endings reachable |
| **M6 — Audio** | 4 buses, assimilation reroute, chewing bed, per-Circle signatures | Silence in I and IX is intentional and checked |
| **M7 — Polish** | Hit stop, devour anim, hit reactions, NG+ | Passes §9 checklist |

**M1 is the whole game in miniature.** If M1 does not produce unease, no amount of
content will fix it — rebuild M1.