# DEVOUR — Design Constitution & Core Systems

**Version** 1.0 · **Language** English (all in-game text is English) · **Art** 16-bit pixel art
**Audience** engineers, designers, and AI agents implementing the game

---

## 0. The One Rule

Everything in this game obeys a single law. If a feature violates it, the feature is
wrong, no matter how fun it tests.

> **The stronger the player becomes, the less they remain themselves.**

There is no "power-up" in DEVOUR. There is only **replacement** — you swap a piece of
yourself for a piece of a demon. At the end of the game you may still be standing, but
what stands there is not who set out.

Every system in this document is an instrument of that sentence.

---

## 1. Elevator Pitch

| Field | Value |
|---|---|
| **Title** | DEVOUR |
| **Genre** | Narrative-driven dungeon crawler · creature collection · turn-based tactical combat · moral choice |
| **Verb** | *to devour* — the subject is deliberately ambiguous. You devour demons; the abyss devours you. |
| **Central question** | *Must you become a monster in order to kill monsters?* |
| **Target feeling** | Not fear. **Unease.** The player should sit still for a moment after the credits. |
| **Reference points** | SCORN (body horror, ambient dread) × *Divine Comedy* (moral architecture) × *Dark Souls* (withheld lore) |
| **Platform** | PC / Console, single-player |
| **Camera** | Top-down 3/4 view for exploration; tactical overhead for combat |
| **Session length** | 20–40 min per Circle; 25–35 h full playthrough |

### Title Treatment

```
D E V O U R
```

All caps, wide tracking. The **O** and the **U** are drawn as the two ends of a single
stroke — simultaneously a mouth and a closing wound. Title animation: the letters are
eaten inward from both edges until only the middles remain, then they re-form.

---

## 2. The Player Character: THE NAMELESS

No name, no class, no backstory. The player is given exactly three facts:

1. You are **hungry**.
2. You remember things that are not yours.
3. You carry **seven wounds** shaped like bite marks.

**Hunger is the primary resource.** Not HP. Not mana. Hunger.

The character portrait in the UI is a silhouette. As assimilation rises, the silhouette
acquires the features of the things you have eaten.

---

## 3. The DEVOUR System (core engine)

Every other system in the game attaches to this one.

### 3.1 The Loop

```
encounter demon → weaken it → DEVOUR (hold input) → gain a PART
                                     ↓
                     ability  +  cost  +  one of its memories
```

**Devouring is never a reward. It is a transaction.** The price is always shown before
you agree — but part of the price is always revealed afterwards.

### 3.2 Parts, not Skills

You do not "unlock an ability". You **grow an organ**. Each demon is disassembled into
devourable parts.

| Part | Example source | Granted | Body change | Cost |
|---|---|---|---|---|
| **EYE** | Sauron | See through fog; telegraph enemy intents | Left eye becomes a vertical slit; UI tints red | Permanently unable to read **text** — books and inscriptions render as static |
| **THROAT** | Cerberus | Corrosive breath | Gills split open at the neck | Cannot speak; all speech-based pacts are locked; NPCs react with fear |
| **HAND** | Phlegyas | Grab and drag enemies | Right fingers lengthen and curve backward | Cannot pick up **fragile** items — flowers, letters, a child's hand |
| **WING** | Beelzebub | Short glide | Shoulder blades pierce the cloak | Constant blood loss, HP cap −15 % |
| **HEART** | Mephistopheles | Sign pacts with demons | A second, wrong-coloured heart visible in the chest | Each pact overlays the music with a heartbeat; SAN pressure |
| **BELLY** | Shoggoth | Devour speed ×2; store two devour slots | Abdomen swells and churns | Hunger drains twice as fast |
| **VOICE** | Lilith | Whispers of night; sleep / charm | Speech returns as a doubled echo | Your name is erased from the world — save slots display "——" |

**Key rule:** a devoured part **cannot be removed**. It can be *overwritten* by devouring
the same part from another demon, never emptied.

### 3.3 Assimilation

Total devour count accumulates into a five-stage meter.

| Stage | Name | Appearance | Rule change |
|---|---|---|---|
| 0 | **MAN** | Human | Hunger decays slowly |
| 1 | **EATER** | 1–2 mutations | Demons stop attacking on sight; they *watch* you |
| 2 | **BEAST** | Gait changes, hunched | Low demons become intelligible; new "hiss" dialogue branches |
| 3 | **WRAITH** | Humans flee or kneel | Normal exits seal; only demon passages remain open |
| 4 | **ABYSS** | Player model barely readable | Hidden path: you may choose not to fight the final boss — and simply eat it |

**Stage 4 secret:** if you reach the throne room at full assimilation, Lucifer speaks to
you and calls you *brother*. The entire three-phase debate boss fight is skipped and the
true ending becomes available.

---

## 4. The Nine Circles (rebuilt around devouring)

The original nine-circle map was a tour of different hells. Now every Circle answers the
same question: **what is this place forcing you to swallow?**

| # | Circle | Literary source | Sense theme | What it makes you devour | Circle rule |
|---|---|---|---|---|---|
| I | **GRAY PLAIN** | Dante, *Inferno* (Limbo, the vestibule) | Silence | **Indifference** — eat the indifferent, gain *Unseen* | No music at all. Only footsteps. |
| II | **BURNING LADDER** | Milton, *Paradise Lost* | Heat | **Pride** — eat fallen angels, gain power but lose the ability to kneel; kneeling is how you save, so pride costs you save points | Save shrines are *genuflections*; the prouder you are, the fewer exist |
| III | **MIST-THROAT** | Conrad, *Heart of Darkness* | Damp, rot-sweet | **Atrocity** — Kurtz's whispers rewrite your memories | The map rearranges itself; the road you remember is a lie |
| IV | **JUNIPER TREE** | Goethe, *Faust* / Grimm | Bloody sweetness | **Contracts** — Mephistopheles appears only at minimum hunger | Every deal in the game happens here, paid in parts |
| V | **R'LYEH** | Lovecraft, *Cthulhu Mythos* | Abyssal pressure, low-frequency hum | **Forbidden knowledge** — read, break SAN, gain a god's organ | SAN is a second health bar; at zero you become a Shoggoth (hidden character) |
| VI | **IRON CROWN** | Tolkien, *The Silmarillion* | Metal and magma | **Hatred** — eat Morgoth's works, gain dominion | Lesser demons obey you, but their tribute is memory |
| VII | **MASQUE** | Poe, *The Masque of the Red Death* | Blood-red, dance music | **Flight** — the Red Death outspeeds the still, not the running | You cannot remain motionless for more than 10 seconds |
| VIII | **BELLTOWER** | Hugo, *Notre-Dame de Paris* | Bell metal, stone dust | **Obsession** — Frollo's forbidden scholarship | Room geometry warps around whatever you fixate on |
| IX | **ICE HELL** | Dante + Milton + *Revelation* | Absolute silence, cold | **Betrayal** — Lucifer | No combat music. Only your heartbeat. |

**Audio architecture:** the deeper you go, the less music you hear and the more you hear
*your own body*. By Circle IX every sound in the mix is a sound made by something you
swallowed.

---

## 5. Implementation Notes for Engineers

These are the load-bearing invariants. Breaking any of them breaks the game's thesis.

1. **Parts are permanent.** There is no "un-equip". Do not implement a remove function.
2. **Every part grants an ability AND removes an interaction.** Store both halves in the
   same data record so they can never be desynced:
   ```json
   {
     "id": "part_eye_sauron",
     "source": "sauron",
     "slot": "eye",
     "grants": ["see_intents", "fog_vision"],
     "revokes": ["read_text"],
     "ui_tint": "red",
     "memory_fragment": "mem_sauron_03"
   }
   ```
3. **Assimilation is monotonic.** It can only go up. Do not allow resets, including on
   New Game+ within a save lineage.
4. **The hunger bar is not a health bar.** It never refills to full from an item. It is
   refilled only by devouring. Starving is a valid death.
5. **Text rendering must support a `CORRUPTED` state.** At Eye-assimilation, every string
   in the game can be routed through a corruption filter. Build the hook early.
6. **Save data must survive name erasure.** The save-slot display name is a derived
   field, not a primary key.
7. **Audio cues are diegetic.** Every UI sound must be re-routable to the "body" bus
   at high assimilation.

---

## 6. Assets — One Warning

The reference renders in `images/` are **not game assets**. They are 2K anti-aliased
study images for the pixel artist. Everything that ships must be redrawn from scratch in
pixels: ≤32 colours per sprite, no anti-aliasing, locked resolutions, verified by a CI
gate. **Read `07_ART_ASSET_RULES.md` before importing a single image.** This is not
style preference — a downscaled render in a pixel-art game breaks the entire art
direction and cannot be fixed later.

---

## 7. Tone Reference

> DEVOUR is not a game about fighting demons.
> It is a game about how every victory costs you a piece of yourself.
> At the end you sit on the throne of Hell, and the last thing the game asks is:
> **does the thing sitting there still deserve your name?**
