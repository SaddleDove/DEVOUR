# DEVOUR

**A 16-bit pixel-art descent through nine circles of hell, where every victory costs you a piece of yourself.**

DEVOUR is a turn-based roguelike drawn as a single 320×180 indexed-colour framebuffer. Everything you see and hear is built by TypeScript at runtime: every room, sprite, flavour line and sound. The build contains no image files and no audio files.

![DEVOUR title screen](docs/screenshots/01-title.png)

## 🎮 Play

Play it in the browser: **https://saddledove.github.io/DEVOUR/**

Or run it locally:

```bash
npm install
npm run dev
```

Keyboard only. Click the page once so it takes focus.

| Action | Keys |
|---|---|
| Move | WASD or arrow keys |
| Confirm | Enter, Space, J |
| Cancel | X, K, Backspace |
| Devour (hold) | E or Left Shift |
| Pause and ledger | Esc or P |
| Cycle target | Tab |

## The one rule

> **The stronger the player becomes, the less they remain themselves.**

There is no power-up in DEVOUR. There is only replacement. You swap a piece of yourself for a piece of a demon, and part of the price is always revealed after you agree.

Every demon is a transaction. Eating it grants an organ for one of seven slots (EYE, THROAT, HAND, WING, HEART, BELLY, VOICE), refills some stomach and some blood, and revokes something you could do before: read a sign, carry a lantern, speak, keep your name. Assimilation climbs monotonically through five stages, MAN to EATER to BEAST to WRAITH to ABYSS, and the interface, the mix and the ending card all change with it.

| Result | How the run ends |
|---|---|
| **ASCENT** | Reach the last face with almost nothing eaten and turn on it |
| **THRONE** | Kneel, or arrive carrying Morgoth's iron heart |
| **DEVOUR** | Take all seven organs and eat the last thing in the ice |
| **MASQUE** | Stay at the iron door of Circle VII and let the masque close over you |
| **SHAGGOTH** | Let SAN reach zero at R'lyeh and accept what answers |
| **STARVED** | STARVE reaches zero |
| **TAKEN** | BLOOD reaches zero |

## 🕯️ Nine circles, 102 rooms

| Circle | Name | Rooms | Rule that only holds here |
|---|---|---|---|
| I | GRAY PLAIN | 14 | The vertical slice. Charon, the lake, the dark wood, the descent |
| II | BURNING LADDER | 12 | Satan enthroned. Kneeling opens every later shrine and closes your exit |
| III | MIST-THROAT | 16 | The map lies. A door you already walked through can lead somewhere else |
| IV | JUNIPER TREE | 10 | Mephisto's three trades: fullness, a second heart, or the fine print |
| V | R'LYEH | 13 | SAN drains by room and by text. At zero, TEKELI-LI comes to collect |
| VI | IRON CROWN | 15 | Enemies enter under DREAD. Morgoth's heart is a key and a leash |
| VII | MASQUE | 7 | Stand still ten seconds and your blood goes. The iron door counts knocks |
| VIII | BELLTOWER | 12 | Obsession. Re-entering a room you have already seen costs hunger |
| IX | ICE HELL | 3 | The three faces, and the last question the game asks |

The whole descent is generated from seeds in `src/content/circles.ts` on top of the hand-built Circle I rooms, and an invariant test proves it is one connected chain from the first room to the last.

The roster holds 64 demons with 64 sprites, 53 organs, 51 scripted encounters and 64 memory fragments. Thirteen of those demons cannot be eaten at all: they are hazards, set pieces and NPCs, not meals. Two of them, Cthulhu and Ungoliant, carry two organs and open the pick-one branch of the devour window.

| Exploration | Battle |
|---|---|
| ![Gray Plain](docs/screenshots/02-circle-i-gray-plain.png) | ![Circle I battle](docs/screenshots/11-battle-circle-i.png) |
| ![R'lyeh](docs/screenshots/06-circle-v-rlyeh.png) | ![Mephisto](docs/screenshots/12-battle-mephisto.png) |
| ![Cocytus](docs/screenshots/09-circle-ix-cocytus.png) | ![Circle VI battle](docs/screenshots/13-battle-circle-vi.png) |

## 🩸 Devouring

A demon weakened in battle can be held down with E for 1.2 seconds. Then the camera leaves the battlefield and shows you what you are about to take. A cost card gives the taste first, the price second.

| Hold to devour | Taste, then price |
|---|---|
| ![Devour Cerberus](docs/screenshots/14-devour-cerberus.png) | ![Devour cost card](docs/screenshots/15-devour-taste-and-cost.png) |

A demon with more than one organ opens a second choice: you pick which part comes off it. Collecting one organ for each of the seven slots sets the flag for the DEVOUR ending, and you still need to reach the ABYSS stage on top of that. The tests compute that the encounter table offers at least enough organs to get there.

![Part choice](docs/screenshots/16-devour-part-choice.png)

## ⌨️ Everything else on screen

The dialogue box, the choice panel, the pause ledger and the ending card. The pause screen prints the full ledger of what you are made of, in plain numbers, because it is a record and not a meter.

| Dialogue | Choice |
|---|---|
| ![Dialogue](docs/screenshots/17-dialogue.png) | ![Choice panel](docs/screenshots/18-choice.png) |
| ![The ledger](docs/screenshots/19-the-ledger.png) | ![Ending card](docs/screenshots/20-ending-devour.png) |

## 👁️ Bestiary sheets

All 64 sprites at native size with their keys. The first sheet is Circle I. The other eight are Circles II to IX.

| Circle I | Circle II |
|---|---|
| ![Circle I sprites](docs/screenshots/21-sprites-circle-01.png) | ![Circle II sprites](docs/screenshots/22-sprites-circle-02.png) |
| ![Circle III sprites](docs/screenshots/23-sprites-circle-03.png) | ![Circle IV sprites](docs/screenshots/24-sprites-circle-04.png) |
| ![Circle V sprites](docs/screenshots/25-sprites-circle-05.png) | ![Circle VI sprites](docs/screenshots/26-sprites-circle-06.png) |
| ![Circle VII sprites](docs/screenshots/27-sprites-circle-07.png) | ![Circle VIII sprites](docs/screenshots/28-sprites-circle-08.png) |
| ![Circle IX sprites](docs/screenshots/29-sprites-circle-09.png) | |

## 🎨 The look is a rule, not a taste

`DESIGN.md` is the constitution and it is enforced in code.

- **320×180 native, integer scale only.** No filter, no fractional resampling, no CSS effects.
- **One locked 64-colour palette** (`assets/palettes/master_64.gpl`, byte-identical to `src/render/palette.ts`). A test fails if the two drift apart. Circle I may only use its ash ramp plus single-pixel blood accents and Charon's one gold lantern.
- **No alpha, no blending, no vectors.** Every pixel is transparent or a palette index. Every visual is generated in `src/content/art/*` or `src/render/*` and composited by `Surface.blit`. No DOM, no SVG, no canvas primitives draw the game.
- **Dither is material, not a gradient.** One shared 64×64 Bayer matrix, jittered by noise, gated so low coverage never reads as a regular lattice.
- **Silhouette first.** A sprite is not done until it reads as a black shape at 1× and holds its cut edges at 4×. No symmetric front-facing figures, no chibi proportions, no outer outlines.
- **Three value zones per frame.** Near-black mass, mid ash, one small pale note. No second light source except what the player carries.
- **Audio is synthesised.** Four buses (music, diegetic, body, ui) built from noise and oscillators at runtime. As assimilation rises the music is pulled down and the body is pushed up.

## 🗂️ Repository layout

```
src/
  content/      rooms, circles, demons, organs, encounters, memories, themes
  content/art/  sprite and prop construction (roster holds all 64)
  render/       palette, surface, font, dither, vignette, ui
  game/         run state, save slots, room model, HUD and room view
  scenes/       title, explore, battle, devour, dialogue, choice, pause, ending
  core/         app loop, input bindings, seeded rng
  audio/        runtime synthesis
assets/
  data/balance.json      every tunable number
  palettes/master_64.gpl the locked palette
docs/           the eleven design documents
images/         2K reference renders, study only, never imported
tools/
  shots.ts             renders 29 screenshots headless from the built game
  check_assets.py      asset gate for the reference pipeline
tests/invariants.test.ts
DESIGN.md
```

## ✅ What is proven, and how

```bash
npx tsc --noEmit     # zero output
npx vitest run       # 25 passed
npm run build        # dist/index.html + dist/assets/index-*.js
npm run screens      # 29 renders at 1280x720 into .shots/
```

The 25 invariant tests are the load-bearing claims. They check the locked palette, that every exit leads to a room that exists, that every gated exit is opened by some encounter, that every encounter is survivable on the real battle grid, that the whole descent is one connected chain, that every exit, encounter zone and interactable can be reached from its spawn, that every demon has a sprite, that all seven organs open the true ending, that the final-choice routing is a closed table, that the bite order and organs stay aligned, that taking the voice erases your name, that a full refusal run never starves before Circle IX, that a zero-devour run is eligible for ASCENT, that every player-facing string uses glyphs the font actually has, and that long text wraps inside its panel.

`npm run screens` is the only accepted visual evidence. It boots the built game headless, drives it to each state and writes the exact images used in this README.

## 📚 Design documents

| File | What it holds |
|---|---|
| [`DESIGN.md`](DESIGN.md) | Art constitution. Temperament, palette, typography, taboos |
| [`docs/00_DESIGN_CONSTITUTION.md`](docs/00_DESIGN_CONSTITUTION.md) | The one rule, the pitch, assimilation, the nine-circle table |
| [`docs/01_COMBAT_SYSTEM.md`](docs/01_COMBAT_SYSTEM.md) | Turn-based combat, BLOOD / STARVE / STOMACH, status, devour window |
| [`docs/02_HUNGER_ECONOMY.md`](docs/02_HUNGER_ECONOMY.md) | Hunger as the antagonist, food table, failure states, targets |
| [`docs/03_DEMON_BESTIARY.md`](docs/03_DEMON_BESTIARY.md) | All 64 demons with source passage, organ, grants, revokes, taste, memory |
| [`docs/04_NINE_CIRCLES_WALKTHROUGH.md`](docs/04_NINE_CIRCLES_WALKTHROUGH.md) | Every circle to room level |
| [`docs/06_ART_AUDIO_BIBLE.md`](docs/06_ART_AUDIO_BIBLE.md) | The bite motif, palette, pixel specs, audio buses, mix table |
| [`docs/07_ART_ASSET_RULES.md`](docs/07_ART_ASSET_RULES.md) | Why the reference renders are not assets |
| [`docs/08_ENDINGS_AND_BRANCHES.md`](docs/08_ENDINGS_AND_BRANCHES.md) | The three faces, the endings, hidden variables, branch inventory |
| [`docs/09_QUESTS_NARRATIVE_NPC.md`](docs/09_QUESTS_NARRATIVE_NPC.md) | Memory chains, wall text, NPC roster |
| [`docs/10_TECHNICAL_SPEC.md`](docs/10_TECHNICAL_SPEC.md) | The original technical plan, written around a Unity build |
| [`docs/FULL_GAME_SCOPE.md`](docs/FULL_GAME_SCOPE.md) | The scope that turned the Circle I slice into nine circles |

Documents 00 to 09 are the design the game was built from. `docs/10_TECHNICAL_SPEC.md` describes the original Unity and Aseprite plan and no longer matches the implementation, which is TypeScript, Vite and a code-generated renderer. The other documents also predate a few of the rules that were tightened in code, and `DESIGN.md` and the tests are the authority wherever they disagree.

## 🖼️ About `images/`

The PNGs in `images/` are 2K reference renders used to study composition and silhouette before each demon was redrawn in pixels by code. They are not game assets and the build never reads them. The licence for distributing them commercially is unclear, so they do not ship in the game. Sources include Doré, Blake, Delacroix, Harry Clarke, the Met's Open Access collection, and Tolkien drawings that are still in copyright and were studied for silhouette only.

## 📄 Licence

Code is MIT, see [LICENSE](LICENSE). The writing, sprites, palette and narrative content are CC BY-NC-SA 4.0.
