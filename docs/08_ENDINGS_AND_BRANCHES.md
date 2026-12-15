# DEVOUR — Endings, Branches & the Debate at the Throne

**Version** 1.0 · **Spoilers: the entire game.** · All player-facing text is English.

---

## 1. How an Ending Is Chosen

**The player never chooses an ending.** There is no ending select, no morality meter on
screen, no "your alignment" screen. The ending is computed at the moment the third face
opens its mouth, from three hidden variables:

| Variable | Range | Raised by |
|---|---|---|
| `ASSIMILATION` | 0–24 | Every devoured part (monotonic — never decreases) |
| `SELF` | 0–100 | Refusing devours, sparing demons, refusing Mephistopheles, refusing the throne, keeping your name |
| `DEBT` | 0–100 | Pacts signed, human flesh eaten, demons fed to other demons, Prince Prospero's iron doors |

Plus four boolean flags:

| Flag | Set when |
|---|---|
| `FLAG_NAME_LOST` | You took Lilith's VOICE, or sold your name at the Juniper Tree |
| `FLAG_HEART_IRON` | You devoured Morgoth's HEART |
| `FLAG_SEVEN_PARTS` | All seven part slots have been filled at least once |
| `FLAG_KURTZ_REFUSED` | You walked out of III-15 and left him on the bed |
| `FLAG_HASTUR_TUNE` | Hastur caught you in V-8 |

The player can see none of these. They can only feel them.

---

## 2. The Three Faces

Lucifer does not have a health bar. He has **three arguments**, one per face. Dante's
sexes them by betrayal; DEVOUR uses that structure exactly.

### Face One — the RED face · traitors to kin · **the Reasoning**

He asks three questions. Each costs you in proportion to what you have eaten.

> **Q1.** "You ate the boatman. He was doing his job. Was that hunger, or was that
> convenience?"
>
> **Q2.** "You ate the woman in the grove. She talked to you for an hour. Did you
> listen, or were you counting?"
>
> **Q3.** "You ate the man on the bed. He said your name. Did you recognise it?"

**Mechanic:** for each demon you devoured that had named dialogue, one question is added,
and each answer you give that contradicts your own past actions deals
`2 × (parts you hold)` damage. **You are damaged by your own dishonesty**, scaled by how
much of yourself you have replaced.

A player who ate nothing takes no damage here. A player at ASSIMILATION 24 who lies
through all three questions dies in the first thirty seconds of the final fight.

### Face Two — the YELLOW face · traitors to country · **the Allegiance**

> "I did not fall. I refused. There is a difference and you have forgotten it, because
> you have been refusing everything and calling it appetite."

Two options:

| Option | Effect |
|---|---|
| **`KNEEL`** | +50 % all stats for the final phase, and `DEBT +20`. You may never again refuse a devour — the prompt is replaced by `OBEY`. |
| **`REBEL`** | Full fight, no buffs. Unlocks the `ASCENT` ending path. |

### Face Three — the BLACK face · traitors to benefactors · **the Identity**

The mirror. He shows you your own silhouette — the assembled one, from the part-overlay
system — and asks:

> "Which of these is you?"

This is not a menu. There is no option. **The game reads your `ASSIMILATION` and answers
for you.** What happens next depends entirely on §3.

---

## 3. The Endings

### ⬤ ENDING A — `ASCENT`
**Condition** — `ASSIMILATION ≤ 1`, `HEART_IRON` false, `REBEL` chosen at face two.

You did not eat Lucifer. You climbed out through the gap in his wings.
You are back on the surface. You are still you.

**And you remember nothing.** Not your name, not the seven bite marks, not why you flinch
when someone opens a door. You live an ordinary life, and at the end of it, dying, you
smell burnt feather and a fragrance you cannot place.

**This is the only good ending. It is also the emptiest.**
The credits roll over a bright, ordinary street at noon — the brightest image in the
game, and it is unbearable because you have spent thirty hours in the dark.

---

### ⬤ ENDING B — `THRONE`
**Condition** — `KNEEL` at IX-3 (always), or `REBEL` with `HEART_IRON` true, or `REBEL`
at `ASSIMILATION ≥ 2`. (`endingForFinal` in `src/scenes/ending.ts`.)

Lucifer looks at you and says: **"Brother."**

The fight is cancelled. He moves off the ice. You sit down.

The ice is cold, and your iron heart warms for the first time. Then you notice: this seat
has only ever held one person, and that person is now **fourteen people**, all inside you,
and they have started talking, and you can no longer tell which sentence is yours.

Above the nine Circles, the gate of Heaven **opens**.

Nothing comes out.

**Because the gate opens from the inside.**

---

### ⬤ ENDING C — `DEVOUR` (true ending)
**Condition** — ABYSS stage (`ASSIMILATION ≥ 24`, the final threshold in
`assets/data/balance.json`) **and** `FLAG_SEVEN_PARTS` (all seven part slots filled at
least once: `EYE`, `THROAT`, `HAND`, `WING`, `HEART`, `BELLY`, `VOICE`). The shipped
build does not enforce an acquisition order; the slots only need to have been filled.

You devour him. All of him. Three faces, six wings, and every name of every traitor he
has swallowed in three thousand years.

**The screen goes black.**

Then you hear your own heartbeat — but it is a bell.
Then you look down, and you cannot see your hands.
Then you try to say one word, and you cannot — the *no* was taken from you on the
Burning Ladder, by Belial, and you have been agreeing ever since.

You sit down.
You wait.

**You are waiting for the next pilgrim.**

---
`D E V O U R`

New Game **+** unlocks. On the next run, **your character model is last run's you** —
same bites, same parts, same name (or the "——" where your name was). And in Circle I,
Minos is no longer in his chair.

---

### ⬤ ENDING D — `MASQUE` (hidden)
**Condition** — take Prince Prospero's `IRON DOOR` nine times, then choose `STAY`.

You seal the last room. Time stops inside. You are warm, and safe, and nothing can reach
you, and you will never leave, and the waltz is still playing, and it ended an hour ago.

The game does not fade out. **It stays on you, in the room, forever, until the player
quits.** The only sound is the clock, and it has stopped too, so there is no sound.

---

### ⬤ ENDING E — `SHAGGOTH` (hidden)
**Condition** — `SAN` reaches 0 in Circle V and you accept the transformation.

You stop being the player character and become a Shoggoth. In the shipped build,
accepting the TEKELI-LI prompt until the last line plays sends the run straight to the
`TEKELI-LI` ending card (it does not continue to Circle IX). Every devour becomes
automatic, dialogue becomes `TEKELI-LI`, and the ending screen is a wall of text in a
language the player cannot read — except the last line, which is:

> *it was hungry. it remembered being hungry. it remembered the word for it.*

---

### ⬤ ENDING F — `——` (the secret)
**Condition** — `FLAG_NAME_LOST` is set, and at a save screen the player chooses
`DELETE SAVE`. **Not implemented in the shipped build: cut under the rule below, and
must not be added back for Steam.**

Nothing happens. The game exits cleanly.

There is a new file on the player's desktop. Its name is **the player's real name**.
It will not open.

*(Implementation: this is an easter egg. It writes an empty 0-byte file to the user's
Documents folder using the OS account name. It must be opt-in, must not run on
console platforms, must be disabled in the Steam build unless a launch flag is set, and
must be disclosed in the EULA. If any of those cannot be guaranteed — cut it.)*

---

## 4. Ending Matrix (for QA)

| Ending | Assim | Self | Debt | Key flags | Length |
|---|---|---|---|---|---|
| ASCENT | ≤1 | high | low | REBEL | full |
| THRONE | any (KNEEL) or ≥2 (REBEL) | any | any | KNEEL or HEART_IRON | full |
| DEVOUR (true) | ABYSS (≥24) | any | any | SEVEN_PARTS | full + NG+ |
| MASQUE | ≤3 | mid | high | 9 × iron door | ~60 % |
| SHAGGOTH | 4 | 0 | any | SAN 0 in Circle V | ends at Circle V |
| —— | any | 0 | any | NAME_LOST + delete save | cut in shipped build |

**QA note:** `DEVOUR` requires ABYSS (24 devours) **and** all seven slots filled at
least once; with 58 organs on the boards in Circles I–IX that is reachable on the
all-devour route (`tests/invariants.test.ts` proves both halves). The order-only
requirement from the original pitch was cut: it was undiscoverable and punished
players for a system they could not see. Telemetry should still log acquisition order
in playtest builds.

---

## 5. Branch Inventory

Every branch in the game, in one place, for the writer and the QA team.

| # | Location | Choice | Consequence |
|---|---|---|---|
| B1 | I-2 Gate | read the inscription (EYE) | Unlocks the scratched warning; `SELF +2` |
| B2 | I-5 Limbo | devour a noble soul | +20 STARVE, +1 part, **permanently deletes a lore branch used in Circle VII** |
| B3 | I-8 Cerberus | walk away | He follows you to I-11; the Furies will not approach; `SELF +5` |
| B4 | I-10 Styx | pay Phlegyas (a part) / fight him | Paying is faster; fighting risks GNAW |
| B5 | II-11 Throne | accept / refuse | PRIDE (no saves) vs full boss fight |
| B6 | II-4 Pandæmonium | walk the floor | Free passage; first "mistaken for a demon" beat |
| B7 | III-15 Kurtz | devour / say nothing | VOICE part + codex overwrite / his corpse follows you to Circle IX |
| B8 | III-22 The Russian | take his mapscrap | It is wrong; costs you ~10 min, and `SELF +3` |
| B9 | IV-4 Mephistopheles | three standing deals | Each is a permanent rewrite of a system |
| B10 | IV-9 Small Print | sign / refuse | Random +2 parts or −30 max BLOOD / nothing |
| B11 | V-8 Hastur | caught / outrun | The tune, forever, on every death screen |
| B12 | V-11 Nyarlathotep | let him in / refuse | MIMIC ability / `SELF +8` |
| B13 | VI-13 Morgoth | devour the heart | `HEART_IRON`; save bells toll forever |
| B14 | VII Prospero | iron door ×1..9 | At 9, `STAY` becomes available (ending D) |
| B15 | VII Prospero | spare him | `SELF +10`; unlocks a Circle IX line |
| B16 | VIII Frollo | devour the hand | Wall-writing begins; `SELF −5` |
| B17 | IX-3 face two | kneel / rebel | Ending gate |
| B18 | any | refuse 3 devours in one Circle | A hungry demon stalks you for the rest of that Circle |
| B19 | I-1 return visit | devour the Previous Nameless | +60 STARVE; its memories are yours |
| B20 | any save screen | delete save (name lost) | Ending F |

---

## 6. The Soul Scale — what the player actually sees

The player is never shown `SELF` or `DEBT`. They are shown **one** thing, in Circle IX
only: the ice.

In IX-2 (Lake Cocytus), every demon you refused to eat is embedded in the ice, and the
ice around them is clear. Every demon you ate is **absent** — because it is inside you.

**The player counts the bodies. That is the score screen.**

And then, in IX-3, when the black face asks *"which of these is you?"* — the answer is
the number of bodies on the lake.

---

## 7. Writer's Note

The endings are not ranked. `ASCENT` is not the "good" ending in any rewarding sense —
it is the ending where you gave everything up and kept nothing, not even the memory of
why it mattered. `DEVOUR` is not a "bad" ending — it is the ending where you became the
thing that the entire journey was about, which is, in a way, completing the work.

The game's position is narrow and intentional:

> There is no version of this story where you go down, win, and come back whole.
> The only variable is **what you were willing to pay**, and whether you were honest
> about the price.