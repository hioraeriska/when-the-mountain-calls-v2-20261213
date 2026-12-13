// Canvas renderer: sun-bleached stone tablet. Cream ground, ink glyphs,
// rust banners — built to read at thumbnail size, not just full screen.
import { W, H, REGIONS, GEAR, regionAt } from "./world.js";

const INK = "#2b1d12";
const CREAM = "#f3e5c3";
const PAPER = "#efe0b8";
const RUST = "#b3392b";
const OCHRE = "#c97b12";
const TEAL = "#1d6f8e";
const MOSS = "#5a6b4f";
const TILE = 20;
const MAP_X = 14;
const MAP_Y = 84;
const PANEL_X = 928;

function wrap(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function box(ctx, x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = stroke || INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = (weight || "bold") + " " + size + "px 'DejaVu Sans Mono', monospace";
  ctx.fillStyle = color;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

const REGION_TINT = ["#f3e5c3", "#e9e4bd", "#f0dfba", "#ead9c0", "#ddd3c8",
  "#d7e6e4", "#e6e0b4", "#f5e3ae", "#e8dcc9"];

export function draw(ctx, state) {
  ctx.fillStyle = "#e7d6a8";
  ctx.fillRect(0, 0, 1280, 800);

  // ---- Top banner: title + quest, the two-second read ----
  box(ctx, 0, 0, 1280, 70, INK, INK);
  text(ctx, "WHEN THE MOUNTAIN CALLS", 18, 36, 34, CREAM);
  const questLabel = state.phase === "won" ? "QUEST COMPLETE"
    : state.phase === "dead" ? "RUN ENDED"
    : state.phase === "back" ? "QUEST DONE — RETURN TO REGION 1"
    : state.quest.verb;
  const qw = Math.max(330, questLabel.length * 15 + 30);
  box(ctx, 1280 - qw - 14, 12, qw, 46, RUST, CREAM);
  text(ctx, questLabel, 1280 - qw / 2 - 14, 36, 21, "#fff7e0", "center");

  drawMap(ctx, state);
  drawPanel(ctx, state);
  drawBottom(ctx, state);
  if (state.phase === "won" || state.phase === "dead") drawEnd(ctx, state);
}

function drawMap(ctx, state) {
  box(ctx, MAP_X - 4, MAP_Y - 4, W * TILE + 8, H * TILE + 8, PAPER);
  const dark = regionAt(state.player.x, state.player.y).n === 5 && !state.gear.has("lantern");

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = MAP_X + x * TILE;
      const py = MAP_Y + y * TILE;
      const region = regionAt(x, y);
      ctx.fillStyle = REGION_TINT[region.n - 1];
      ctx.fillRect(px, py, TILE, TILE);
      if (dark && Math.abs(x - state.player.x) + Math.abs(y - state.player.y) > 5) {
        ctx.fillStyle = "rgba(43,29,18,0.82)";
        ctx.fillRect(px, py, TILE, TILE);
        continue;
      }
      let glyph = region.ground;
      let color = "rgba(90,70,40,0.55)";
      const k = x + "," + y;
      if (state.walls.has(k)) { glyph = "#"; color = INK; }
      else if (state.chasm.has(k)) { glyph = "~"; color = TEAL; }
      else if (x === state.bridge.x && y === state.bridge.y) { glyph = "="; color = OCHRE; }
      else if (state.decor.has(k)) {
        glyph = state.decor.get(k);
        color = glyph === "T" ? MOSS : "#7a5c33";
      }
      if (region.n === 6 && state.flooded && glyph === "*") { glyph = "~"; color = TEAL; }
      text(ctx, glyph, px + TILE / 2, py + TILE / 2 + 1, 18, color, "center");
    }
  }

  // Region nameplates so the nine regions read at a glance.
  ctx.font = "bold 12px 'DejaVu Sans Mono', monospace";
  for (const r of REGIONS) {
    const cells = { 1: [0, 0], 2: [1, 0], 3: [2, 0], 4: [2, 1], 5: [1, 1],
      6: [0, 1], 7: [0, 2], 8: [1, 2], 9: [2, 2] };
    const [col, row] = cells[r.n];
    const lx = MAP_X + col * 15 * TILE + 8;
    const ly = MAP_Y + row * 8 * TILE + 14;
    const label = r.n + " " + r.name;
    ctx.fillStyle = "rgba(243,229,195,0.88)";
    ctx.fillRect(lx - 3, ly - 9, label.length * 7.4 + 8, 18);
    text(ctx, label, lx, ly, 12, INK);
  }

  const marker = (x, y, glyph, bg, fg) => {
    const px = MAP_X + x * TILE;
    const py = MAP_Y + y * TILE;
    ctx.fillStyle = bg;
    ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
    text(ctx, glyph, px + TILE / 2, py + TILE / 2 + 1, 17, fg, "center");
  };

  for (const it of state.items) {
    if (it.taken) continue;
    if (it.id === "food") marker(it.x, it.y, "%", OCHRE, "#fff7e0");
    else {
      const g = GEAR.find((x) => x.id === it.id);
      marker(it.x, it.y, g.icon, TEAL, "#fff7e0");
    }
  }
  marker(state.relic.x, state.relic.y, "$", "#e3a008", INK);
  marker(state.cairn.x, state.cairn.y, "C", "#6b4f8e", "#fff7e0");
  if (!state.porter.gone) marker(state.porter.x, state.porter.y, "P", MOSS, "#fff7e0");
  if (state.maw.state === "guarding" || state.maw.state === "awake") {
    marker(state.maw.x, state.maw.y, "M", RUST, "#fff7e0");
  } else if (state.maw.state === "asleep") {
    marker(state.maw.x, state.maw.y, "z", OCHRE, "#fff7e0");
  }
  for (const w of state.wolves) if (w.hp > 0) marker(w.x, w.y, "w", "#4a3721", "#fff7e0");
  if (!state.beast.fled) marker(state.beast.x, state.beast.y, "H", "#6b1f16", "#fff7e0");
  marker(state.start.x, state.start.y, ">", MOSS, "#fff7e0");
  // The adventurer: biggest, brightest thing on the map.
  const px = MAP_X + state.player.x * TILE;
  const py = MAP_Y + state.player.y * TILE;
  ctx.fillStyle = RUST;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff7e0";
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, "@", px + TILE / 2, py + TILE / 2 + 1, 19, "#fff7e0", "center");
}

function drawPanel(ctx, state) {
  const x = PANEL_X;
  const w = 1280 - x - 14;
  box(ctx, x, MAP_Y - 4, w, H * TILE + 8, CREAM);
  const region = regionAt(state.player.x, state.player.y);
  let y = MAP_Y + 18;
  text(ctx, "SEED " + state.seed, x + 16, y, 20, INK); y += 26;
  text(ctx, "REGION " + region.n + "/9", x + 16, y, 25, RUST); y += 25;
  text(ctx, region.name, x + 16, y, 18, INK); y += 28;

  text(ctx, "QUEST", x + 16, y, 15, OCHRE); y += 19;
  ctx.font = "bold 18px 'DejaVu Sans Mono', monospace";
  for (const line of wrap(ctx, state.phase === "back"
      ? "Done. Return to the Ember Trailhead."
      : state.quest.verb + " — " + state.quest.target + ".", w - 32)) {
    text(ctx, line, x + 16, y, 17, INK); y += 20;
  }
  y += 3;
  text(ctx, "CLUE", x + 16, y, 15, OCHRE); y += 19;
  ctx.font = "bold 15px 'DejaVu Sans Mono', monospace";
  const clue = state.clueKnown ? state.quest.clue
    : "Unknown. Someone on the pass knows the true clue.";
  for (const line of wrap(ctx, clue, w - 32)) {
    text(ctx, line, x + 16, y, 14, "#4a3721"); y += 17;
  }
  y += 5;

  // Vitals as big numbers with bars.
  const vital = (label, value, max, color) => {
    text(ctx, label, x + 16, y, 17, INK);
    text(ctx, String(value), x + w - 20, y, 24, color, "right");
    ctx.fillStyle = "#d9c48f";
    ctx.fillRect(x + 16, y + 14, w - 32, 10);
    ctx.fillStyle = color;
    ctx.fillRect(x + 16, y + 14, (w - 32) * Math.min(1, value / max), 10);
    y += 36;
  };
  vital("HP", state.hp + "/" + state.hpMax, state.hpMax, RUST);
  vital("FOOD (-1 / 25 turns)", state.food, 12, OCHRE);
  vital("TORCHES", state.torches, 5, TEAL);
  text(ctx, "TURN " + state.turns + "   REGIONS SEEN " + state.visited.size + "/9",
    x + 16, y, 15, INK);
  y += 24;

  // Gear chips: owned = teal and named, missing = grey with its gate.
  text(ctx, "GEAR — WHAT IT UNLOCKS", x + 16, y, 15, OCHRE); y += 12;
  const chipW = (w - 40) / 2;
  GEAR.forEach((g, i) => {
    const cx = x + 16 + (i % 2) * (chipW + 8);
    const cy = y + Math.floor(i / 2) * 56;
    const owned = state.gear.has(g.id);
    box(ctx, cx, cy, chipW, 50, owned ? TEAL : "#cfc0a0", INK);
    text(ctx, (owned ? "[x] " : "[ ] ") + g.name, cx + 8, cy + 17, 14,
      owned ? "#fff7e0" : "#6b5a3e");
    ctx.font = "bold 12px 'DejaVu Sans Mono', monospace";
    const lines = wrap(ctx, g.gate, chipW - 14);
    text(ctx, lines[0] || "", cx + 8, cy + 35, 12, owned ? "#dff2f7" : "#6b5a3e");
  });
}

function drawBottom(ctx, state) {
  const y0 = MAP_Y + H * TILE + 22;
  if (state.banner && state.phase === "back" && !state.menu) {
    box(ctx, 14, y0, 1252, 52, RUST, INK);
    text(ctx, state.banner, 640, y0 + 27, 27, "#fff7e0", "center");
  }
  const menuY = state.banner && state.phase === "back" && !state.menu ? y0 + 62 : y0;

  if (state.menu) {
    text(ctx, state.menu.title, 18, menuY + 16, 27, RUST);
    text(ctx, state.menu.sub, 18, menuY + 46, 17, INK);
    const cardW = 408;
    state.menu.options.forEach((opt, i) => {
      const cx = 14 + i * (cardW + 14);
      const cy = menuY + 64;
      box(ctx, cx, cy, cardW, 118, opt.locked ? "#d8c9a4" : "#fff7e0", opt.color);
      ctx.fillStyle = opt.color;
      ctx.fillRect(cx, cy, cardW, 40);
      text(ctx, "[" + (i + 1) + "] " + opt.label, cx + 12, cy + 21, 19, "#fff7e0");
      const costW = opt.cost.length * 14 + 22;
      box(ctx, cx + cardW - costW - 10, cy + 48, costW, 34, opt.color, INK);
      text(ctx, opt.cost, cx + cardW - costW / 2 - 10, cy + 66, 19, "#fff7e0", "center");
      ctx.font = "bold 15px 'DejaVu Sans Mono', monospace";
      wrap(ctx, opt.note, cardW - costW - 34).slice(0, 3).forEach((line, j) => {
        text(ctx, line, cx + 12, cy + 60 + j * 20, 15, opt.locked ? "#6b5a3e" : INK);
      });
    });
    return;
  }

  // No menu: the log and the controls, big enough to read shrunk.
  const logY = menuY + 6;
  box(ctx, 14, logY, 1252, 108, CREAM);
  state.log.slice(-4).forEach((line, i) => {
    text(ctx, "> " + line, 30, logY + 22 + i * 24, 17, i === state.log.length - 1 ? RUST : INK);
  });
  text(ctx, "ARROWS/WASD move   1-3 choose   R rest   . wait",
    18, logY + 132, 16, INK);
  text(ctx, "Original ASCII art — no borrowed assets. Made for make.fun.",
    1262, logY + 132, 15, "#6b5a3e", "right");
}

function drawEnd(ctx, state) {
  ctx.fillStyle = "rgba(43,29,18,0.72)";
  ctx.fillRect(0, 70, 1280, 730);
  const won = state.phase === "won";
  box(ctx, 190, 170, 900, 430, CREAM, won ? MOSS : RUST);
  text(ctx, state.outcome, 640, 245, 46, won ? MOSS : RUST, "center");
  ctx.font = "bold 21px 'DejaVu Sans Mono', monospace";
  wrap(ctx, won
    ? "Quest complete: " + state.quest.verb.toLowerCase() + ". You crossed the changed pass and came home."
    : (state.cause || "The pass was stronger."), 800)
    .forEach((line, i) => text(ctx, line, 640, 305 + i * 28, 21, INK, "center"));
  const stats = [
    "SEED " + state.seed,
    "TURNS " + state.turns,
    "REGIONS " + state.visited.size + "/9",
    "HP " + state.hp + "/" + state.hpMax,
    "FOOD " + state.food,
    "GEAR " + state.gear.size + "/4",
  ];
  stats.forEach((s, i) => {
    const cx = 280 + (i % 3) * 290;
    const cy = 400 + Math.floor(i / 3) * 74;
    box(ctx, cx - 120, cy - 26, 240, 52, "#fff7e0", INK);
    text(ctx, s, cx, cy, 20, INK, "center");
  });
  text(ctx, "Original ASCII art by the author — no borrowed assets. Made for make.fun.",
    640, 565, 17, "#6b5a3e", "center");
}
