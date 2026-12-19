// POS LANGIT input: keyboard (arrows/WASD + Shift throttle) and mouse
// steering. Exposes one controls object the flight model reads each step,
// plus one-shot action callbacks for start/pause/restart.

export function createInput(canvas, actions) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, down: false };

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === " " || key === "enter") actions.confirm();
    if (key === "p" || key === "escape") actions.pause();
    if (key === "r") actions.restart();
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener("pointerdown", (event) => {
    mouse.down = true;
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.active = true;
    actions.confirm();
  });
  window.addEventListener("pointerup", () => { mouse.down = false; });
  canvas.addEventListener("pointerleave", () => { mouse.active = false; });

  // Merge keyboard and mouse into the model's control fields. Keyboard
  // wins while held; otherwise the mouse position steers like a stick.
  function readControls() {
    let turn = 0;
    let climb = 0;
    if (keys.has("arrowleft") || keys.has("a")) turn -= 1;
    if (keys.has("arrowright") || keys.has("d")) turn += 1;
    if (keys.has("arrowup") || keys.has("w")) climb += 1;
    if (keys.has("arrowdown") || keys.has("s")) climb -= 1;
    if (turn === 0 && mouse.active && Math.abs(mouse.x) > 0.12) {
      turn = Math.max(-1, Math.min(1, mouse.x * 1.5));
    }
    if (climb === 0 && mouse.active && Math.abs(mouse.y) > 0.16) {
      climb = Math.max(-1, Math.min(1, -mouse.y * 1.35));
    }
    const boost = keys.has("shift") || mouse.down;
    const brake = keys.has("arrowdown") || keys.has("s") || keys.has("control");
    return { turn, climb, boost, brake };
  }

  return { readControls, keys };
}
