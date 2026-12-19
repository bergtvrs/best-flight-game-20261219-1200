// POS LANGIT flight model: one mail plane, one closing timer, 36 parcels.
// Pure state + step function — the renderer only reads, input only writes
// the control fields, so the whole flight can be replayed headlessly.

import { ISLANDS, WIND_FRONTS, REFITS, FEATS, buildDeliveryRings, runwayPoint } from "./world-data.js";

export const POST_OFFICE_SECONDS = 600; // ten minutes before the office closes for good

export function createFlight() {
  return {
    phase: "title", // title | flying | landed | paused | won | lost
    loseReason: "",
    // Position on the chart (metres) and altitude above the sea.
    x: 0, z: -3400, alt: 380,
    heading: 0, // radians, 0 = north (+z), clockwise positive
    bank: 0, pitch: 0,
    speed: 128, // knots on the dial, metres/second on the chart
    throttle: 0.62,
    fuel: 100, fuelCap: 100, burnRate: 0.45,
    hull: 100, hullCap: 100,
    score: 0, scoreMul: 1,
    rings: buildDeliveryRings(),
    delivered: 0,
    landings: 0, refitsFitted: 0, refitLog: [],
    frontsCrossed: 0, frontsSeen: new Set(),
    featsEarned: new Set(), featLog: [],
    coneWarnings: 0, coneWarn: 420,
    topSpeed: 205, turnRate: 0.92, climbRate: 46,
    ringRadius: 150, windResist: 0, boostPower: 62,
    needleSteady: false, gyro: false,
    windX: 0, windZ: 0, windName: "", turbulence: 0,
    elapsed: 0, airborneTime: 0, timeLeft: POST_OFFICE_SECONDS,
    toast: "", toastTime: 0,
    splash: 0, shake: 0, propSpin: 0,
    landedAt: null, landedTime: 0,
    controls: { turn: 0, climb: 0, boost: false, brake: false },
    autoStage: "route", // autopilot landing stage: route | gate | final
  };
}

export function nextRing(state) {
  return state.rings.find((ring) => !ring.delivered) || null;
}

export function headingDegrees(state) {
  const deg = (state.heading * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

export function bearingTo(state, target) {
  const deg = (Math.atan2(target.x - state.x, target.z - state.z) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

export function distanceTo(state, target) {
  return Math.hypot(target.x - state.x, target.z - state.z);
}

function announce(state, text) {
  state.toast = text;
  state.toastTime = 3.4;
}

// Wind at the plane's position: sum of every front whose curtain covers it.
function sampleWind(state) {
  let windX = 0, windZ = 0, name = "";
  for (const front of WIND_FRONTS) {
    const d = Math.hypot(state.x - front.x, state.z - front.z);
    if (d < front.radius) {
      const falloff = 1 - d / front.radius;
      windX += front.pushX * falloff;
      windZ += front.pushZ * falloff;
      name = front.name;
      if (!state.frontsSeen.has(front.name)) {
        state.frontsSeen.add(front.name);
        state.frontsCrossed = state.frontsSeen.size;
        announce(state, `${front.name} — hold her steady, postman!`);
      }
    }
  }
  const resist = Math.max(0, 1 - state.windResist);
  state.windX = windX * resist;
  state.windZ = windZ * resist;
  state.windName = name;
  state.turbulence = Math.min(1, Math.hypot(windX, windZ) / 70);
}

function checkRingDelivery(state) {
  const ring = nextRing(state);
  if (!ring) return;
  const flat = distanceTo(state, ring);
  const vertical = Math.abs(state.alt - ring.alt);
  const reach = Math.max(ring.radius, state.ringRadius);
  if (flat < reach && vertical < reach * 0.92) {
    ring.delivered = true;
    state.delivered += 1;
    const centreBonus = Math.round(Math.max(0, 120 - flat) + Math.max(0, 90 - vertical));
    const gained = (300 + centreBonus) * state.scoreMul;
    state.score += gained;
    const left = 36 - state.delivered;
    if (state.delivered >= 36) {
      state.phase = "won";
      state.score += Math.round(state.timeLeft) * 5 + Math.round(state.fuel) * 10;
      announce(state, "ALL 36 PARCELS DELIVERED!");
    } else if (ring.gate === 3) {
      announce(state, `${ring.islandName} served! +${gained} · ${left} parcels left`);
    } else {
      announce(state, `Parcel through ring ${ring.id}/36! +${gained}`);
    }
    state.ringFlash = 1;
  }
}

function checkVolcanoCollision(state) {
  for (const island of ISLANDS) {
    const d = Math.hypot(state.x - island.x, state.z - island.z);
    if (d < island.radius) {
      // Cone surface height at this distance from the crater.
      const surface = island.peak * (1 - d / island.radius) + 12;
      if (state.alt < surface + state.coneWarn * 0.35 && state.alt >= surface) {
        if (!state.coneWarnedFor || state.coneWarnedFor !== island.name) {
          state.coneWarnedFor = island.name;
          state.coneWarnings += 1;
          announce(state, `⚠ ${island.name} cone below — climb!`);
        }
      }
      if (state.alt < surface) {
        state.phase = "lost";
        state.loseReason = `You clipped the cone of ${island.name}. The mail went down with the plane.`;
        state.shake = 1.4;
        return;
      }
    }
  }
}

function checkLanding(state) {
  if (state.alt > 62 || state.speed > 165) return false;
  for (const island of ISLANDS) {
    const strip = runwayPoint(island);
    if (Math.hypot(state.x - strip.x, state.z - strip.z) < 330) {
      state.phase = "landed";
      state.landedAt = island;
      state.landedTime = 0;
      state.landings += 1;
      state.alt = strip.alt;
      state.fuel = state.fuelCap;
      state.hull = Math.min(state.hullCap, state.hull + 30);
      const refit = REFITS[state.refitsFitted];
      if (refit) {
        refit.apply(state);
        state.fuel = state.fuelCap;
        state.refitsFitted += 1;
        state.refitLog.push(refit.name);
        announce(state, `Landed ${island.name} · refuelled · refit ${state.refitsFitted}/18: ${refit.name}`);
      } else {
        announce(state, `Landed ${island.name} · refuelled · all 18 refits fitted`);
      }
      state.score += 150 * state.scoreMul;
      return true;
    }
  }
  return false;
}

function checkFeats(state) {
  FEATS.forEach((feat, index) => {
    if (!state.featsEarned.has(index) && feat.test(state)) {
      state.featsEarned.add(index);
      state.featLog.push(feat.name);
      state.score += 200 * state.scoreMul;
      if (state.phase === "flying") announce(state, `★ Feat ${state.featsEarned.size}/24: ${feat.name} +200`);
    }
  });
}

// One simulation step. dt is clamped by the caller; controls come from
// keyboard/mouse (or the autopilot used to verify the route headlessly).
export function stepFlight(state, dt) {
  if (state.toastTime > 0) state.toastTime -= dt;
  if (state.ringFlash > 0) state.ringFlash -= dt * 1.6;
  state.propSpin += dt * (6 + state.speed * 0.09);

  if (state.phase === "landed") {
    state.landedTime += dt;
    state.speed = Math.max(0, state.speed - dt * 55);
    state.bank *= 1 - dt * 3;
    if (state.controls.boost || state.landedTime > 6) takeOff(state);
    checkFeats(state);
    return;
  }
  if (state.phase !== "flying") return;

  state.elapsed += dt;
  state.airborneTime += dt;
  state.timeLeft = Math.max(0, POST_OFFICE_SECONDS - state.elapsed);
  if (state.timeLeft <= 0) {
    state.phase = "lost";
    state.loseReason = "The post office closed for good with parcels still in the hold.";
    return;
  }

  sampleWind(state);

  // Steering: bank rolls into the turn, pitch trades speed for altitude.
  const targetBank = state.controls.turn * 0.95;
  state.bank += (targetBank - state.bank) * Math.min(1, dt * 4.2);
  state.heading += state.bank * state.turnRate * dt * (118 / Math.max(70, state.speed));
  state.pitch += (state.controls.climb - state.pitch) * Math.min(1, dt * 3.4);

  // Throttle: Shift boosts, S/Down brakes toward landing speed.
  const cruise = 118 + state.throttle * 62;
  let targetSpeed = cruise - state.pitch * 34;
  if (state.controls.boost && state.fuel > 0) targetSpeed = state.topSpeed + state.boostPower * 0.35;
  if (state.controls.brake) targetSpeed = 74;
  if (state.fuel <= 0) targetSpeed = 62; // dead-stick glide
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.85);
  state.speed = Math.max(52, Math.min(state.topSpeed + 40, state.speed));

  // Fuel: cruise burn, boost burn, nothing left to burn on empty.
  if (state.fuel > 0) {
    const burn = state.burnRate * (state.controls.boost ? 2.3 : 1) * (0.7 + state.speed / 220);
    state.fuel = Math.max(0, state.fuel - burn * dt);
    if (state.fuel === 0) announce(state, "TANK DRY — glide for a runway strip!");
  }

  // Move across the chart, pushed by whatever front we are inside.
  const vx = Math.sin(state.heading) * state.speed + state.windX;
  const vz = Math.cos(state.heading) * state.speed + state.windZ;
  state.x += vx * dt;
  state.z += vz * dt;
  state.alt += state.pitch * state.climbRate * dt * (state.speed / 120) * (state.fuel > 0 ? 1 : 0.35);
  if (state.fuel <= 0) state.alt -= dt * 19; // dead-stick glide always sinks
  state.alt = Math.min(920, state.alt);
  state.shake = state.turbulence * 0.55;

  checkRingDelivery(state);
  if (state.phase !== "flying") { checkFeats(state); return; }

  if (state.alt <= 62) {
    if (checkLanding(state)) { checkFeats(state); return; }
    if (state.alt <= 4) {
      state.phase = "lost";
      state.splash = 1;
      state.loseReason = state.fuel <= 0
        ? "Out of fuel over open sea. The last mail plane ditched short of the beach."
        : "You put her in the sea. Parcels do not float, postman.";
      return;
    }
  }

  checkVolcanoCollision(state);
  checkFeats(state);
}

export function takeOff(state) {
  if (state.phase !== "landed") return;
  state.phase = "flying";
  state.alt = 90;
  state.speed = 118;
  state.pitch = 0.35;
  announce(state, `Airborne from ${state.landedAt ? state.landedAt.name : "the strip"} — next parcel!`);
}

export function startFlight(state) {
  const fresh = createFlight();
  Object.assign(state, fresh);
  state.phase = "flying";
  announce(state, "36 parcels, 12 islands — the office closes in 10:00!");
  return state;
}

// Autopilot used only to verify the route is flyable end to end (and by the
// ?demo=1 attract mode): steer at the next ring, climb over cones, land
// when the tank runs low.
export function autopilotControls(state) {
  const ring = nextRing(state);
  const controls = { turn: 0, climb: 0, boost: false, brake: false };
  if (!ring) return controls;
  let target = ring;
  let targetAlt = ring.alt;
  let landingStrip = null;
  if (state.fuel < 34) {
    let best = null, bestD = Infinity;
    for (const island of ISLANDS) {
      const strip = runwayPoint(island);
      const d = distanceTo(state, strip);
      if (d < bestD) { bestD = d; best = strip; }
    }
    if (best && bestD < 7200) {
      landingStrip = best;
      // Approach gate south of the strip first, so the final descent never
      // crosses the cone: fly to the gate, then turn in and sink.
      const gate = { x: best.x, z: best.z - 1450 };
      const gateD = distanceTo(state, gate);
      if (state.autoStage === "route") state.autoStage = "gate";
      if (state.autoStage === "gate" && gateD <= 550) state.autoStage = "final";
      if (state.autoStage === "final" && bestD > 2800) state.autoStage = "gate"; // go around
      if (state.autoStage === "gate") {
        target = gate;
        targetAlt = 330;
        controls.brake = gateD < 1100;
      } else {
        target = best;
        targetAlt = bestD < 1600 ? Math.max(16, bestD * 0.12) : 300;
        controls.brake = bestD < 1600;
      }
    } else {
      state.autoStage = "route";
    }
  } else {
    state.autoStage = "route";
  }
  // Cone avoidance: between rings, never let the straight line to the next
  // gate drag the plane through a volcano. Near the ring itself the gate
  // altitude already clears the slope, so avoidance stands down there.
  if (!landingStrip && distanceTo(state, ring) > 1000) {
    for (const island of ISLANDS) {
      const d = Math.hypot(state.x - island.x, state.z - island.z);
      if (d < island.radius + 500) {
        const surface = d < island.radius ? island.peak * (1 - d / island.radius) + 12 : island.peak * 0.4;
        targetAlt = Math.max(targetAlt, surface + 190);
      }
    }
  }
  const want = Math.atan2(target.x - state.x, target.z - state.z);
  let diff = want - state.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  controls.turn = Math.max(-1, Math.min(1, diff * 1.7));
  controls.climb = Math.max(-1, Math.min(1, (targetAlt - state.alt) / 130));
  controls.boost = Math.abs(diff) < 0.25 && distanceTo(state, target) > 1500 && state.fuel > 40;
  return controls;
}
