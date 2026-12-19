// POS LANGIT screens: title, pause, landed refit card, win and loss.
// The title sells the whole inventory in one glance — name huge, numbers
// bigger than the controls, the mail plane as hero over the archipelago.

import { ISLANDS, HEADLINE } from "./world-data.js";
import { drawMailPlane } from "./sky-renderer.js";

function dim(ctx, width, height, alpha) {
  ctx.fillStyle = `rgba(10,20,40,${alpha})`;
  ctx.fillRect(0, 0, width, height);
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(13,26,46,0.93)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 3; ctx.stroke();
}

export function drawTitleScreen(ctx, width, height, state, t) {
  dim(ctx, width, height, 0.18);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";

  // Eyebrow + giant name with a stamp-red shadow.
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "900 24px system-ui, sans-serif";
  ctx.fillText("✉  THE LAST MAIL PLANE OF THE VOLCANIC ARCHIPELAGO  ✉", width / 2, 58);
  ctx.font = "900 118px system-ui, sans-serif";
  ctx.fillStyle = "#922016";
  ctx.fillText("POS LANGIT", width / 2 + 5, 140 + 5);
  ctx.fillStyle = "#fff7ea";
  ctx.fillText("POS LANGIT", width / 2, 140);

  // Inventory banner: the five headline numbers, readable at thumbnail size.
  const bannerW = Math.min(width - 90, 1080);
  ctx.fillStyle = "#922016";
  ctx.beginPath(); ctx.roundRect(width / 2 - bannerW / 2, 204, bannerW, 58, 14); ctx.fill();
  ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#fff7ea";
  ctx.font = "900 31px system-ui, sans-serif";
  ctx.fillText(HEADLINE, width / 2, 234);

  ctx.fillStyle = "#eaf4ff";
  ctx.font = "700 23px system-ui, sans-serif";
  ctx.fillText("Thread every gold delivery ring, land on white runway strips to refuel,", width / 2, 292);
  ctx.fillText("ride out the wind fronts — before the post office closes for good.", width / 2, 322);

  // Hero plane centre-frame, bobbing over the sea.
  drawMailPlane(ctx, width / 2, height * 0.585 + Math.sin(t * 1.8) * 6, 336, Math.sin(t * 0.7) * 0.14, t, state.propSpin);

  // Route strip: all twelve island names in flying order, two lines of six.
  const stripY = height - 210;
  ctx.fillStyle = "rgba(13,26,46,0.9)";
  ctx.beginPath(); ctx.roundRect(40, stripY, width - 80, 78, 14); ctx.fill();
  ctx.strokeStyle = "#3d5a80"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#9fc3e8";
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText("THE MAIL ROUTE — 3 RINGS OVER EVERY ISLAND", width / 2, stripY + 16);
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText(ISLANDS.slice(0, 6).map((island) => island.name).join("  →  ") + "  →", width / 2, stripY + 40);
  ctx.fillText(ISLANDS.slice(6).map((island) => island.name).join("  →  "), width / 2, stripY + 63);

  // Start prompt + controls.
  const pulse = 0.72 + Math.sin(t * 4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#ffd23e";
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText("PRESS SPACE OR CLICK TO FLY", width / 2, height - 104);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#dbeafe";
  ctx.font = "700 19px system-ui, sans-serif";
  ctx.fillText("← → / A D steer · ↑ ↓ / W S climb & dive · SHIFT throttle boost · mouse steers · P pause · R restart", width / 2, height - 64);
  ctx.fillStyle = "#8fb0d4";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText("Low and slow over a white strip = landing: full tank + one of 18 refits, free. Mind the cones.", width / 2, height - 36);
}

export function drawPauseScreen(ctx, width, height) {
  dim(ctx, width, height, 0.55);
  card(ctx, width / 2 - 320, height / 2 - 170, 640, 340);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff7ea";
  ctx.font = "900 56px system-ui, sans-serif";
  ctx.fillText("PAUSED", width / 2, height / 2 - 104);
  ctx.fillStyle = "#dbeafe";
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillText("The mail waits for no one — well, just this once.", width / 2, height / 2 - 48);
  ctx.font = "700 20px system-ui, sans-serif";
  const lines = [
    "← → / A D — steer        ↑ ↓ / W S — climb & dive",
    "SHIFT — throttle boost     mouse — steer",
    "Land low & slow on a white strip to refuel + refit",
    "P / ESC — resume        R — restart the route",
  ];
  lines.forEach((line, i) => ctx.fillText(line, width / 2, height / 2 + 4 + i * 36));
}

export function drawLandedCard(ctx, width, height, state) {
  const island = state.landedAt;
  card(ctx, width / 2 - 380, height * 0.2, 760, 190);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#8be28b";
  ctx.font = "900 42px system-ui, sans-serif";
  ctx.fillText(`🛬 LANDED — ${island ? island.name : "RUNWAY"}`, width / 2, height * 0.2 + 46);
  ctx.fillStyle = "#fff7ea";
  ctx.font = "800 23px system-ui, sans-serif";
  ctx.fillText(`Tank full · hull patched · refits fitted ${state.refitsFitted}/18`, width / 2, height * 0.2 + 94);
  ctx.fillStyle = "#ffd23e";
  ctx.font = "700 21px system-ui, sans-serif";
  const last = state.refitLog[state.refitLog.length - 1];
  ctx.fillText(last ? `Latest refit: ${last}` : "Village kids wave from the beach.", width / 2, height * 0.2 + 130);
  ctx.fillStyle = "#dbeafe";
  ctx.font = "900 22px system-ui, sans-serif";
  ctx.fillText("SHIFT / SPACE to take off again", width / 2, height * 0.2 + 162);
}

function statsGrid(ctx, width, y, state) {
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  const cells = [
    [`${state.delivered}/36`, "parcels delivered"],
    [`${Math.floor(state.delivered / 3)}/12`, "islands served"],
    [`${state.featsEarned.size}/24`, "feats earned"],
    [`${state.refitsFitted}/18`, "refits fitted"],
    [`${state.frontsCrossed}/5`, "wind fronts crossed"],
    [`${mins}:${String(secs).padStart(2, "0")}`, "time on the route"],
  ];
  const cellW = 196, gap = 14;
  const totalW = cells.length * cellW + (cells.length - 1) * gap;
  cells.forEach(([value, label], i) => {
    const x = width / 2 - totalW / 2 + i * (cellW + gap);
    ctx.fillStyle = "rgba(255,247,234,0.08)";
    ctx.beginPath(); ctx.roundRect(x, y, cellW, 92, 14); ctx.fill();
    ctx.strokeStyle = "rgba(255,210,62,0.5)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffd23e";
    ctx.font = "900 38px system-ui, sans-serif";
    ctx.fillText(value, x + cellW / 2, y + 34);
    ctx.fillStyle = "#dbeafe";
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText(label, x + cellW / 2, y + 68);
  });
}

export function drawWinScreen(ctx, width, height, state, t) {
  dim(ctx, width, height, 0.34);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd23e";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.fillText("✉ ✉ ✉", width / 2, 84);
  ctx.font = "900 84px system-ui, sans-serif";
  ctx.fillStyle = "#922016";
  ctx.fillText("THE POST IS SAVED!", width / 2 + 4, 152 + 4);
  ctx.fillStyle = "#fff7ea";
  ctx.fillText("THE POST IS SAVED!", width / 2, 152);
  ctx.fillStyle = "#eaf4ff";
  ctx.font = "700 24px system-ui, sans-serif";
  ctx.fillText("All 36 parcels threaded over 12 volcanic islands — the office stays open.", width / 2, 214);
  drawMailPlane(ctx, width / 2, height * 0.44 + Math.sin(t * 1.8) * 6, 320, Math.sin(t * 0.8) * 0.16, t, state.propSpin);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px system-ui, sans-serif";
  ctx.fillText(`FINAL SCORE ${state.score}`, width / 2, height * 0.44 + 138);
  statsGrid(ctx, width, height - 218, state);
  if (state.featLog.length) {
    ctx.fillStyle = "#ffe9b8";
    ctx.font = "700 17px system-ui, sans-serif";
    ctx.fillText(`★ ${state.featLog.slice(-6).join(" · ")}`, width / 2, height - 102);
  }
  ctx.fillStyle = "#ffd23e";
  ctx.font = "900 28px system-ui, sans-serif";
  ctx.fillText("PRESS R OR SPACE TO FLY THE ROUTE AGAIN", width / 2, height - 58);
}

export function drawLossScreen(ctx, width, height, state) {
  dim(ctx, width, height, 0.5);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "900 84px system-ui, sans-serif";
  ctx.fillStyle = "#5c130c";
  ctx.fillText("ROUTE LOST", width / 2 + 4, 152 + 4);
  ctx.fillStyle = "#ffd9d2";
  ctx.fillText("ROUTE LOST", width / 2, 152);
  ctx.fillStyle = "#eaf4ff";
  ctx.font = "700 24px system-ui, sans-serif";
  // Wrap the reason over two lines if it runs long.
  const words = state.loseReason.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > 64) { lines.push(line.trim()); line = word; }
    else line += " " + word;
  }
  if (line.trim()) lines.push(line.trim());
  lines.forEach((text, i) => ctx.fillText(text, width / 2, 222 + i * 34));
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px system-ui, sans-serif";
  ctx.fillText(`SCORE ${state.score}`, width / 2, 222 + lines.length * 34 + 44);
  statsGrid(ctx, width, height - 218, state);
  ctx.fillStyle = "#ffd23e";
  ctx.font = "900 28px system-ui, sans-serif";
  ctx.fillText("PRESS R OR SPACE — THE ISLANDS STILL NEED THEIR MAIL", width / 2, height - 58);
}
