# DEVOUR — Full Game Scope & Acceptance

Written before the nine-circle build started, per HANDOFF §4 P2. Circle I stays the
vertical slice; this change turns it into the complete descent.

## Scope

- **Nine Circles, 102 rooms**: Circle I (14, already built) plus II (12), III (16),
  IV (10), V (13), VI (15), VII (7), VIII (12), IX (3), using the room names and order
  from `docs/04_NINE_CIRCLES_WALKTHROUGH.md` and the room titles in `docs/03`.
- **64 bestiary records** from `docs/03_DEMON_BESTIARY.md`. Every record has a sprite,
  source, circle and stats. Undevourable entities (The Red Death, Hastur, Azathoth) and
  set pieces (The Ebony Clock, The Gargoyle Choir, The Severed Heads, The Previous
  Nameless) remain records and appear as hazards/NPCs, not as combat bodies.
- **Seven part slots** (EYE, THROAT, HAND, WING, HEART, BELLY, VOICE), all obtainable.
  Multi-part bosses exercise the Devour Window's choice branch (HANDOFF P0-1).
- **Five playable endings** plus two failure screens:
  - `ASCENT` — rebel at IX-3 with assimilation <= 1 and no iron heart.
  - `THRONE` — kneel at IX-3, or carry Morgoth's heart / arrive at IX-3 as a WRAITH or
    ABYSS and refuse the final devour.
  - `DEVOUR` — assimilation >= 24 with all seven slots taken at least once, then devour
    Lucifer.
  - `MASQUE` — take Prince Prospero's IRON DOOR nine times in VII-7 and choose STAY.
  - `SHAGGOTH` — let SAN reach 0 in Circle V and accept the transformation.
  - Failure screens: `WOKE UP HUNGRY` (STARVE 0 + BLOOD 0) and `YOU WERE TAKEN`
    (BLOOD 0).
  - The sixth "——" delete-save easter egg from docs/08 is **cut** under that
    document's own opt-out clause: it writes a file outside the game, cannot be
    guaranteed safe on every platform, and is explicitly optional. This is recorded,
    not silently skipped.
- **Circle rules, minimally but actually implemented**:
  - I silence: no ambient score; footsteps and swallowing only.
  - II pride: accepting Satan's seat seals every later shrine and strengthens the blow.
  - III the map lies: revisiting a room can route an ungated back exit somewhere else.
  - IV commerce: Mephistopheles' deals in IV-4 and the Juniper Tree's full relief.
  - V SAN: room sightings and mythos texts drain SAN; zero offers the Shoggoth ending.
  - VI dominion: at WRAITH+ lesser Iron Crown demons begin awed; Morgoth's heart sets
    `heart_iron` and prints `IT FITS.`
  - VII ten seconds: standing still for ten seconds outside the two safe rooms hurts
    and resets the room; Prospero's iron door counts to nine.
  - VIII obsession: revisiting a room extracts a small toll and shifts its light.
  - IX silence/cold: the whole frame runs on the ice ramp with warm accents remapped;
    the three faces resolve at IX-3.
- **Docs deviation (deliberate)**: `DEVOUR` requires all seven slots seen and
  assimilation >= 24, but not a strict first-acquisition EYE→…→VOICE order. With a
  linear 102-room descent the strict order is not reachable; the HUD still pulses the
  seven cavity icons in canonical order as the in-game hint. This is recorded here and
  in HANDOFF.
- **Balance**: assimilation thresholds return to the canonical [3, 8, 15, 24] now that
  54 additional devours exist. Each Circle has at least one one-shot full-starve relief
  and shrines are never within three rooms of each other. Every gated fight must pass
  the existing 100 HP / 12 damage / +2 regen arithmetic; all fights are tuned to pass
  the same model.

## Acceptance

1. `npx tsc --noEmit`, `npx vitest run`, `npm run build`, `npm run screens` all exit 0.
2. A save can walk from I-1 to IX-3; every exit resolves; every gate flag is set by a
   reachable encounter or choice; every arrival/spawn tile and interactable is walkable.
3. Every Circle's shortest "all devour" and "all refuse" route has a non-negative
   STARVE budget (computed in tests from the actual room chain).
4. Saves: three manual slots + autosave still round-trip; manual save from auto slot
   writes slot 1; abandon still double-confirms and erases; corrupt slots are refused.
5. All five endings are reachable from pure functions/state (unit-tested shortest paths)
   and shown by the ending scene.
6. Visuals pass the DESIGN taboo check: no alpha/vector/DOM, palette locked, no ember in
   I, no warm pixels in IX, 3 value zones per shot, silhouettes readable at 1x.
7. At least five visual iteration rounds and three full A–L audit rounds are run by a
   read-only reviewer subagent; every defect is fixed or explicitly recorded.
