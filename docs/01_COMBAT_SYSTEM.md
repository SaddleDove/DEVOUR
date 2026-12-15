# DEVOUR — Combat System Specification

**Version** 1.0 · **Engine-agnostic** · Written for implementation

---

## 1. Combat at a Glance

| Property | Value |
|---|---|
| Type | Turn-based tactical, on a hex/grid arena (8×8 to 12×12) |
| Party size | 1 protagonist + up to 2 bound demons ("Gut-residents") |
| Turn order | Initiative ladder, recomputed every round, visible to the player at Stage ≥2 Eye |
| Win condition | Enemy will broken **or** enemy devoured |
| Loss condition | Protagonist STARVE reaches 0 **or** all party members downed |
| Average encounter | 3–6 rounds |
| Boss encounter | 8–20 rounds, multi-phase |

**Design intent:** combat is not the main content, it is the *door* to the main content.
Every fight exists so the player can decide whether to eat what they just beat. Combat
therefore always ends with a **Devour Window** (§7) — the real decision point.

---

## 2. The Three Resources

Combat runs on three parallel meters. None of them is HP-in-disguise.

### 2.1 BLOOD — the conventional one

- 0–100, shown as a thin red arc around the portrait.
- Reaches 0 → the unit is **downed**, not dead. Downed units can be eaten.
- Regenerates slowly (+2/round). Never instantly.

### 2.2 STARVE — the clock

- 0–100, shown as the screen vignette (see `06_ART_AUDIO_BIBLE.md`).
- **Decreases every round** by a Circle-specific rate (Circle I: −1, Circle IX: −4).
- Devouring refills it. Nothing else does, except the Juniper Tree (Circle IV).
- At 0: the protagonist begins **eating themselves** — −8 BLOOD per round, and the
  camera pushes into a macro shot of the protagonist's own hands.
- This is the pressure that makes the player devour. **Hunger is the antagonist.**

### 2.3 STOMACH — the economy

- 0–3 slots. Each devoured part occupies slots (EYE=1, HEART=2, WING=1, BELLY=0 but
  expands capacity, etc.).
- A part you cannot fit must be **vomited** (lost forever) or **fed to a bound demon**
  (strengthens it, and it remembers — this matters in Circle VI).
- Overfull STOMACH → −1 BLOOD per round and the portrait bulges.

---

## 3. Action Economy

Each turn a unit has:

| Budget | Amount | Notes |
|---|---|---|
| **MOVE** | 3 tiles (4 with WING, 2 at Assimilation 3) | Diagonal costs 2 |
| **ACTION** | 1 main action | Attack, Devour, Item, Pact, Interact |
| **REACTION** | 1 per round | Counter, Dodge, Interpose |

**Devouring costs the whole turn.** This is deliberate: eating mid-fight is a gamble.
You stand still, you are vulnerable, and the animation is long (1.2 s, unskippable the
first three times).

---

## 4. Parts in Combat

Every devoured part is both an active ability and a passive rewrite of the rules.

### 4.1 Part ability template

```json
{
  "id": "part_throat_cerberus",
  "slot": "throat",
  "display_name": "ACID BREATH",
  "type": "active",
  "cost": { "stomach": 0, "blood": 12, "cooldown": 3 },
  "targeting": "cone_3_tiles",
  "effect": {
    "damage": { "type": "corrosive", "base": 18, "scale": "assimilation" },
    "status": { "id": "MELT", "armour_shred": 4, "duration": 2 }
  },
  "revokes": ["speak", "pact", "persuade"],
  "anim": "sprites/parts/throat_cerberus.png"
}
```

### 4.2 Slot list

| Slot | Combat role | Narrative cost (always paired) |
|---|---|---|
| EYE | Intel: see intents, hidden units, true HP | Lose all text |
| THROAT | Offensive: breath, roar, scream | Lose speech |
| HAND | Control: grab, drag, disarm | Lose gentle interaction |
| WING | Mobility: glide, reposition, escape | Permanent bleed |
| HEART | Support: pacts, buffs, second wind | Heartbeat overwrites audio |
| BELLY | Economy: extra stomach, faster devour | Hunger drains 2× |
| VOICE | Manipulation: charm, sleep, confuse | Name erased |

**Implementation rule:** the `revokes` array is enforced by the interaction system, not by
UI greying. A revoked interaction must *not appear at all* in the radial menu. The player
should have to notice it is gone.

---

## 5. Status Effects

Keep the list short. Every status must be readable in pixel art at 32×32.

| Status | Source | Effect | Pixel tell |
|---|---|---|---|
| **MELT** | Cerberus, acid | −4 armour, 2 rounds | Unit sprite drips green |
| **STONE** | Medusa | Skip next turn, −50 % damage taken | Sprite freezes to a grey stone palette |
| **RUIN** | Morgoth | −2 BLOOD/round, stacks | Black cracks crawl up the sprite |
| **BLIND** | Ungoliant, Beelzebub | Attack range = 1, 50 % miss | Vision cone disappears |
| **HUNGER** | passive | −STARVE each round | Screen vignette closes in |
| **CHARM** | Belial, Lilith | Unit may act for the caster | Unit sprite tints to caster's palette |
| **DREAD** | Red Death | Cannot use REACTION | Sprite desaturates |
| **FIXATE** | Frollo | Unit must attack the marked target | A Latin word floats above the unit |
| **GNAW** | Devour interrupt | Devour cancelled, 50 % progress lost | Bite-mark flash |

---

## 6. Enemy AI

### 6.1 The Observation State

Because of Assimilation, enemy AI has **three modes**, selected per encounter:

| Assimilation | Enemy behaviour |
|---|---|
| 0–1 | **Predatory** — attack on sight, target the weakest |
| 2–3 | **Wary** — hold position, test with AoE, attempt to flank, may parley |
| 4 | **Reverent** — kneel, refuse to fight, offer tribute (memory). Some will beg to be eaten. |

This is the single most important AI feature in the game. It makes the power curve
*legible as horror*: the world does not get harder, it gets **more afraid of you**.

### 6.2 Decision weights (Wary mode)

```
score(action) =
    damage_estimate * 1.0
  + status_value    * 0.8
  + distance_penalty * 0.3
  + self_preservation * 1.2      // rises sharply below 40 % BLOOD
  - player_intent_bonus * 0.6    // only if player has EYE and we allow reads
```

Demons in Circle VI (Iron Crown) use `self_preservation * 0.2` — Morgoth's creatures do
not care if they live. This is telegraphed in their bestiary entry.

---

## 7. The Devour Window

The heart of the game. Opens for every downed demon.

### 7.1 Flow

```
1. Enemy downed → 1.5 s slow-motion, music drops to a single note
2. Prompt: HOLD [INPUT] TO DEVOUR   (hold = 1.2 s, hold-to-complete not tap)
3. Camera cuts to a macro shot: teeth, the demon's face, its eye
4. On completion:
   ├─ SLOT SELECT — choose which part to take (usually 1 of 2)
   ├─ COST REVEAL — the revoke is displayed, in red, AFTER you chose
   ├─ MEMORY FLASH — 2–4 s of the demon's memory, unskippable
   └─ BODY UPDATE — the player sprite mutates immediately, on screen
5. STARVE refills. BLOOD refills partially. Assimilation may tick up.
```

### 7.2 The QTE — "Resist"

Some demons **fight back from the inside**. A short QTE appears: a shrinking ring, one
press. Fail and you take **GNAW**: −10 BLOOD, devour aborts, demon dies uneaten (its
memory lost forever).

Bosses always resist. Circle V and Circle IX demons resist harder.

### 7.3 Refusing to devour

Walking away is always allowed. It costs you STARVE. The demon's corpse stays on the
tile for the rest of the Circle and becomes a **landmark** — NPCs comment on it, other
demons avoid the area, and you will walk past it again later.

This is how the game remembers your mercy. Not with a counter. With a corpse.

---

## 8. Boss Framework

Bosses are not HP sponges. Each is a **rules argument**.

| Circle | Boss | Gimmick |
|---|---|---|
| I | **Minos** | Judge. Every round he reassigns your movement dice. You cannot choose your own path. |
| II | **Satan, enthroned** | Council. He debates; choosing "obey" grants power and a permanent DEBUFF. |
| III | **Kurtz** | Memory. He speaks in your voice and rewrites your last three learned parts for one round. |
| IV | **Mephistopheles** | Commerce. Not a fight — an auction. He bids for your parts. |
| V | **Cthulhu** | SAN. No meaningful HP damage available. You survive or you break. |
| VI | **Morgoth** | Radiation. Damage by proximity. The arena is a gradient of pain. |
| VII | **Prince Prospero** | The true boss. Not the Red Death. A man who built seven iron doors. |
| VIII | **Frollo** | Geometry. The arena rotates; your own ability list is rewritten by his handwriting. |
| IX | **Lucifer** | Debate. Three faces, three arguments. See `04_ENDINGS_AND_BRANCHES.md`. |

---

## 9. Tuning Table (starting values)

| Variable | Value | Rationale |
|---|---|---|
| Protagonist base BLOOD | 100 | — |
| Base MOVE | 3 tiles | Tight enough that WING matters |
| Devour hold time | 1.2 s | Long enough to feel like a decision |
| Starve per round, Circle I→IX | 1,1,2,2,3,3,4,4,4 | Forces escalation |
| Devour STARVE refill | 20 + 5 × part slots | Eating a big thing feeds you more |
| Assimilation thresholds | 3, 8, 15, 24 parts | ~25 devours in a 30 h run |
| GNAW damage | 10 BLOOD | Punishing but not run-ending |
| Overfull penalty | −2 BLOOD/round | Makes STOMACH management real |

All values are data-driven. Ship them in `balance.json`, never hardcoded.

---

## 10. What "Feels Good" Means Here

Combat must feel **slow, heavy, and slightly wrong**. Not power-fantasy.

- Hit stops: 90 ms on player hits, 140 ms on hits taken.
- Every part activation costs a breath: a 0.4 s inhale sample before the effect.
- The player sprite never returns to idle instantly after devouring. It settles,
  unevenly, over ~2 s — because its body changed shape and it is still learning
  how to stand.
