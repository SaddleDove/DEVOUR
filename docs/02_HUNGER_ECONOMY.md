# DEVOUR — Hunger Economy & Progression

**Version** 1.1 (values synced with `assets/data/balance.json` and the scenes after round 8)

---

## 1. Hunger Is the Antagonist

The game has no timer, no invasion counter, no "evil is rising" meter. It has **hunger**.

STARVE is the only resource that never refills from an item. It refills from devouring.
Therefore: **the game's real loop is "get hungry → find something to eat → become less
yourself → get hungry again."**

Everything below is tuning for that loop.

---

## 2. The Two Scales

### 2.1 Encounter scale — STARVE

| Event | Delta |
|---|---|
| Each combat round | −(1…3) by Circle: `starvePerRoundByCircle` = [1,1,2,2,2,2,3,3,3] |
| Exploration (per tile, outside combat) | −0.05 |
| Devouring | `max(20 + 5 × stomach slots, demon.starveReward)` (20–60 in the data) |
| Refusing a devour | −1 (`refuseStarveCost`) |
| Resting at a save shrine | +28 (`shrineStarveGain`), once per shrine, permanently consumed |
| Relief / fountain (Juniper Tree or a room `relief`) | STARVE → 100, once per room |
| Starving at 0 | −8 BLOOD per second while exploring, −8 BLOOD per battle round |
| Circle VII, idle 10 s outside a safe room | −8 BLOOD and reset to the room entrance |

### 2.2 Run scale — ASSIMILATION

Monotonic. 0 → 24 parts across a playthrough. Thresholds at 3 / 8 / 15 / 24.

| Stage | Parts | Consequence |
|---|---|---|
| MAN | 0–2 | Full human interaction set |
| EATER | 3–7 | Demons observe instead of attacking |
| BEAST | 8–14 | Demon speech, hiss dialogue branches |
| WRAITH | 15–23 | Exits seal, only demon passages |
| ABYSS | 24 | Lucifer calls you brother; true ending unlocks |

**Design note:** a player who eats everything reaches ABYSS around Circle VIII. A player
who eats selectively arrives at Circle IX as a WRAITH and must fight. Both are valid.
Neither is signposted. A run that never devours (assimilation 0) can still reach IX-3
and is eligible for ASCENT; the budget below is tuned so the road itself does not
starve them.

---

## 3. What "Food" Exists

| Kind | Source | STARVE | Cost |
|---|---|---|---|
| **Demons** | Combat | 20–60 (larger demons pay more) | A part, a memory, a piece of yourself |
| **Save shrines** | Fixed locations | +28 | One-time only |
| **Reliefs / The Juniper Tree** | Circle rooms / Circle IV | Full refill, once each | The Juniper Tree costs parts |
| **Fellow humans** | Optional, rare | +25 (NPC relief) | Assimilation +1 extra; NPC routes close permanently |
| **Yourself** | STARVE = 0 | — | −8 BLOOD/s exploring, −8/round in battle |
| **The previous Nameless** | Hidden, Circle I return visit | 60 (`starveReward`) | Its body is yours. Eating it is ambiguous. |

There is **no food item**. No bread, no potion, no ration. This is deliberate and must
not be patched in during balancing.

---

## 4. The Circle IV Pressure Valve

Circle IV (Juniper Tree / Faust) is the only place hunger can be fully relieved by a
trade. It is still the game's economic centre of gravity.

Mephistopheles offers three standing deals (as implemented in `src/scenes/explore.ts`):

| Deal | Price | Effect |
|---|---|---|
| **Full belly** | One debt; the first meal is taken without a refusal | STARVE → 100 |
| **A second heart** | −25 BLOOD | `part_heart_mephisto`; `name_taken` |
| **The small print** | Signed blindly — the terms are in Latin and unreadable | Random: STARVE +30, or −25 BLOOD |

The Juniper Tree beside him is a one-time full refill paid in parts. Players will
return to Circle IV repeatedly.

---

## 5. Failure States

| Condition | Result |
|---|---|
| STARVE 0 and BLOOD 0 | STARVED failure screen (not a silent reload); the body is recorded in `corpses`. |
| Devour refused 3 times in one Circle | A demon follows you for the rest of the Circle, hungry. |
| STOMACH overfull for 5 consecutive seconds | Forced vomit: the most recent part is lost (`overfullSecondsToVomit`). |
| SAN 0 in Circle V | TEKELI-LI: accept → SHAGGOTH ending; hold your shape → SAN 15, −20 BLOOD. |
| BLOOD 0 taken in battle | TAKEN failure screen. |

The two failure states each have their own written screen (`src/scenes/ending.ts`);
there is no generic game-over card.

---

## 6. Balancing Targets

| Metric | Target |
|---|---|
| Devours per playthrough | 22–26 |
| Circles completed at zero devours | Possible, brutal; ASCENT remains eligible (`assimilation ≤ 1`), DEVOUR locked |
| Circle V SAN cost of all marked rooms | 85 total (room costs 5/5/5/10/10/10/15/10/15) plus optional mythos signs (10 each); SHAGGOTH is a choice, not forced |
| Zero-devour starvation route | Lowest point ≈ 5.80 STARVE at VII-7 on the real battle grid (approach rounds included; 12 dmg/turn, every gated encounter, every refusal, all shrines/reliefs); covered by `tests/invariants.test.ts`. The old `ceil(blood/12)` estimate reported ≥ 33 at VI-14 and hid how close the route runs to zero. |
| Circle IX | 3 rooms, zero encounters: no forced devour; only walking drain (0.05/tile) |
| Parts surrendered or vomited (typical run) | 2–4 |

---

## 7. Implementation Notes

1. `STARVE` and `BLOOD` must be separate fields. Never alias them.
2. Shrine consumed-state persists in the save; do not reset on Circle revisit.
3. The corruption filter for unreadable text keys off the EYE part, not off
   assimilation — a player can have high assimilation and still read, if they never
   took an eye.
4. Starvation death records the tile/room in `run.corpses`; later visits draw the
   corpse marker (Circle IX-2 re-lays every corpse under the ice).
5. Balance changes live in `assets/data/balance.json` only; this document and
   `tests/invariants.test.ts` must be updated in the same change.
