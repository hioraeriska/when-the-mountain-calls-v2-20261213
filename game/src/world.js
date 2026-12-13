// World rules for When the Mountain Calls.
// A seeded pass of nine regions in a 3x3 snake. Every encounter prints its
// exact cost before you choose: no hidden dice anywhere in a decision.
import { hashSeed, makeRng } from "./rng.js";

export const W = 45;
export const H = 24;
export const REGION_W = 15;
export const REGION_H = 8;

// Region numbers follow the snake path through the pass.
export const REGIONS = [
  { n: 1, name: "EMBER TRAILHEAD", ground: "." },
  { n: 2, name: "PINE STEPS", ground: "," },
  { n: 3, name: "ROPEWORKS", ground: "." },
  { n: 4, name: "CHASM GATE", ground: ":" },
  { n: 5, name: "LANTERN DEEP", ground: "." },
  { n: 6, name: "GLASS ICE", ground: "*" },
  { n: 7, name: "BELL HOLLOW", ground: "," },
  { n: 8, name: "SUN SHRINE", ground: "." },
  { n: 9, name: "HOWLING SUMMIT", ground: "^" },
];
// grid cell (col,row) -> region index in REGIONS
const CELL_REGION = [0, 1, 2, 5, 4, 3, 6, 7, 8];

export function regionAt(x, y) {
  const col = Math.min(2, Math.max(0, Math.floor(x / REGION_W)));
  const row = Math.min(2, Math.max(0, Math.floor(y / REGION_H)));
  return REGIONS[CELL_REGION[row * 3 + col]];
}

const QUESTS = [
  { id: "relic", verb: "RECOVER THE SUNSTONE", target: "the Sun Shrine, Region 8",
    clue: "TRUE CLUE: THE SUNSTONE SLEEPS ON THE ALTAR IN REGION 8. THE MAW GUARDS THE SHORT WAY DOWN." },
  { id: "curse", verb: "BREAK THE BELL CURSE", target: "the cairn in Bell Hollow, Region 7",
    clue: "TRUE CLUE: RING LIGHT OVER THE CAIRN IN REGION 7. DARKNESS FEEDS THE CURSE." },
  { id: "beast", verb: "DRIVE OUT THE HOWLER", target: "the Howling Summit, Region 9",
    clue: "TRUE CLUE: THE HOWLER FEARS THE SUN BELL. WOUND IT AND IT WILL FLEE THE SUMMIT." },
];

export const GEAR = [
  { id: "rope", name: "ROPE + HOOK", icon: "R", gate: "chasms free" },
  { id: "lantern", name: "LANTERN", icon: "L", gate: "lights Deep+curse" },
  { id: "spikes", name: "ICE SPIKES", icon: "S", gate: "no ice sliding" },
  { id: "bell", name: "SUN BELL", icon: "B", gate: "howler 3x dmg" },
];

function key(x, y) { return x + "," + y; }

export function newGame(seedText) {
  const seed = (seedText || "MOUNTAIN-9").toUpperCase();
  const rng = makeRng(seed);
  const quest = QUESTS[hashSeed(seed) % 3];

  const walls = new Set();
  for (let x = 0; x < W; x++) { walls.add(key(x, 0)); walls.add(key(x, H - 1)); }
  for (let y = 0; y < H; y++) { walls.add(key(0, y)); walls.add(key(W - 1, y)); }
  for (let y = 0; y < H; y++) { walls.add(key(15, y)); walls.add(key(30, y)); }
  for (let x = 0; x < W; x++) { walls.add(key(x, 8)); walls.add(key(x, 16)); }

  // Doors on the snake path, plus one ledge door that only opens on return.
  const doors = [
    { id: "d12", x: 15, y: 4, open: true },
    { id: "d23", x: 30, y: 4, open: true },
    { id: "d34", x: 37, y: 8, open: true },
    { id: "d45", x: 30, y: 12, open: true },
    { id: "d56", x: 15, y: 12, open: true },
    { id: "d67", x: 7, y: 16, open: true },
    { id: "d78", x: 15, y: 20, open: true },
    { id: "d89", x: 30, y: 20, open: true },
    { id: "ledge", x: 22, y: 8, open: false },
  ];
  for (const d of doors) if (d.open) walls.delete(key(d.x, d.y));

  // Chasm band across Region 4 with one rope bridge.
  const chasm = new Set();
  for (let y = 9; y <= 15; y++) if (y !== 12) chasm.add(key(38, y));
  const bridge = { x: 38, y: 12 };

  // Seeded scatter: pines and boulders that never seal a region.
  const decor = new Map();
  const reserved = new Set([key(2, 2), key(bridge.x, bridge.y),
    key(24, 3), key(41, 3), key(19, 13), key(4, 21), key(36, 14), key(10, 19),
    key(7, 16), key(35, 11), key(22, 20), key(11, 18), key(40, 20)]);
  // Doorways and their mouths stay clear: scatter never seals the snake.
  for (const d of doors) {
    reserved.add(key(d.x, d.y));
    reserved.add(key(d.x + 1, d.y)); reserved.add(key(d.x - 1, d.y));
    reserved.add(key(d.x, d.y + 1)); reserved.add(key(d.x, d.y - 1));
  }
  let placed = 0;
  while (placed < 46) {
    const x = 1 + Math.floor(rng() * (W - 2));
    const y = 1 + Math.floor(rng() * (H - 2));
    const k = key(x, y);
    if (walls.has(k) || chasm.has(k) || reserved.has(k) || decor.has(k)) continue;
    if (x % REGION_W === 0 || y % REGION_H === 0) continue;
    decor.set(k, rng() < 0.62 ? "T" : "o");
    placed++;
  }

  const items = [
    { id: "rope", x: 24, y: 3, taken: false },
    { id: "lantern", x: 41, y: 3, taken: false },
    { id: "spikes", x: 19, y: 13, taken: false },
    { id: "bell", x: 4, y: 21, taken: false },
    { id: "food", x: 36, y: 14, taken: false, amount: 3 },
    { id: "food", x: 10, y: 19, taken: false, amount: 3 },
  ];
  for (const it of items) decor.delete(key(it.x, it.y));

  const state = {
    seed, quest, walls, doors, chasm, bridge, decor, items,
    player: { x: 2, y: 2 },
    start: { x: 2, y: 2 },
    hp: 10, hpMax: 10, food: 8, torches: 3, turns: 0,
    gear: new Set(),
    phase: "out", // out -> back -> won / dead
    clueKnown: false,
    menu: null,
    banner: null,
    log: ["The mountain calls. Follow the snake of nine regions."],
    maw: { x: 7, y: 16, state: "guarding" }, // guarding | dead | asleep | melted | awake
    porter: { x: 35, y: 11, met: false, gone: false },
    lureLocked: false,
    flooded: false,
    relic: { x: 22, y: 20 },
    cairn: { x: 11, y: 18 },
    beast: { x: 40, y: 20, hp: 6, fled: false },
    wolves: [
      { x: 9, y: 11, hp: 4, name: "wolf" },
      { x: 26, y: 21, hp: 4, name: "wolf" },
    ],
    visited: new Set([1]),
    outcome: null,
    cause: null,
  };
  decor.delete(key(state.maw.x, state.maw.y));
  decor.delete(key(state.porter.x, state.porter.y));
  decor.delete(key(state.relic.x, state.relic.y));
  decor.delete(key(state.cairn.x, state.cairn.y));
  decor.delete(key(state.beast.x, state.beast.y));
  return state;
}

function say(state, line) {
  state.log.push(line);
  if (state.log.length > 5) state.log.shift();
}

export function isBlocked(state, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return true;
  if (state.walls.has(key(x, y))) return true;
  if (state.chasm.has(key(x, y))) return true;
  if (state.decor.get(key(x, y)) === "o") return true;
  return false;
}

function enemyAt(state, x, y) {
  for (const w of state.wolves) if (w.hp > 0 && w.x === x && w.y === y) return w;
  if (!state.beast.fled && state.beast.x === x && state.beast.y === y) return state.beast;
  return null;
}

function die(state, cause) {
  state.phase = "dead";
  state.cause = cause;
  state.outcome = "THE MOUNTAIN KEEPS YOU";
  say(state, cause);
}

function hurt(state, amount, cause) {
  state.hp -= amount;
  if (state.hp <= 0) { state.hp = 0; die(state, cause); }
}

function completeQuest(state) {
  state.phase = "back";
  state.banner = "PASS SHIFTS — THE WAY BACK IS NOT THE WAY IN";
  // The return journey: rockfall seals the old door, a ledge opens,
  // fresh wolves hunt, and old bargains come due.
  const old = state.doors.find((d) => d.id === "d45");
  old.open = false; state.walls.add(key(old.x, old.y));
  const ledge = state.doors.find((d) => d.id === "ledge");
  ledge.open = true; state.walls.delete(key(ledge.x, ledge.y));
  state.wolves.push({ x: 36, y: 5, hp: 4, name: "wolf" });
  state.wolves.push({ x: 5, y: 12, hp: 4, name: "wolf" });
  if (state.maw.state === "asleep") {
    state.maw.state = "awake";
    say(state, "The Frost Maw wakes, hungry. It cannot be lured twice.");
  }
  if (state.maw.state === "melted") {
    state.flooded = true;
    say(state, "Meltwater floods the Glass Ice. Every step there costs food.");
  }
  say(state, "Rockfall seals the Chasm Gate door. A ledge opens above the Deep.");
  say(state, "Quest done. Return to the Ember Trailhead, Region 1.");
}

function checkQuestTile(state) {
  const p = state.player;
  if (state.phase !== "out") return;
  if (state.quest.id === "relic" && p.x === state.relic.x && p.y === state.relic.y) {
    say(state, "You lift the Sunstone from the altar. It is warm as bread.");
    completeQuest(state);
  } else if (state.quest.id === "curse" && p.x === state.cairn.x && p.y === state.cairn.y) {
    if (state.gear.has("lantern")) {
      say(state, "Lantern light rings over the cairn. The curse breaks like ice.");
      completeQuest(state);
    } else {
      say(state, "The cairn drinks the dark. You need the Ember Lantern.");
    }
  }
}

function openMawMenu(state) {
  state.menu = {
    kind: "maw",
    title: "THE FROST MAW BLOCKS THE GATE",
    sub: "An ordinary gatekeeper. Every price is printed. Choose one.",
    options: [
      { label: "FIGHT THE MAW", cost: "-2 HP", color: "#b3392b",
        note: "It dies. The gate stays open forever, both ways.",
        locked: false },
      { label: "LURE IT WITH FOOD", cost: "-2 FOOD", color: "#c97b12",
        note: state.lureLocked ? "Locked: you robbed the porter. The mountain remembers."
          : "It sleeps. On your return it wakes, and cannot be lured again.",
        locked: state.lureLocked || state.food < 2 },
      { label: "THAW IT WITH A TORCH", cost: "-1 TORCH", color: "#1d6f8e",
        note: "It melts. Meltwater floods the Glass Ice on your return.",
        locked: state.torches < 1 },
    ],
  };
}

function openPorterMenu(state) {
  state.menu = {
    kind: "porter",
    title: "A STRANDED PORTER, PACK SPLIT OPEN",
    sub: "He knows the pass. His food is spilling into the snow.",
    options: [
      { label: "SHARE YOUR FOOD", cost: "-2 FOOD", color: "#c97b12",
        note: "He tells the TRUE CLUE and gives you +1 torch.",
        locked: state.food < 2 },
      { label: "TAKE HIS FOOD", cost: "+3 FOOD", color: "#b3392b",
        note: "Free food now. But the Maw can never be lured: the mountain remembers.",
        locked: false },
      { label: "LEAVE HIM", cost: "FREE", color: "#5a6b4f",
        note: "Nothing changes. The clue stays hidden.",
        locked: false },
    ],
  };
}

function openBridgeMenu(state) {
  const hasRope = state.gear.has("rope");
  state.menu = {
    kind: "bridge",
    title: "THE CHASM BRIDGE IS OUT",
    sub: "One gap, three prices. Gear changes the menu itself.",
    options: [
      { label: "ROPE + HOOK ACROSS", cost: "FREE", color: "#5a6b4f",
        note: hasRope ? "Your rope makes this gate a doorway." : "Locked: the Rope + Hook waits in Region 2.",
        locked: !hasRope },
      { label: "CLIMB THE CHASM WALL", cost: "-2 HP", color: "#b3392b",
        note: "Sharp stone, sure hands. You cross bleeding.",
        locked: false },
      { label: "TURN BACK", cost: "+TIME", color: "#1d6f8e",
        note: "Hunger keeps counting while you retreat.",
        locked: false },
    ],
  };
}

export function choose(state, index) {
  if (!state.menu) return;
  const menu = state.menu;
  const opt = menu.options[index];
  if (!opt || opt.locked) { say(state, "That price cannot be paid."); return; }
  state.menu = null;
  state.turns++;

  if (menu.kind === "maw") {
    if (index === 0) {
      state.maw.state = "dead";
      hurt(state, 2, "The Frost Maw's last bite was the deepest.");
      say(state, "You kill the Frost Maw. The gate is yours, both ways.");
    } else if (index === 1) {
      state.food -= 2; state.maw.state = "asleep";
      say(state, "The Maw eats, sighs, and sleeps across the gate's edge.");
    } else {
      state.torches -= 1; state.maw.state = "melted";
      say(state, "Torch to ice: the Maw melts into a steaming stream.");
    }
    if (state.phase !== "dead") { state.player.x = state.maw.x; state.player.y = state.maw.y; }
  } else if (menu.kind === "porter") {
    state.porter.met = true; state.porter.gone = true;
    if (index === 0) {
      state.food -= 2; state.torches += 1; state.clueKnown = true;
      say(state, "The porter shares the true clue and a torch.");
    } else if (index === 1) {
      state.food += 3; state.lureLocked = true;
      say(state, "You take his food. Somewhere, ice shifts. The mountain remembers.");
    } else {
      say(state, "You leave the porter to the snow and his own luck.");
    }
  } else if (menu.kind === "bridge") {
    if (index === 0) {
      state.player.x = state.bridge.x; state.player.y = state.bridge.y;
      say(state, "Rope + Hook: you swing the chasm like a doorway.");
    } else if (index === 1) {
      hurt(state, 2, "The chasm wall took more than skin.");
      if (state.phase !== "dead") { state.player.x = state.bridge.x; state.player.y = state.bridge.y; }
      say(state, "You climb across, bleeding but over.");
    } else {
      say(state, "You turn back from the chasm.");
    }
  }
  afterTurn(state);
}

function afterTurn(state) {
  if (state.phase === "dead" || state.phase === "won") return;
  // Hunger clock: printed in the HUD, never a surprise.
  if (state.turns > 0 && state.turns % 25 === 0) {
    if (state.food > 0) { state.food--; say(state, "Hunger: -1 food. The clock is printed, plan for it."); }
    else hurt(state, 1, "Starvation on the pass.");
  }
  // Wolves hunt every second turn.
  if (state.turns % 2 === 0) {
    for (const w of state.wolves) {
      if (w.hp <= 0) continue;
      const dx = Math.sign(state.player.x - w.x);
      const dy = Math.sign(state.player.y - w.y);
      const dist = Math.abs(state.player.x - w.x) + Math.abs(state.player.y - w.y);
      if (dist > 9) continue;
      if (dist === 1) {
        hurt(state, 1, "A wolf finished what the cold began.");
        say(state, "A wolf bites you: -1 HP.");
        continue;
      }
      const tries = Math.abs(state.player.x - w.x) >= Math.abs(state.player.y - w.y)
        ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [mx, my] of tries) {
        const nx = w.x + mx, ny = w.y + my;
        if (!isBlocked(state, nx, ny) && !enemyAt(state, nx, ny) &&
            !(nx === state.player.x && ny === state.player.y)) {
          w.x = nx; w.y = ny; break;
        }
      }
    }
  }
  const region = regionAt(state.player.x, state.player.y);
  state.visited.add(region.n);
  checkQuestTile(state);
  if (state.phase === "back" && state.player.x === state.start.x && state.player.y === state.start.y) {
    state.phase = "won";
    state.outcome = "THE MOUNTAIN LETS YOU GO";
    say(state, "You reach the Ember Trailhead. The pass closes behind you.");
  }
}

export function step(state, dx, dy) {
  if (state.menu || state.phase === "dead" || state.phase === "won") return;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;

  // The Maw is a gate, not a monster: bumping it opens the priced menu.
  if (nx === state.maw.x && ny === state.maw.y &&
      (state.maw.state === "guarding" || state.maw.state === "awake")) {
    if (state.maw.state === "awake") {
      state.menu = {
        kind: "maw", title: "THE FROST MAW, AWAKE AND HUNGRY",
        sub: "It remembers your food. It will not be lured twice.",
        options: [
          { label: "FIGHT THE MAW", cost: "-2 HP", color: "#b3392b",
            note: "It dies. The gate stays open forever.", locked: false },
          { label: "LURE IT WITH FOOD", cost: "-2 FOOD", color: "#c97b12",
            note: "Locked: a lured Maw never sleeps twice.", locked: true },
          { label: "THAW IT WITH A TORCH", cost: "-1 TORCH", color: "#1d6f8e",
            note: "It melts for good this time.", locked: state.torches < 1 },
        ],
      };
    } else openMawMenu(state);
    return;
  }
  if (!state.porter.gone && nx === state.porter.x && ny === state.porter.y) {
    openPorterMenu(state);
    return;
  }
  if (nx === state.bridge.x && ny === state.bridge.y &&
      !(state.player.x === state.bridge.x && state.player.y === state.bridge.y)) {
    // Crossing the gap is a priced decision unless the rope already solved it
    // on the way in; the menu itself shows what gear does to the price.
    openBridgeMenu(state);
    return;
  }

  const foe = enemyAt(state, nx, ny);
  if (foe) {
    state.turns++;
    if (foe === state.beast) {
      const dmg = state.gear.has("bell") ? 3 : 1;
      foe.hp -= dmg;
      say(state, "You strike the Howler for " + dmg + (state.gear.has("bell") ? " (Sun Bell!)" : "") + ".");
      if (foe.hp <= 2 && !foe.fled) {
        foe.fled = true;
        say(state, "The Howler breaks and flees the summit.");
        if (state.quest.id === "beast" && state.phase === "out") completeQuest(state);
      } else if (foe.hp > 2) {
        hurt(state, 2, "The Howler's claws were the last weather you felt.");
        say(state, "The Howler claws you: -2 HP.");
      }
    } else {
      foe.hp -= 2;
      say(state, foe.hp <= 0 ? "The wolf falls." : "You hit the wolf (HP " + foe.hp + ").");
      if (foe.hp > 0) { hurt(state, 1, "A wolf finished what the cold began."); say(state, "It bites back: -1 HP."); }
    }
    afterTurn(state);
    return;
  }

  if (isBlocked(state, nx, ny)) { say(state, "Stone says no."); return; }

  state.turns++;
  state.player.x = nx; state.player.y = ny;

  // Glass ice slides you one extra tile unless your spikes bite.
  const region = regionAt(nx, ny);
  if (region.n === 6 && !state.gear.has("spikes") && !state.flooded) {
    const sx = nx + dx, sy = ny + dy;
    if (!isBlocked(state, sx, sy) && !enemyAt(state, sx, sy)) {
      state.player.x = sx; state.player.y = sy;
      say(state, "Glass ice slides you! Ice Spikes would stop this.");
    }
  }
  if (region.n === 6 && state.flooded && state.turns % 4 === 0 && state.food > 0) {
    state.food--;
    say(state, "Floodwater drags at your pack: -1 food.");
  }

  for (const it of state.items) {
    if (!it.taken && it.x === state.player.x && it.y === state.player.y) {
      it.taken = true;
      if (it.id === "food") { state.food += it.amount; say(state, "Food cache: +" + it.amount + " food."); }
      else {
        state.gear.add(it.id);
        const g = GEAR.find((x) => x.id === it.id);
        say(state, "GEAR: " + g.name + " — " + g.gate + ".");
      }
    }
  }
  afterTurn(state);
}

export function rest(state) {
  if (state.menu || state.phase === "dead" || state.phase === "won") return;
  if (state.food < 1) { say(state, "No food to rest on."); return; }
  state.food--; state.turns++;
  state.hp = Math.min(state.hpMax, state.hp + 2);
  say(state, "You rest by a small fire: -1 food, +2 HP.");
  afterTurn(state);
}
