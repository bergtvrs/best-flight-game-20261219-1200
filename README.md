# POS LANGIT: 12 islands, 36 delivery rings, 5 wind fronts, 18 refits, 24 feats

[![Make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261219-1200/bergtvrs/best-flight-game-20261219-1200/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![Reward](https://make.fun/badge/best-flight-game-20261219-1200/bergtvrs/best-flight-game-20261219-1200/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

Fly the last mail plane over a volcanic archipelago before the post office
closes for good. A pseudo-3D chase-view flight game in plain canvas —
fully offline, no libraries, no network calls, no external assets.

## The route

- **12 volcanic islands**, each named, each with a cone, beach, lighthouse,
  village and a white runway strip: KARANG POS → TELUK SURAT → GUNUNG AMPLOP
  → PULAU PRANGKO → KALDERA KIRI → MENARA SUAR → SUNGAI LAVA → TANJUNG KIRIM
  → BUKIT PAKET → LAGUNA KURIR → PUNCAK ABU → UJUNG LANGIT.
- **36 delivery rings** — three gold approach gates over every island.
  Thread a ring and the parcel is delivered; the next ring is labelled with
  its island, pointed at by the HUD arrow and marked on the compass strip.
- **5 wind fronts** — curtains of moving air between island groups that push
  the plane sideways and shake the airframe. The HUD wind chip shows the
  front's name, direction and strength.
- **18 refits** — every runway landing refuels the tank, patches the hull
  and fits the next refit free: long-range tanks, ring magnets, lean
  mixture, tailwind trim, the postmaster's seal and more. Each one changes
  a real number in the flight model.
- **24 feats** for the pilot logbook, from "First parcel away" to
  "Post office saved".

## How to fly

| Control | Action |
|---|---|
| ← → or A / D | steer (bank into the turn) |
| ↑ ↓ or W / S | climb / dive (S and ↓ also brake) |
| SHIFT (hold) | throttle boost — burns fuel faster |
| Mouse | steer like a stick; hold button to boost |
| SPACE / ENTER / click | start, take off, confirm |
| P or ESC | pause |
| R | restart the route |

The HUD keeps altitude, speed, heading on a compass strip, the fuel gauge,
parcels left in the hold, the closing timer and the target arrow with
distance on screen at all times, over a lit instrument panel.

**Landing:** come in low (under ~60 m) and slow (under ~165 kt) over any
island's white runway strip. You refuel, patch the hull and fit the next
refit; press SHIFT/SPACE to take off again.

**Win:** deliver all 36 parcels before the ten-minute closing timer runs
out. **Lose:** run the tank dry over open sea, clip a volcano cone, ditch
in the water, or let the office close with mail still in the hold.

## Run it

```sh
node serve.ts            # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library — deterministic, byte-identical across runs.

Extra modes for the curious: `?demo=1` lets the autopilot fly the route,
`?verify=1` fast-forwards the autopilot headlessly to prove the route is
winnable end to end, and `?shot=title|chase|ring|landing` freezes the
deterministic scenes used for the screenshots.

## Source layout

- `game/src/world-data.js` — the chart: 12 islands, 36 rings, 5 fronts,
  18 refits, 24 feats, all hand-placed data.
- `game/src/flight-model.js` — pure flight state and step: steering, fuel,
  wind, ring delivery, cone collision, landing, win/loss, autopilot.
- `game/src/sky-renderer.js` — pseudo-3D projection, archipelago, rings,
  wind curtains and the mail plane.
- `game/src/hud-renderer.js` — instrument dials, compass, fuel gauge,
  parcel counter, target arrow.
- `game/src/screens.js` — title, pause, landed card, win and loss screens.
- `game/src/input.js` — keyboard + mouse controls.
- `game/src/sound.js` — tiny WebAudio blips, no audio files.
- `game/src/main.js` — game loop, screenshot poses, verification mode.
