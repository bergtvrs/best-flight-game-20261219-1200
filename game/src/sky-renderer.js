// POS LANGIT sky renderer: pseudo-3D chase view over a volcanic
// archipelago. The camera rides behind and above the mail plane; every
// island cone, delivery ring, wind curtain and cloud is projected from
// chart coordinates relative to the plane's heading.

import { ISLANDS, WIND_FRONTS, runwayPoint, seededScatter } from "./world-data.js";
import { nextRing } from "./flight-model.js";

const CLOUDS = seededScatter(90, 20261219, 16000, 34000);
const SPARKLES = seededScatter(240, 77031, 15000, 34000);

export function makeProjector(state, width, height) {
  const focal = height * 0.92;
  const horizon = height * 0.4 - state.pitch * height * 0.1;
  const sinH = Math.sin(state.heading);
  const cosH = Math.cos(state.heading);
  return {
    horizon,
    focal,
    project(x, z, alt) {
      const dx = x - state.x;
      const dz = z - state.z;
      const forward = dx * sinH + dz * cosH;
      const right = dx * cosH - dz * sinH;
      if (forward < 30) return null;
      const scale = focal / forward;
      return {
        x: width / 2 + right * scale,
        y: horizon + (state.alt - alt) * scale,
        scale,
        forward,
        right,
      };
    },
  };
}

function drawSkyAndSea(ctx, width, height, state, t, horizon) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 60);
  sky.addColorStop(0, "#2c4a8a");
  sky.addColorStop(0.45, "#5d8fc4");
  sky.addColorStop(0.78, "#f2b879");
  sky.addColorStop(1, "#ffd9a0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon + 2);

  // Low sun ahead-left, with a warm halo the whole scene is lit by.
  const sunX = width * 0.72 - Math.sin(state.heading) * width * 0.18;
  const sunY = horizon - height * 0.17;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, height * 0.42);
  halo.addColorStop(0, "rgba(255,236,180,0.95)");
  halo.addColorStop(0.18, "rgba(255,205,130,0.55)");
  halo.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, horizon + 2);
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.arc(sunX, sunY, height * 0.045, 0, Math.PI * 2); ctx.fill();

  const sea = ctx.createLinearGradient(0, horizon, 0, height);
  sea.addColorStop(0, "#7fb2c9");
  sea.addColorStop(0.25, "#3e7fa8");
  sea.addColorStop(0.65, "#25608c");
  sea.addColorStop(1, "#17456e");
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, width, height - horizon);

  // Sun glitter column on the water.
  const glitter = ctx.createLinearGradient(sunX - 90, horizon, sunX + 90, horizon);
  glitter.addColorStop(0, "rgba(255,220,150,0)");
  glitter.addColorStop(0.5, "rgba(255,220,150,0.35)");
  glitter.addColorStop(1, "rgba(255,220,150,0)");
  ctx.fillStyle = glitter;
  ctx.beginPath();
  ctx.moveTo(sunX - 26, horizon); ctx.lineTo(sunX + 26, horizon);
  ctx.lineTo(sunX + 170, height); ctx.lineTo(sunX - 170, height);
  ctx.closePath(); ctx.fill();
}

function drawSeaSparkle(ctx, state, proj, t) {
  ctx.strokeStyle = "rgba(220,245,255,0.5)";
  ctx.lineWidth = 2;
  for (const point of SPARKLES) {
    const p = proj.project(point.x, point.z, 0);
    if (!p || p.forward > 9000) continue;
    const w = 26 * p.scale * point.s;
    if (w < 2) continue;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + point.r * 20));
    ctx.globalAlpha = twinkle * Math.max(0, 1 - p.forward / 9000);
    ctx.beginPath();
    ctx.moveTo(p.x - w, p.y);
    ctx.lineTo(p.x + w, p.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawClouds(ctx, state, proj, t) {
  for (const cloud of CLOUDS) {
    const drift = (t * 14 * cloud.s) % 4000;
    const p = proj.project(cloud.x + drift - 2000, cloud.z, 560 + cloud.r * 260);
    if (!p || p.forward > 15000) continue;
    const w = 340 * p.scale * cloud.s;
    if (w < 14) continue;
    ctx.fillStyle = "rgba(255,248,238,0.88)";
    for (const [ox, oy, r] of [[-0.42, 0.08, 0.34], [0, -0.1, 0.46], [0.44, 0.06, 0.36], [0.1, 0.14, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * w, p.y + oy * w * 0.4, r * w, r * w * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(244,190,150,0.35)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + w * 0.13, w * 0.52, w * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIsland(ctx, island, state, proj, t) {
  const base = proj.project(island.x, island.z, 0);
  if (!base || base.forward > 17000) return;
  const rx = island.radius * base.scale;
  if (rx < 4) return;
  const ry = rx * 0.17;
  const peak = proj.project(island.x, island.z, island.peak);
  const peakY = peak ? peak.y : base.y - island.peak * base.scale;
  const hue = island.hue;

  // Reef shadow and white surf ring, then the sand beach.
  ctx.fillStyle = "rgba(20,70,90,0.35)";
  ctx.beginPath(); ctx.ellipse(base.x, base.y + ry * 0.4, rx * 1.16, ry * 1.25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(240,252,255,0.75)";
  ctx.beginPath(); ctx.ellipse(base.x, base.y, rx * 1.05, ry * 1.08, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ecd9a3";
  ctx.beginPath(); ctx.ellipse(base.x, base.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();

  // Volcano cone: sunlit east slope, shaded west slope, curved profile.
  const craterW = rx * 0.16;
  ctx.fillStyle = `hsl(${hue} 42% 30%)`;
  ctx.beginPath();
  ctx.moveTo(base.x - rx * 0.92, base.y);
  ctx.quadraticCurveTo(base.x - rx * 0.42, (base.y + peakY) / 2, base.x - craterW, peakY);
  ctx.lineTo(base.x, peakY + ry * 0.12);
  ctx.lineTo(base.x, base.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = `hsl(${hue} 52% 40%)`;
  ctx.beginPath();
  ctx.moveTo(base.x + rx * 0.92, base.y);
  ctx.quadraticCurveTo(base.x + rx * 0.42, (base.y + peakY) / 2, base.x + craterW, peakY);
  ctx.lineTo(base.x, peakY + ry * 0.12);
  ctx.lineTo(base.x, base.y);
  ctx.closePath(); ctx.fill();
  // Bare rock near the summit and the glowing crater mouth.
  ctx.fillStyle = "rgba(74,58,52,0.85)";
  ctx.beginPath();
  ctx.moveTo(base.x - rx * 0.34, peakY + (base.y - peakY) * 0.34);
  ctx.quadraticCurveTo(base.x, peakY + (base.y - peakY) * 0.2, base.x + rx * 0.34, peakY + (base.y - peakY) * 0.34);
  ctx.lineTo(base.x + craterW, peakY);
  ctx.lineTo(base.x - craterW, peakY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff7a2e";
  ctx.beginPath(); ctx.ellipse(base.x, peakY, craterW, Math.max(2, craterW * 0.3), 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath(); ctx.ellipse(base.x, peakY, craterW * 0.55, Math.max(1.2, craterW * 0.17), 0, 0, Math.PI * 2); ctx.fill();
  // Lava tongue down the shaded slope.
  ctx.strokeStyle = "rgba(255,110,40,0.8)";
  ctx.lineWidth = Math.max(1.5, rx * 0.02);
  ctx.beginPath();
  ctx.moveTo(base.x - craterW * 0.4, peakY + 2);
  ctx.quadraticCurveTo(base.x - rx * 0.2, (base.y + peakY) / 2, base.x - rx * 0.3, base.y - ry * 0.3);
  ctx.stroke();
  // Smoke puffs drifting off the crater.
  if (rx > 26) {
    for (let i = 0; i < 4; i++) {
      const rise = ((t * 0.14 + i * 0.25 + island.x * 0.0001) % 1);
      ctx.fillStyle = `rgba(245,240,235,${0.5 * (1 - rise)})`;
      ctx.beginPath();
      ctx.ellipse(base.x + rise * rx * 0.5, peakY - rise * rx * 0.55, craterW * (0.7 + rise * 1.5), craterW * (0.4 + rise * 0.8), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Palm clumps and village roofs on the beach when close enough to read.
  if (rx > 60) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + island.z * 0.001;
      const px = base.x + Math.cos(a) * rx * 0.8;
      const py = base.y + Math.sin(a) * ry * 0.8;
      ctx.strokeStyle = "#2e6b34"; ctx.lineWidth = Math.max(1.4, rx * 0.012);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + rx * 0.02, py - rx * 0.07); ctx.stroke();
      ctx.fillStyle = "#3f9142";
      ctx.beginPath(); ctx.ellipse(px + rx * 0.02, py - rx * 0.085, rx * 0.05, rx * 0.022, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const hx = base.x - rx * 0.5 + i * rx * 0.16;
      const hy = base.y + ry * 0.42 + (i % 2) * ry * 0.2;
      const s = rx * 0.055;
      ctx.fillStyle = "#fff4e0"; ctx.fillRect(hx - s / 2, hy - s * 0.6, s, s * 0.6);
      ctx.fillStyle = "#c2452d";
      ctx.beginPath(); ctx.moveTo(hx - s * 0.62, hy - s * 0.6); ctx.lineTo(hx, hy - s * 1.05); ctx.lineTo(hx + s * 0.62, hy - s * 0.6); ctx.closePath(); ctx.fill();
    }
  }

  // Lighthouse on the west point, beam sweeping the water.
  const light = proj.project(island.x - island.radius * 0.86, island.z - island.radius * 0.3, 0);
  if (light && rx > 34) {
    const lh = rx * 0.34;
    const lw = Math.max(3, rx * 0.045);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#d93b2b" : "#fff7ea";
      ctx.fillRect(light.x - lw / 2, light.y - lh + (lh / 4) * i, lw, lh / 4);
    }
    ctx.fillStyle = "#26324a";
    ctx.fillRect(light.x - lw * 0.7, light.y - lh - lw * 0.7, lw * 1.4, lw * 0.7);
    const beamA = Math.sin(t * 0.9 + island.x) * 0.7;
    ctx.fillStyle = "rgba(255,240,170,0.28)";
    ctx.beginPath();
    ctx.moveTo(light.x, light.y - lh);
    ctx.lineTo(light.x + Math.cos(beamA) * rx * 1.5, light.y - lh + Math.sin(beamA) * rx * 0.4 - rx * 0.12);
    ctx.lineTo(light.x + Math.cos(beamA) * rx * 1.5, light.y - lh + Math.sin(beamA) * rx * 0.4 + rx * 0.12);
    ctx.closePath(); ctx.fill();
  }

  // White runway strip on the south beach: threshold bars and centreline.
  const strip = runwayPoint(island);
  const stripEnd = { x: strip.x + island.radius * 0.62, z: strip.z + island.radius * 0.34 };
  const a = proj.project(strip.x - island.radius * 0.31, strip.z - island.radius * 0.17, 6);
  const b = proj.project(stripEnd.x, stripEnd.z, 6);
  if (a && b && rx > 30) {
    ctx.strokeStyle = "#f4f6f8";
    ctx.lineWidth = Math.max(3, rx * 0.075);
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = "#d93b2b";
    ctx.lineWidth = Math.max(1.4, rx * 0.02);
    ctx.setLineDash([rx * 0.07, rx * 0.055]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Name plate so every island is identifiable from the cockpit.
  if (base.forward < 6200 && rx > 40) {
    const label = island.name;
    ctx.font = `800 ${Math.max(13, Math.min(30, rx * 0.11))}px system-ui, sans-serif`;
    const w = ctx.measureText(label).width + 22;
    const ly = Math.min(base.y + ry + 26, peakY - 18);
    ctx.fillStyle = "rgba(16,30,52,0.78)";
    ctx.beginPath(); ctx.roundRect(base.x - w / 2, ly - 17, w, 32, 8); ctx.fill();
    ctx.fillStyle = "#ffe9b8";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, base.x, ly);
  }
}

function drawWindFront(ctx, front, state, proj, t) {
  const centre = proj.project(front.x, front.z, 330);
  if (!centre || centre.forward > 12000) return;
  const w = front.radius * centre.scale;
  const h = 620 * centre.scale;
  if (w < 30) return;
  const grad = ctx.createLinearGradient(centre.x - w, 0, centre.x + w, 0);
  grad.addColorStop(0, "rgba(190,230,255,0)");
  grad.addColorStop(0.5, "rgba(190,230,255,0.20)");
  grad.addColorStop(1, "rgba(190,230,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(centre.x - w, centre.y - h / 2, w * 2, h);
  // Streaks racing sideways through the curtain.
  ctx.strokeStyle = "rgba(235,250,255,0.75)";
  ctx.lineWidth = Math.max(1.5, centre.scale * 3);
  const dir = Math.sign(front.pushX) || 1;
  for (let i = 0; i < 14; i++) {
    const lane = ((i * 137) % 100) / 100;
    const speed = ((t * 0.55 + i * 0.173) % 1);
    const sx = centre.x - w + (dir > 0 ? speed : 1 - speed) * w * 2;
    const sy = centre.y - h / 2 + lane * h;
    const len = w * 0.16;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + dir * len * 0.5, sy - h * 0.03, sx + dir * len, sy);
    ctx.stroke();
  }
  if (centre.forward > 1300 && centre.forward < 4300 && Math.abs(centre.right) < front.radius) {
    ctx.font = `800 ${Math.max(14, Math.min(26, w * 0.07))}px system-ui, sans-serif`;
    const label = `${front.name} ${dir > 0 ? "→→→" : "←←←"}`;
    const tw = ctx.measureText(label).width + 24;
    ctx.fillStyle = "rgba(16,44,74,0.8)";
    ctx.beginPath(); ctx.roundRect(centre.x - tw / 2, centre.y - h / 2 - 20, tw, 34, 9); ctx.fill();
    ctx.fillStyle = "#cfeeff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, centre.x, centre.y - h / 2 - 2);
  }
}

function drawRing(ctx, ring, state, proj, t, isNext) {
  const p = proj.project(ring.x, ring.z, ring.alt);
  if (!p || p.forward > 14000) return;
  const r = ring.radius * p.scale;
  if (r < 5) return;
  const pulse = isNext ? 1 + Math.sin(t * 4) * 0.035 : 1;
  const rr = r * pulse;

  if (ring.delivered) {
    ctx.strokeStyle = "rgba(110,230,160,0.4)";
    ctx.lineWidth = Math.max(2, rr * 0.07);
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(110,230,160,0.65)";
    ctx.font = `900 ${Math.max(12, rr * 0.5)}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("✓", p.x, p.y);
    return;
  }

  // Halo, translucent centre, double gold torus with red-white segments.
  if (isNext) {
    const halo = ctx.createRadialGradient(p.x, p.y, rr * 0.4, p.x, p.y, rr * 1.7);
    halo.addColorStop(0, "rgba(255,210,80,0.30)");
    halo.addColorStop(1, "rgba(255,210,80,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(p.x, p.y, rr * 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = isNext ? "rgba(120,240,230,0.16)" : "rgba(160,220,255,0.08)";
  ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.fill();
  const segments = 16;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2 + t * (isNext ? 0.5 : 0.12);
    const a1 = ((i + 0.82) / segments) * Math.PI * 2 + t * (isNext ? 0.5 : 0.12);
    ctx.strokeStyle = i % 2 ? (isNext ? "#ffd23e" : "rgba(255,210,62,0.55)") : (isNext ? "#e23b2e" : "rgba(226,59,46,0.5)");
    ctx.lineWidth = Math.max(3, rr * (isNext ? 0.14 : 0.1));
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, a0, a1); ctx.stroke();
  }
  ctx.strokeStyle = isNext ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)";
  ctx.lineWidth = Math.max(1.5, rr * 0.035);
  ctx.beginPath(); ctx.arc(p.x, p.y, rr * 0.86, 0, Math.PI * 2); ctx.stroke();

  // Parcel icon in the middle of the target ring.
  if (isNext && rr > 34) {
    const s = rr * 0.34;
    ctx.fillStyle = "#c98d4e";
    ctx.fillRect(p.x - s / 2, p.y - s * 0.38, s, s * 0.76);
    ctx.strokeStyle = "#8a5a28"; ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.strokeRect(p.x - s / 2, p.y - s * 0.38, s, s * 0.76);
    ctx.beginPath();
    ctx.moveTo(p.x - s / 2, p.y - s * 0.38); ctx.lineTo(p.x, p.y + s * 0.05); ctx.lineTo(p.x + s / 2, p.y - s * 0.38);
    ctx.stroke();
    ctx.fillStyle = "#fff7ea";
    ctx.fillRect(p.x + s * 0.12, p.y - s * 0.3, s * 0.3, s * 0.22);
    ctx.fillStyle = "#d93b2b";
    ctx.font = `900 ${s * 0.2}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("POS", p.x + s * 0.27, p.y - s * 0.18);
  }

  // Label plate: which island, which ring of the 36.
  if ((isNext || p.forward < 3400) && rr > 16) {
    const label = isNext
      ? `▼ ${ring.islandName} · RING ${ring.id}/36`
      : `${ring.islandName} ${ring.gate}/3`;
    ctx.font = `900 ${isNext ? Math.max(17, Math.min(30, rr * 0.24)) : 14}px system-ui, sans-serif`;
    const w = ctx.measureText(label).width + 26;
    const ly = p.y - rr - 30;
    ctx.fillStyle = isNext ? "rgba(146,32,22,0.92)" : "rgba(16,30,52,0.72)";
    ctx.beginPath(); ctx.roundRect(p.x - w / 2, ly - 18, w, 36, 10); ctx.fill();
    ctx.strokeStyle = isNext ? "#ffd23e" : "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff7ea"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, p.x, ly + 1);
  }
}

// The mail plane from behind-above: cream fuselage, red wing tips, envelope
// roundel, mail sacks under the wings, POS-12 on the tail.
export function drawMailPlane(ctx, cx, cy, size, bank, t, propSpin) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank * 0.55);
  const u = size / 100;

  // Propeller blur at the nose (top of frame).
  ctx.fillStyle = "rgba(40,44,56,0.28)";
  ctx.beginPath(); ctx.ellipse(0, -46 * u, 30 * u, 6.5 * u, Math.sin(propSpin) * 0.12, 0, Math.PI * 2); ctx.fill();

  // Main wing, swept slightly back, red tips and cream centre section.
  const wing = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 6 * u, -22 * u);
    ctx.lineTo(side * 88 * u, -6 * u);
    ctx.quadraticCurveTo(side * 96 * u, -2 * u, side * 92 * u, 6 * u);
    ctx.lineTo(side * 10 * u, 8 * u);
    ctx.closePath();
  };
  ctx.fillStyle = "#f3e3c2"; wing(-1); ctx.fill(); wing(1); ctx.fill();
  ctx.fillStyle = "#d93b2b";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 66 * u, -11.5 * u);
    ctx.lineTo(side * 88 * u, -6 * u);
    ctx.quadraticCurveTo(side * 96 * u, -2 * u, side * 92 * u, 6 * u);
    ctx.lineTo(side * 68 * u, 3.4 * u);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "rgba(120,84,40,0.55)"; ctx.lineWidth = 1.6 * u;
  wing(-1); ctx.stroke(); wing(1); ctx.stroke();
  // Envelope roundels on both wings.
  for (const side of [-1, 1]) {
    const ex = side * 42 * u, ey = -6 * u;
    ctx.fillStyle = "#fff7ea";
    ctx.fillRect(ex - 11 * u, ey - 7 * u, 22 * u, 14 * u);
    ctx.strokeStyle = "#b03a2a"; ctx.lineWidth = 1.8 * u;
    ctx.strokeRect(ex - 11 * u, ey - 7 * u, 22 * u, 14 * u);
    ctx.beginPath();
    ctx.moveTo(ex - 11 * u, ey - 7 * u); ctx.lineTo(ex, ey + 2 * u); ctx.lineTo(ex + 11 * u, ey - 7 * u);
    ctx.stroke();
  }
  // Mail sacks slung under each wing.
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#b98a52";
    ctx.beginPath(); ctx.ellipse(side * 26 * u, 13 * u, 10 * u, 7 * u, side * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8a5a28";
    ctx.font = `900 ${7 * u}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("POS", side * 26 * u, 13 * u);
  }

  // Fuselage tapering to the nose, red cheatline, glass canopy.
  const body = ctx.createLinearGradient(-14 * u, 0, 14 * u, 0);
  body.addColorStop(0, "#d9c49c"); body.addColorStop(0.5, "#fff3da"); body.addColorStop(1, "#cbb287");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -52 * u);
  ctx.quadraticCurveTo(13 * u, -34 * u, 12 * u, -4 * u);
  ctx.quadraticCurveTo(11 * u, 26 * u, 6 * u, 44 * u);
  ctx.lineTo(-6 * u, 44 * u);
  ctx.quadraticCurveTo(-11 * u, 26 * u, -12 * u, -4 * u);
  ctx.quadraticCurveTo(-13 * u, -34 * u, 0, -52 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d93b2b";
  ctx.fillRect(-12.4 * u, -2 * u, 24.8 * u, 5 * u);
  ctx.fillStyle = "#bfe6f2";
  ctx.beginPath(); ctx.ellipse(0, -26 * u, 7.5 * u, 13 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath(); ctx.ellipse(-2.5 * u, -31 * u, 2.6 * u, 6 * u, -0.3, 0, Math.PI * 2); ctx.fill();
  // Pilot's scarf fluttering behind the canopy.
  ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 3.4 * u; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(3 * u, -14 * u);
  ctx.quadraticCurveTo(12 * u, -6 * u + Math.sin(t * 9) * 2.4 * u, 19 * u, 1 * u + Math.sin(t * 9 + 1) * 3 * u);
  ctx.stroke();

  // Tailplane and fin with registration.
  ctx.fillStyle = "#f3e3c2";
  ctx.beginPath();
  ctx.moveTo(-34 * u, 40 * u); ctx.lineTo(34 * u, 40 * u);
  ctx.lineTo(28 * u, 50 * u); ctx.lineTo(-28 * u, 50 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d93b2b";
  ctx.beginPath();
  ctx.moveTo(0, 22 * u); ctx.lineTo(5 * u, 46 * u); ctx.lineTo(-5 * u, 46 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff7ea";
  ctx.font = `900 ${8.5 * u}px system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("POS-12", 0, 55 * u);
  ctx.restore();
}

export function drawScene(ctx, width, height, state, t, options = {}) {
  const proj = makeProjector(state, width, height);
  const shakeX = state.shake ? Math.sin(t * 47) * state.shake * 7 : 0;
  const shakeY = state.shake ? Math.cos(t * 39) * state.shake * 5 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  drawSkyAndSea(ctx, width, height, state, t, proj.horizon);
  drawClouds(ctx, state, proj, t);
  drawSeaSparkle(ctx, state, proj, t);

  // Far-to-near: wind curtains, islands, then rings above everything.
  const layers = [];
  for (const front of WIND_FRONTS) {
    const p = proj.project(front.x, front.z, 330);
    if (p) layers.push({ forward: p.forward, draw: () => drawWindFront(ctx, front, state, proj, t) });
  }
  for (const island of ISLANDS) {
    const p = proj.project(island.x, island.z, 0);
    if (p) layers.push({ forward: p.forward, draw: () => drawIsland(ctx, island, state, proj, t) });
  }
  layers.sort((a, b) => b.forward - a.forward);
  for (const layer of layers) layer.draw();

  if (!options.hideRings) {
    const target = nextRing(state);
    const ringsFarFirst = [...state.rings].sort((a, b) => {
      const da = Math.hypot(a.x - state.x, a.z - state.z);
      const db = Math.hypot(b.x - state.x, b.z - state.z);
      return db - da;
    });
    for (const ring of ringsFarFirst) drawRing(ctx, ring, state, proj, t, ring === target);
  }

  // Plane shadow racing over the sea below.
  const shadowScale = Math.max(0.25, 1 - state.alt / 1100);
  ctx.fillStyle = "rgba(10,40,60,0.30)";
  ctx.beginPath();
  ctx.ellipse(width / 2 + state.bank * 60, height * 0.86, 150 * shadowScale, 20 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // The hero: mail plane low-centre, banking with the turn.
  const planeY = height * 0.71 + Math.sin(t * 2.1) * 4 - state.pitch * height * 0.035;
  if (!options.hidePlane) {
    drawMailPlane(ctx, width / 2 + state.bank * 46, planeY, Math.min(width, height * 1.6) * 0.245, state.bank, t, state.propSpin);
  }

  // Ring-delivery flash ring around the plane.
  if (state.ringFlash > 0) {
    ctx.strokeStyle = `rgba(255,210,62,${state.ringFlash})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(width / 2, planeY, (1 - state.ringFlash) * 260 + 60, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
