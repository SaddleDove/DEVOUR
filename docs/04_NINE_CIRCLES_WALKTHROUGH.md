# DEVOUR — Nine Circles Walkthrough & Level Script

**Version** 1.0 · Every Circle is specified to room level so a level designer or an AI
agent can build it without further questions.

---

## Conventions

```
ROOM       id · name · size in tiles · entry/exit directions
SENSE      what the player hears / smells / feels — implemented as audio + vignette
ENCOUNTER  demons present, and the Observation State they spawn in
DEVOUR     the deliberate devour opportunity in this room, and what it costs
TEXT       environment text, verbatim (English). Routes through the corruption filter.
GATE       what must be true to proceed
```

**Global rules restated for level designers:**

1. No Circle has a save shrine within 3 rooms of another.
2. Every Circle contains exactly **one** full-starve relief, and it is signposted.
3. Corpse persistence: any demon you refused to eat stays on its tile for the whole Circle.
4. Ambient music budget decreases per Circle. Circle I has none; Circle IX has none.
   The middle Circles carry the score — and it decays as assimilation rises.

---

## CIRCLE I — GRAY PLAIN
**Source** Dante, *Inferno* III–IX · **Size** 14 rooms · **Target time** 35–50 min
**Palette** ash, bone, charcoal · **Music** SILENT

### Design intent
Teach the verb. The player must learn, with no help from the game, that hunger is real
and devouring is the only answer — and that every answer costs something. The first
devour must feel like a mistake.

### Rooms

| # | Room | Size | Contents |
|---|---|---|---|
| I-1 | **THE DARK WOOD** | 40×40 | Spawn. No enemies. A path that is not visible until you walk toward it. |
| I-2 | **THE GATE** | 24×16 | The inscription. Unreadable at MAN, legible later — and worse when legible. |
| I-3 | **THE VESTIBULE** | 48×48 | The indifferent: a slow, endless crowd that never attacks. They cannot be devoured. They are the lesson. |
| I-4 | **ACHERON BANK** | 32×32 | Charon (Observation: predatory). First combat. First Devour Window. |
| I-5 | **LIMBO LAWN** | 64×64 | Seven noble souls, calm, conversing. They do not fight. They can be eaten. |
| I-6 | **MINOS' CHAIR** | 32×32 | Boss: Minos. He reassigns your movement each round. |
| I-7 | **THE WHIRLWIND** | 48×48 | The Lustful. Wind pushes you off ledges. |
| I-8 | **THE RAIN** | 40×40 | Cerberus. Acid rain. Optional: leave him alive and he follows. |
| I-9 | **PLUTUS' HOARD** | 32×32 | Coins float in black mud. Plutus. |
| I-10 | **THE STYX** | 96×24 | Phlegyas ferries you. Choice: pay him (a part) or fight him. |
| I-11 | **DIS, THE GATES** | 24×24 | The Furies. Medusa behind them. |
| I-12 | **THE WALL** | 32×32 | The Malebranche. Barbariccia's march. |
| I-13 | **THE DEEP PITCH** | 48×48 | Boiling tar. Geryon descends to collect you. |
| I-14 | **THE DESCENT** | 16×16 | One room. One exit. No return. |

### Key scripted beats

**I-2 — The Gate.** Text on the arch, in Latin, rendered as static until you have EYE:
> `PER ME SI VA NE LA CITTA DOLENTE`
> `PER ME SI VA NE L'ETTERNO DOLORE`
> `PER ME SI VA TRA LA PERDUTA GENTE`
>
> `LASCIATE OGNI SPERANZA, VOI CH'ENTRATE`

At EYE-assimilation the static clears and you can finally read the thing that has been
over your head since the first minute. It now says, in English, underneath:
> *Someone has scratched, under it, in a different hand:*
> **`I DID. IT DIDN'T HELP.`**

**I-3 — The Vestibule (the tutorial that isn't).** Thousands of souls mill about. They
are not hostile. They are not devourable — attempting to devour returns
`NOTHING WORTH TAKING.` The player will try, three times, and each time lose 2 STARVE.
This is how the game teaches that hunger has no easy answer.

At the far end of the Vestibule, one figure stands out of the crowd, watching the player.
Do not name her. If the player returns here later she is gone, and there is a bite mark
on the stone where she stood.

**I-5 — Limbo Lawn.** The seven — Homer, Horace, Ovid, Lucan, and the rest — sit in a
lit, quiet grove, "with eyes grave and slow". They will talk to you. They know things.
They will tell you, freely, that they have been here a very long time and that it is not
the fire that is hell, it is the waiting.

They can be devoured. Each gives 20 STARVE and one part. Each deletion removes a lore
branch from the rest of the run. **Nothing tells the player this.** They will find out in
Circle VII when an NPC has no dialogue and simply stares.

**I-8 — The Rain.** Cerberus. If you walk away, he follows you to I-9, then I-10. By
I-11 he is sitting in the corridor outside Dis, and the Furies will not come near you —
which is the only non-violent way past them. Mercy is a mechanic. It is just never
labelled as one.

**I-14 — The Descent.** Geryon's back. The camera tilts down for eleven seconds. No
input accepted. The player watches the grey plain become a dot.

### GATE
Devoured at least one demon, or have STARVE ≤ 20. Either way you go down.

---

## CIRCLE II — BURNING LADDER
**Source** Milton, *Paradise Lost* · **Size** 12 rooms + 1 vertical shaft · **Target**
40–55 min · **Music** pipe organ, present only while you are below 50 % pride

### Design intent
Introduce the **save/kneel** economy and the first temptation: power that costs you the
ability to be humble. This Circle is the first place a player can permanently damage their
own run.

### Rooms

| # | Room | Note |
|---|---|---|
| II-1 | **THE FALLEN SHORE** | "a beach of inflamed sea". Satan calling up his legions. |
| II-2 | **THE SHIELD AND SPEAR** | Satan's abandoned arms. Optional: a part, no fight. |
| II-3 | **THE FIRST GENUFLECTION** | Save shrine. Kneel to use it. **This is the last shrine you will see for 4 rooms.** |
| II-4 | **PANDÆMONIUM FLOOR** | The council. One thousand thrones. Beelzebub, Moloch, Belial, Mammon all present; only one will fight. |
| II-5 | **THE MINT** | Mammon. Gold veins in the walls. |
| II-6 | **THE ALTAR** | Moloch. The room is hot enough to take BLOOD per round. |
| II-7 | **THE VELVET ROOM** | Belial. No combat unless you refuse him three times. |
| II-8 | **THE SHAFT** | Vertical. Climb by devouring wings from the fallen stuck to the walls. |
| II-9 | **SIN AND DEATH AT THE GATES** | They do not attack together. One holds, one strikes. |
| II-10 | **THE NINE DAYS** | A corridor of falling bodies, still falling. |
| II-11 | **THE THRONE** | Satan enthroned. He offers you the council seat. |
| II-12 | **THE SECOND GENUFLECTION** | Save shrine. If you took pride, it is sealed. |

### Key scripted beats

**II-2 — The Shield and Spear.** Milton's Satan leans his "ponderous shield" and spear on
a rock and never picks them up again. They are here. Taking either is free and costs
nothing — the only free parts in the game. They are also weak. The game is telling you
something about what free power is worth.

**II-4 — The Council.** You may walk the floor of Pandæmonium untouched, because every
demon present assumes you belong. **This is the first time the world mistakes you for one
of them.** Assimilation 2+ makes this permanent; at stage 3 you cannot leave this room by
any human exit.

**II-11 — The Throne.** Satan does not fight you. He argues:

> "Better to reign in Hell than serve in Heaven."
>
> **`ACCEPT`** — you are enthroned. +30 % all stats for the rest of the run. You also
> receive `PRIDE`: every save shrine in the game seals. You will play the remaining seven
> Circles with whatever saves you already have.
>
> **`REFUSE`** — he rises. Boss fight, four phases, no music.

This is the first moral choice with a mechanical spine, and it is deliberately
irreversible.

### GATE
Defeat or accept Satan. Either way, descend the ladder — which, having climbed, you now
fall down.

---

## CIRCLE III — MIST-THROAT
**Source** Conrad, *Heart of Darkness* · **Size** 16 rooms, **non-Euclidean** ·
**Target** 45–60 min · **Music** a paddlesteamer whistle, heard once every four minutes

### Design intent
Break the player's trust in their own navigation. Then make them eat a man who was, by
every account, a great man once.

### The Circle rule — THE MAP LIES
The room graph is at most 60 % stable. On each Circle re-entry, 3–5 corridors reroute.
The minimap renders from memory, not from truth: it shows the route you *remember*, in
fading ink, and the route that actually exists is not drawn.

**Implementation:** two graphs. `graph_true` (authoritative) and `graph_remembered`
(player-facing). Divergence grows with time in Circle and with SAN loss. Rooms you have
devoured in are anchored — they never move. **The things you eat are the only fixed
points in this Circle.** That is the theme, made into a pathfinding rule.

### Key rooms

| # | Room | Note |
|---|---|---|
| III-1 | **THE OUTER STATION** | The Manager. Everything is paperwork. |
| III-2 | **THE CHAIN GANG** | Men with shackles, walking nowhere. Not hostile. Not devourable. |
| III-3 | **THE GROVE OF DEATH** | "Men who came there were lost." Optional: a cleared space where someone sat down and never got up. |
| III-9 | **THE RUSSIAN'S HUT** | He gives you a mapscrap that is deliberately wrong, to protect Kurtz. |
| III-12 | **THE IVORY ROOM** | The Ivory Queen. Every wall is a tusk. |
| III-14 | **THE HOUSE OF STICKS** | Heads on stakes, facing the house. −5 SAN each, and one dialogue option dies. |
| III-15 | **KURTZ'S ROOM** | Boss. He speaks in your voice. |
| III-16 | **THE BED** | "The horror! The horror!" |

### Key scripted beats — Kurtz

Kurtz does not fight first. He **talks**, and he uses your own speech patterns, because he
has been listening to you through the walls since III-3. He will say, in your voice:

> "You came a long way to eat a man. But you are not eating a man. You are eating an
> opinion. And I have eaten rather a lot of those."

**Mechanic:** for three rounds he corrupts a random learned part of yours and forces you
to use it on your own party. Then, and only then, he becomes hostile.

**After:** he is on the bed. Two options, and the game accepts both without comment:

- `DEVOUR` — VOICE part. You gain his whispers. The codex begins overwriting your
  memories with his.
- `_` (say nothing, walk out) — he dies unredevoured. His corpse stays in this room for
  the rest of the run. Every time you pass, the whisper event fires once. It will be the
  last thing you hear in Circle IX.

---

## CIRCLE IV — JUNIPER TREE
**Source** Goethe, *Faust* + Grimm · **Size** 10 rooms · **Target** 30–40 min ·
**Music** one violin, slowly detuning

### Design intent
The economic heart. Give the player the one thing they cannot get anywhere else — a full
belly — and make them pay for it in the only currency that matters.

### Rooms

| # | Room | Note |
|---|---|---|
| IV-1 | **THE WOODCUTTER'S PATH** | Blood on the berries. |
| IV-2 | **THE POODLE IN THE WHEAT** | He circles you. He will not let you leave. |
| IV-3 | **THE STUDY** | Faust's room. The Earth Spirit appears; you may devour it. |
| IV-4 | **THE PACT ROOM** | **Mephistopheles.** Three standing deals. |
| IV-5 | **THE GRETCHEN WING** | Her shade. She will heal you and dissipate. |
| IV-6 | **THE CHURCH** | Valentin's ghost. His dying curse can be taken. |
| IV-7 | **THE JUNIPER TREE** | The child's grave. The bird. |
| IV-8 | **THE LABORATORY** | Wagner's Homunculus. One free reroll. |
| IV-9 | **THE SMALL PRINT** | A room of unsigned contracts in Latin. Unreadable. Sign one anyway. |
| IV-10 | **THE DOOR OUT** | It opens only if you have spent something here. |

### Mephistopheles' three standing deals

| Deal | Price | Effect |
|---|---|---|
| **A FULL BELLY** | Any one equipped part, surrendered | STARVE → 100 |
| **A SECOND HEART** | Your name (the VOICE part, or your name if untouched) | HEART part; the pact system unlocks |
| **THE SMALL PRINT** | Signed blind — the terms are Latin and unreadable | Random: +2 parts, or −30 max BLOOD |

**The tree grows.** Each time you leave Circle IV and come back, the juniper is taller and
there are more berries. On the fourth visit it has roots in every room.

### The Faust parallel the player must not miss
Mephistopheles is **fond** of you. He will say so. He will help you, repeatedly, at a
price that is always technically fair. He is the most pleasant being in the game, and he
is the reason you lose yourself.

---

## CIRCLE V — R'LYEH
**Source** Lovecraft · **Size** 13 rooms · **Target** 40–50 min · **Music** a 19 Hz hum

### Design intent
Remove HP as the primary axis. From here on, the question is not "can you survive the
hit" but "can you survive having understood what you saw."

### The Circle rule — SAN
SAN 0–100. Sight of Cthulhu: −50. Reading a Mythos text: −20, and you gain a forbidden
ability. SAN 0: you become a Shoggoth. The run continues. The ending changes.

### Rooms

| # | Room | Note |
|---|---|---|
| V-1 | **THE SEA FLOOR** | Walking on the bottom, breathing water. −1 SAN/min. |
| V-2 | **THE FIRST SLOPE** | Cyclopean blocks at impossible angles. Geometry that will not resolve. |
| V-3 | **THE MI-GO CACHE** | Cut-and-carry. A brain cylinder, still warm. |
| V-4 | **THE LIBRARY** | Text. Reading costs SAN and buys power. |
| V-5 | **DAGON'S SHOAL** | The song. Armour is meaningless here. |
| V-6 | **THE HOUND'S GRAVE** | It is tracking you. It is always tracking you. |
| V-7 | **BROWN JENKIN'S HOLE** | Something small, in the wall, that knows your name. |
| V-8 | **THE PIPE MUSIC** | Hastur. Running only. If he catches you, you learn the tune. |
| V-9 | **THE GREAT SLUICE** | Shoggoth brood. Splits every round. |
| V-10 | **THE IDIOT'S COURT** | Azathoth. Presence damage. Do not stay. |
| V-11 | **THE BLACK PHARAOH** | Nyarlathotep. He looks like someone you trust. |
| V-12 | **THE CYCLONEAN DOOR** | Needs an eye and a belly to open. |
| V-13 | **THE GREEN LIGHT** | Cthulhu, dreaming. |

### Key scripted beat — the tune
If Hastur catches you (V-8), you do not die. You learn four bars. From then on, when the
player dies and revives, those four bars play under the death screen. The player begins to
recognise the approach of their own death by the music. By Circle IX they will be afraid
of a melody.

---

## CIRCLE VI — IRON CROWN
**Source** Tolkien, *The Silmarillion* · **Size** 15 rooms · **Target** 50–65 min ·
**Music** choir and hammered metal

### The Circle rule — DOMINION
From II-1 onward, lesser demons obey you. Their tribute is memory: each round a bound
demon acts, you lose one codex entry. The player will slowly forget their own playthrough
while reading their own journal.

### Rooms (key)

| # | Room | Note |
|---|---|---|
| VI-1 | **THE GATES OF ANGBAND** | The werewolves kneel. This is the first time anything kneels to you. |
| VI-2 | **THE IRON HELM** | Morgoth's dropped helmet, full of rainwater. |
| VI-6 | **THE WEB** | Ungoliant. All light is eaten. Play in the dark. |
| VI-9 | **THE PIT OF WORMS** | Glaurung. Eye contact is a mechanic. |
| VI-11 | **CARCARCHAROTH'S CHAIN** | The Red Maw; a Silmaril burns in his throat. |
| VI-13 | **THE THRONE ROOM** | Morgoth. Radiation arena: damage is a function of distance. |
| VI-14 | **THE LIDLESS EYE** | Sauron, watching from the tower. You cannot hurt him here. |
| VI-15 | **THE BROKEN CROWN** | He could never make the crown fit. He broke his own brow trying. |

### Key scripted beat — the crown
Morgoth's crown never fitted. Tolkien's detail, kept exactly. When you devour his heart
you receive the crown, and it **does** fit — because your head is no longer the head that
was born. The game states this in one line and moves on:

> `IT FITS.`

---

## CIRCLE VII — MASQUE
**Source** Poe · **Size** 7 rooms × 7 colours · **Target** 35–45 min ·
**Music** a waltz that never resolves

### The Circle rule — 10 SECONDS
You cannot remain motionless for more than 10 s. A DREAD meter fills; at full, the Red
Death arrives and the room resets. **Sitting still is how you die in this Circle.** Every
save shrine, every menu, every devour animation must be completed while moving or in
safe rooms (there are two).

### The seven rooms
Black → Purple → Red → Blue → Green → Orange → White. Each is a ballroom of its colour.
The Ebony Clock stands in the black room; each strike resets one room of your progress.

### Key scripted beat — the twist
The Red Death is not the boss. It never attacks. It walks. It is behind you, always half
a step behind, and it has never once had to hurry.

**Prince Prospero is the boss.** You find him in the black room, alone, armed with a
dagger, mad, still dancing to a waltz that ended an hour ago. He is not powerful. He is
terrifying. Because he is **you, if you keep running**.

> `PROSPERO: I built seven doors. Seven. And it came in through the last one, and do you
>  know what it did?`
> `PROSPERO: It walked.`
> `PROSPERO: It just walked.`

He offers you the iron door. Taking it is how you win the room. Taking it nine times is
how you end the run — ending MASQUE, `stay`.

---

## CIRCLE VIII — BELLTOWER
**Source** Hugo, *Notre-Dame de Paris* · **Size** 12 rooms, vertically stacked ·
**Target** 40–50 min · **Music** one bell, every eleven minutes

### The Circle rule — GEOMETRY OBEYS OBSESSION
Whatever the player fixates on (tracked: deaths, devours, repeated room visits, time
spent in menu) becomes the axis the cathedral rotates around. Rooms silently re-connect.
Corridors lengthen. The player will find themself back in a room they left forty minutes
ago, and the room will have changed one detail — a candle moved, a name scratched out.

### Rooms (key)

| # | Room | Note |
|---|---|---|
| VIII-1 | **THE PARVIS** | The crowd. The gargoyles overhead are watching. |
| VIII-3 | **THE DARK AISLE** | Frollo preaches to an empty nave about his desire for Esmeralda. |
| VIII-5 | **THE ORGAN LOFT** | Djali the goat, spelling names with wooden letters. |
| VIII-7 | **THE SOUTH TOWER** | The Gargoyle Choir. They land, and ledges seal. |
| VIII-9 | **THE NORTH TOWER** | The chimeras, and the *Stryge*, looking down on Paris. |
| VIII-11 | **THE BELL** | Quasimodo's shadow. The bell is the boss. |
| VIII-12 | **THE PLATFORM** | Frollo, holding her. Jehan's knife. The fall. |

### Key scripted beat — Frollo's handwriting
After devouring Frollo's hand, the player will periodically find Latin sentences scratched
on walls in rooms they have not yet visited. These are things Frollo wrote about the
player. Some of them are true.

---

## CIRCLE IX — ICE HELL
**Source** Dante XXXIV + Milton + *Revelation* · **Size** 3 rooms · **Target** 20–40 min
**Music** NONE. Only your heartbeat — and, if you refused to eat Kurtz, his whisper.

### Rooms

| # | Room | Note |
|---|---|---|
| IX-1 | **THE WELL** | A vertical shaft of ice. You descend it for six minutes with no input. |
| IX-2 | **COCYTUS** | The frozen lake. Bodies embedded in the ice in contorted positions. Some are people you refused to eat. |
| IX-3 | **THE THRONE** | Lucifer, half-buried, three faces, six wings, still moving. |

### IX-2 — who is in the ice
Every demon you walked away from is embedded here, and the ice around them is clear. Every
demon you ate is **not** here — because it is inside you.

Walk the lake. The player will count them. This is the game's score screen, and it is made
of absence.

### IX-3 — the three faces
See `01_COMBAT_SYSTEM.md` §8 and `05_QUESTS_AND_BRANCHES.md` for the full debate
script. Summary:

| Face | Colour | Eats | Phase |
|---|---|---|---|
| 1 | red | traitors to kin | **reasoning** — three questions about guilt; wrong answers hurt you in proportion to how many demons you have eaten |
| 2 | yellow | traitors to country | **allegiance** — kneel (power + permanent debuff) or rebel (full fight) |
| 3 | black | traitors to benefactors | **identity** — the mirror. Your soul scale resolves the ending. |

**At Assimilation 4 (ABYSS), none of this happens.** He looks at you, says *"brother"*, and moves
off the ice. See `09_QUESTS_NARRATIVE_NPC.md` §TRUE ENDING.