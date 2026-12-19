// POS LANGIT HUD: lit instrument panel, compass strip, fuel gauge,
// parcel counter and the target arrow — everything a mail pilot reads
// at a glance, big enough to survive a 256px thumbnail.

import { HEADLINE } from "./world-data.js";
import { nextRing, headingDegrees, bearingTo, distanceTo } from "./flight-model.js";

function plate(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
}

function dial(ctx, cx, cy, r, label, value, unit, frac, colour) {
  ctx.fillStyle = "#101c30";
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3d5a80"; ctx.lineWidth = 3; ctx.stroke();
  // Tick ring and glowing arc.
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? "#ffe9b8" : "#5d7ea6";
    ctx.lineWidth = i % 5 === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82);
    ctx.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
    ctx.stroke();
  }
  ctx.strokeStyle = colour; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.7, Math.PI * 0.75, Math.PI * 0.75 + Math.max(0.01, Math.min(1, frac)) * Math.PI * 1.5);
  ctx.stroke();
  const needleA = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = "#fff7ea"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleA) * r * 0.62, cy + Math.sin(needleA) * r * 0.62);
  ctx.stroke();
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#9fc3e8";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText(label, cx, cy + r * 0.42);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 24px system-ui, sans-serif";
  ctx.fillText(`${value}`, cx, cy - r * 0.44);
  ctx.fillStyle = "#9fc3e8";
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.fillText(unit, cx, cy + r * 0.16);
}

function compassStrip(ctx, cx, y, w, headingDeg, targetBearing) {
  plate(ctx, cx - w / 2, y - 24, w, 48, "rgba(13,26,46,0.88)");
  ctx.strokeStyle = "#3d5a80"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(cx - w / 2, y - 24, w, 48, 12); ctx.stroke();
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let deg = 0; deg < 360; deg += 15) {
    let rel = deg - headingDeg;
    while (rel > 180) rel -= 360;
    while (rel < -180) rel += 360;
    if (Math.abs(rel) > 62) continue;
    const x = cx + (rel / 62) * (w / 2 - 16);
    if (deg % 45 === 0) {
      ctx.fillStyle = deg === 0 ? "#ff6b57" : "#ffe9b8";
      ctx.font = "900 21px system-ui, sans-serif";
      ctx.fillText(points[deg / 45], x, y - 2);
    } else {
      ctx.fillStyle = "#7fa6cc";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillText(`${deg}`, x, y + 8);
      ctx.fillRect(x - 1, y - 16, 2, 8);
    }
  }
  // Target bearing diamond on the strip.
  if (targetBearing !== null) {
    let rel = targetBearing - headingDeg;
    while (rel > 180) rel -= 360;
    while (rel < -180) rel += 360;
    const clamped = Math.max(-62, Math.min(62, rel));
    const x = cx + (clamped / 62) * (w / 2 - 16);
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath();
    ctx.moveTo(x, y - 22); ctx.lineTo(x + 8, y - 12); ctx.lineTo(x, y - 2); ctx.lineTo(x - 8, y - 12);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#ff6b57";
  ctx.beginPath();
  ctx.moveTo(cx - 9, y - 24); ctx.lineTo(cx + 9, y - 24); ctx.lineTo(cx, y - 11);
  ctx.closePath(); ctx.fill();
}

function targetArrow(ctx, width, height, state) {
  const ring = nextRing(state);
  if (!ring) return;
  const bearing = bearingTo(state, ring);
  let rel = bearing - headingDegrees(state);
  while (rel > 180) rel -= 360;
  while (rel < -180) rel += 360;
  const dist = Math.round(distanceTo(state, ring));
  const cx = width / 2;
  const cy = height * 0.185;
  // Big steering arrow above the ring line of sight.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rel * Math.PI) / 180);
  ctx.fillStyle = "#ffd23e";
  ctx.strokeStyle = "#8a5a10"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -44); ctx.lineTo(20, -8); ctx.lineTo(7, -8); ctx.lineTo(7, 30);
  ctx.lineTo(-7, 30); ctx.lineTo(-7, -8); ctx.lineTo(-20, -8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // Distance plate sits right of the arrow so it never covers the ring label.
  plate(ctx, cx + 44, cy - 22, 330, 44, "rgba(13,26,46,0.88)");
  ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(cx + 44, cy - 22, 330, 44, 12); ctx.stroke();
  ctx.fillStyle = "#fff7ea";
  ctx.font = "900 22px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(`✉ ${ring.islandName} · ${dist} m`, cx + 209, cy + 1);
}

export function drawHud(ctx, width, height, state, t) {
  const ring = nextRing(state);
  const heading = headingDegrees(state);

  // Top bar: headline inventory always on screen + score + closing timer.
  plate(ctx, 14, 12, width - 28, 52, "rgba(13,26,46,0.9)");
  ctx.strokeStyle = "#3d5a80"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(14, 12, width - 28, 52, 12); ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd23e";
  ctx.font = "900 27px system-ui, sans-serif";
  ctx.fillText("✉ POS LANGIT", 30, 39);
  ctx.fillStyle = "#dbeafe";
  ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText(HEADLINE, 268, 39);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 24px system-ui, sans-serif";
  ctx.fillText(`SCORE ${state.score}`, width - 30, 39);

  compassStrip(ctx, width / 2, 96, Math.min(560, width * 0.46), heading, ring ? bearingTo(state, ring) : null);
  targetArrow(ctx, width, height, state);

  // Left parcel stack: what is still in the hold.
  const parcelsLeft = 36 - state.delivered;
  plate(ctx, 14, 84, 196, 128, "rgba(13,26,46,0.88)");
  ctx.strokeStyle = "#3d5a80"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(14, 84, 196, 128, 12); ctx.stroke();
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#9fc3e8"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText("PARCELS IN HOLD", 28, 106);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText(`${parcelsLeft}`, 28, 142);
  ctx.fillStyle = "#ffd23e"; ctx.font = "900 20px system-ui, sans-serif";
  ctx.fillText(`/ 36 ✉`, 96, 148);
  ctx.fillStyle = "#dbeafe"; ctx.font = "800 16px system-ui, sans-serif";
  ctx.fillText(`★ feats ${state.featsEarned.size}/24`, 28, 178);
  ctx.fillText(`🔧 refits ${state.refitsFitted}/18`, 28, 198);

  // Right clock: minutes until the post office closes for good.
  const mins = Math.floor(state.timeLeft / 60);
  const secs = Math.floor(state.timeLeft % 60);
  const urgent = state.timeLeft < 90;
  plate(ctx, width - 210, 84, 196, 128, urgent && Math.sin(t * 6) > 0 ? "rgba(146,32,22,0.92)" : "rgba(13,26,46,0.88)");
  ctx.strokeStyle = urgent ? "#ff6b57" : "#3d5a80"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(width - 210, 84, 196, 128, 12); ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fc3e8"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText("POST OFFICE CLOSES", width - 196, 106);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 46px system-ui, sans-serif";
  ctx.fillText(`${mins}:${String(secs).padStart(2, "0")}`, width - 196, 144);
  ctx.fillStyle = "#dbeafe"; ctx.font = "800 16px system-ui, sans-serif";
  ctx.fillText(`islands served ${Math.floor(state.delivered / 3)}/12`, width - 196, 180);
  ctx.fillText(`landings ${state.landings}`, width - 196, 200);

  // Wind warning chip when inside a front.
  if (state.windName) {
    const label = `💨 ${state.windName} ${state.windX >= 0 ? "→" : "←"} ${Math.round(Math.hypot(state.windX, state.windZ))} kt`;
    ctx.font = "900 19px system-ui, sans-serif";
    const w = ctx.measureText(label).width + 34;
    plate(ctx, width / 2 - w / 2, height - 196, w, 40, "rgba(16,64,104,0.9)");
    ctx.strokeStyle = "#7fd4ff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(width / 2 - w / 2, height - 196, w, 40, 12); ctx.stroke();
    ctx.fillStyle = "#e6f7ff"; ctx.textAlign = "center";
    ctx.fillText(label, width / 2, height - 175);
  }

  // Bottom instrument panel: three lit dials + fuel bar + heading readout.
  const panelH = 148;
  const panelY = height - panelH;
  const panel = ctx.createLinearGradient(0, panelY, 0, height);
  panel.addColorStop(0, "rgba(20,34,58,0.94)");
  panel.addColorStop(1, "rgba(8,16,30,0.97)");
  ctx.fillStyle = panel;
  ctx.fillRect(0, panelY, width, panelH);
  ctx.fillStyle = "#ffd23e";
  ctx.fillRect(0, panelY, width, 4);
  // Rivets along the panel edge.
  ctx.fillStyle = "#5d7ea6";
  for (let x = 26; x < width; x += 64) {
    ctx.beginPath(); ctx.arc(x, panelY + 16, 4, 0, Math.PI * 2); ctx.fill();
  }

  dial(ctx, 118, panelY + 82, 56, "ALTITUDE", `${Math.round(state.alt)}`, "metres", state.alt / 920, "#7fd4ff");
  dial(ctx, 262, panelY + 82, 56, "SPEED", `${Math.round(state.speed)}`, "knots", state.speed / 260, "#8be28b");
  dial(ctx, width - 118, panelY + 82, 56, "HEADING", `${String(Math.round(heading)).padStart(3, "0")}°`, "compass", heading / 360, "#ffb35c");

  // Fuel gauge: wide bar with a red reserve zone.
  const fuelX = 352, fuelW = width - 352 - 352;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#9fc3e8"; ctx.font = "800 15px system-ui, sans-serif";
  ctx.fillText(`⛽ FUEL ${Math.round(state.fuel)}/${state.fuelCap}`, fuelX, panelY + 40);
  ctx.fillStyle = "#101c30";
  ctx.beginPath(); ctx.roundRect(fuelX, panelY + 56, fuelW, 30, 9); ctx.fill();
  ctx.strokeStyle = "#3d5a80"; ctx.lineWidth = 2; ctx.stroke();
  const fuelFrac = Math.max(0, Math.min(1, state.fuel / state.fuelCap));
  const fuelColour = fuelFrac < 0.18 ? "#ff5347" : fuelFrac < 0.38 ? "#ffb35c" : "#8be28b";
  if (fuelFrac > 0.01) {
    ctx.fillStyle = fuelColour;
    ctx.beginPath(); ctx.roundRect(fuelX + 3, panelY + 59, (fuelW - 6) * fuelFrac, 24, 7); ctx.fill();
  }
  // Red reserve tick at 15% of the tank.
  ctx.fillStyle = "#ff5347";
  ctx.fillRect(fuelX + 3 + (fuelW - 6) * 0.15, panelY + 56, 3, 30);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 17px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(fuelFrac < 0.18 ? "⚠ LAND ON A RUNWAY STRIP TO REFUEL" : "land on any white strip: refuel + free refit", fuelX + fuelW / 2, panelY + 71);

  // Hull + controls reminder under the fuel bar.
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fc3e8"; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(`HULL ${Math.round(state.hull)}/${state.hullCap}`, fuelX, panelY + 108);
  ctx.fillStyle = "#101c30";
  ctx.beginPath(); ctx.roundRect(fuelX + 108, panelY + 98, 150, 18, 6); ctx.fill();
  ctx.fillStyle = "#7fd4ff";
  ctx.beginPath(); ctx.roundRect(fuelX + 110, panelY + 100, 146 * Math.max(0, state.hull / state.hullCap), 14, 5); ctx.fill();
  ctx.fillStyle = "#c7dcf5"; ctx.font = "700 15px system-ui, sans-serif";
  ctx.fillText("←→ steer · ↑↓ climb · SHIFT boost · ↓ brake · P pause", fuelX + 278, panelY + 108);
  ctx.fillStyle = "#8fb0d4"; ctx.font = "700 13px system-ui, sans-serif";
  ctx.fillText("mouse steers too — thread the gold ring, mind the volcano cones", fuelX, panelY + 132);

  // Toast announcements centre-screen.
  if (state.toastTime > 0 && state.toast) {
    ctx.font = "900 27px system-ui, sans-serif";
    const w = Math.min(width - 80, ctx.measureText(state.toast).width + 52);
    const alpha = Math.min(1, state.toastTime / 0.5);
    ctx.globalAlpha = alpha;
    plate(ctx, width / 2 - w / 2, height - 252, w, 54, "rgba(146,32,22,0.92)");
    ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(width / 2 - w / 2, height - 252, w, 54, 14); ctx.stroke();
    ctx.fillStyle = "#fff7ea"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(state.toast, width / 2, height - 224);
    ctx.globalAlpha = 1;
  }
}
