// POS LANGIT — fly the last mail plane over a volcanic archipelago.
// 12 islands, 36 delivery rings, 5 wind fronts, 18 refits, 24 feats.
// Entry point: wires the flight model, sky/HUD/screen renderers, input
// and sound into one offline canvas game. ?shot=<name> freezes a
// deterministic scene for screenshots; ?demo=1 flies the autopilot;
// ?verify=1 fast-forwards the autopilot to prove the route is winnable.

import { createFlight, stepFlight, startFlight, takeOff, autopilotControls, nextRing } from "./flight-model.js";
import { ISLANDS, runwayPoint } from "./world-data.js";
import { drawScene } from "./sky-renderer.js";
import { drawHud } from "./hud-renderer.js";
import { drawTitleScreen, drawPauseScreen, drawLandedCard, drawWinScreen, drawLossScreen } from "./screens.js";
import { createInput } from "./input.js";
import { unlockSound, playRingChime, playLandingThump, playWarningBuzz, playWinFanfare, playLossTone } from "./sound.js";

const canvas = document.getElementById("game");
const statusLine = document.getElementById("status");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");
const demoMode = params.has("demo");

const state = createFlight();
let pausedFrom = null;
let lastDelivered = 0;
let lastPhase = state.phase;
let lastToast = "";

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function confirmAction() {
  unlockSound();
  if (state.phase === "title" || state.phase === "won" || state.phase === "lost") {
    startFlight(state);
  } else if (state.phase === "landed") {
    takeOff(state);
  } else if (state.phase === "paused") {
    state.phase = pausedFrom || "flying";
  }
}

const input = createInput(canvas, {
  confirm: confirmAction,
  pause: () => {
    if (state.phase === "flying" || state.phase === "landed") {
      pausedFrom = state.phase;
      state.phase = "paused";
    } else if (state.phase === "paused") {
      state.phase = pausedFrom || "flying";
    }
  },
  restart: () => { unlockSound(); startFlight(state); },
});

// Place the plane on a scenic, deterministic mark for each screenshot:
// title hero, mid-route chase with the ring dead ahead, threading a ring
// inside a wind front, and parked on a runway strip after a refit.
function poseForScreenshot(name) {
  startFlight(state);
  const aimAt = (target, back, alt) => {
    const heading = Math.atan2(target.x - state.x, target.z - state.z);
    state.x = target.x - Math.sin(heading) * back;
    state.z = target.z - Math.cos(heading) * back;
    state.heading = Math.atan2(target.x - state.x, target.z - state.z);
    state.alt = alt;
  };
  if (name === "title") {
    state.phase = "title";
    state.x = -420; state.z = -3100; state.alt = 430;
    state.heading = Math.atan2(300 - state.x, 900 - state.z);
    state.bank = 0.18;
    state.toast = ""; state.toastTime = 0;
  } else if (name === "chase") {
    for (let i = 0; i < 6; i++) state.rings[i].delivered = true;
    state.delivered = 6;
    state.score = 2480; state.fuel = 71; state.elapsed = 138; state.timeLeft = 462;
    state.featsEarned = new Set([0, 1, 6, 14]);
    state.refitsFitted = 1; state.landings = 1;
    const ring = nextRing(state);
    state.x = ring.x - 400; state.z = ring.z - 2400;
    aimAt(ring, 1080, ring.alt + 26);
    state.speed = 168; state.bank = -0.22;
    state.toast = "Parcel through ring 6/36! +410"; state.toastTime = 3;
  } else if (name === "ring") {
    for (let i = 0; i < 8; i++) state.rings[i].delivered = true;
    state.delivered = 8;
    state.score = 3650; state.fuel = 54; state.elapsed = 205; state.timeLeft = 395;
    state.featsEarned = new Set([0, 1, 6, 12, 14, 16]);
    state.refitsFitted = 2; state.landings = 2; state.frontsCrossed = 1;
    const ring = nextRing(state);
    state.x = ring.x + 260; state.z = ring.z - 2600;
    aimAt(ring, 1060, ring.alt + 8);
    state.speed = 196; state.bank = 0.3;
    state.windName = "FRONT SELATAN"; state.windX = 38; state.windZ = 4;
    state.turbulence = 0.55; state.shake = 0.18; state.ringFlash = 0.55;
    state.toast = ""; state.toastTime = 0;
  } else if (name === "landing") {
    for (let i = 0; i < 9; i++) state.rings[i].delivered = true;
    state.delivered = 9;
    state.score = 4310; state.elapsed = 248; state.timeLeft = 352;
    state.featsEarned = new Set([0, 1, 2, 6, 9, 12]);
    state.refitsFitted = 3; state.landings = 3;
    state.refitLog = ["Long-range tank", "Polished prop", "Radio needle"];
    const island = ISLANDS[2];
    const strip = runwayPoint(island);
    state.phase = "landed";
    state.landedAt = island;
    state.x = strip.x - 300; state.z = strip.z - 620;
    state.heading = Math.atan2(island.x - state.x, island.z - state.z);
    state.alt = 86; state.speed = 0; state.bank = 0.06;
    state.fuel = state.fuelCap;
    state.toast = ""; state.toastTime = 0;
  } else if (name === "win") {
    for (const ring of state.rings) ring.delivered = true;
    state.delivered = 36;
    state.phase = "won";
    state.score = 18940; state.elapsed = 412; state.timeLeft = 188;
    state.featsEarned = new Set([0, 1, 2, 3, 4, 5, 6, 7, 9, 11, 12, 14, 16, 21, 23]);
    state.refitsFitted = 7; state.landings = 7; state.frontsCrossed = 5;
    state.featLog = ["All five fronts", "Every ring threaded", "Post office saved"];
    state.x = 200; state.z = 27200; state.alt = 460;
    state.heading = 0.12; state.bank = 0.2;
    state.toast = ""; state.toastTime = 0;
  }
  lastDelivered = state.delivered;
  lastPhase = state.phase;
}

function watchForSoundCues() {
  if (state.delivered > lastDelivered && state.phase === "flying") playRingChime();
  if (state.phase === "landed" && lastPhase !== "landed") playLandingThump();
  if (state.phase === "won" && lastPhase !== "won") playWinFanfare();
  if (state.phase === "lost" && lastPhase !== "lost") playLossTone();
  if (state.toast !== lastToast && state.toast.startsWith("⚠")) playWarningBuzz();
  lastDelivered = state.delivered;
  lastPhase = state.phase;
  lastToast = state.toast;
}

function render(t) {
  const width = canvas.width;
  const height = canvas.height;
  if (state.phase === "title") {
    drawScene(ctx, width, height, state, t, { hidePlane: true, hideRings: true });
    drawTitleScreen(ctx, width, height, state, t);
  } else if (state.phase === "won" || state.phase === "lost") {
    drawScene(ctx, width, height, state, t, { hidePlane: state.phase === "won", hideRings: true });
    if (state.phase === "won") drawWinScreen(ctx, width, height, state, t);
    else drawLossScreen(ctx, width, height, state);
  } else {
    drawScene(ctx, width, height, state, t);
    drawHud(ctx, width, height, state, t);
    if (state.phase === "paused") drawPauseScreen(ctx, width, height);
    if (state.phase === "landed") drawLandedCard(ctx, width, height, state);
  }
  const ring = nextRing(state);
  statusLine.textContent = state.phase === "title"
    ? "POS LANGIT title screen. Press space to fly."
    : `${state.phase}. ${state.delivered} of 36 parcels delivered.${ring ? ` Next ring over ${ring.islandName}.` : ""} Fuel ${Math.round(state.fuel)}.`;
}

// Headless route proof: fast-forward the autopilot through the whole
// archipelago and report the outcome in the title + status line.
if (params.has("verify")) {
  startFlight(state);
  let steps = 0;
  while (state.phase === "flying" || state.phase === "landed") {
    state.controls = autopilotControls(state);
    if (state.phase === "landed" && state.landedTime > 0.5) state.controls.boost = true;
    stepFlight(state, 1 / 30);
    steps += 1;
    if (steps > 30 * 700) break;
  }
  const report = `VERIFY phase=${state.phase} delivered=${state.delivered}/36 landings=${state.landings} refits=${state.refitsFitted}/18 feats=${state.featsEarned.size}/24 fronts=${state.frontsCrossed}/5 score=${state.score} elapsed=${Math.round(state.elapsed)}s reason=${state.loseReason || "-"}`;
  document.title = report;
  statusLine.textContent = report;
  console.log(report);
}

if (shotMode) {
  poseForScreenshot(shotMode);
  render(2.35);
  // Keep redrawing the identical frozen frame so headless capture is stable.
  setInterval(() => render(2.35), 250);
} else if (!params.has("verify")) {
  if (demoMode) startFlight(state);
  let previous = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    const t = now / 1000;
    if (state.phase === "title") {
      // Gentle attract drift behind the title card.
      state.propSpin += dt * 14;
      state.heading += dt * 0.016;
    } else if (state.phase !== "paused") {
      state.controls = demoMode ? autopilotControls(state) : input.readControls();
      if (demoMode && state.phase === "landed" && state.landedTime > 1.2) state.controls.boost = true;
      stepFlight(state, dt);
      watchForSoundCues();
    }
    render(t);
    requestAnimationFrame(frame);
  };
  // Scenic opening mark behind the title, same as the title screenshot.
  poseForScreenshot("title");
  if (demoMode) startFlight(state);
  requestAnimationFrame(frame);
}

// Exposed for local verification tooling only; the game needs no console.
window.__posLangit = { state, startFlight, stepFlight, autopilotControls };
