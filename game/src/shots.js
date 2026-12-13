// Deterministic screenshot staging. Each shot plays the real rules forward
// with a BFS autopilot through step()/choose() — never hand-composed state.
import { W, H, isBlocked, step, choose } from "./world.js";

function pathTo(state, tx, ty) {
  const start = state.player.x + "," + state.player.y;
  const prev = new Map([[start, null]]);
  const queue = [[state.player.x, state.player.y]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      const k = nx + "," + ny;
      if (prev.has(k) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const passable = !isBlocked(state, nx, ny) ||
        (nx === tx && ny === ty) ||
        (nx === state.bridge.x && ny === state.bridge.y) ||
        (nx === state.maw.x && ny === state.maw.y) ||
        (!state.porter.gone && nx === state.porter.x && ny === state.porter.y);
      if (!passable) continue;
      prev.set(k, [x, y]);
      queue.push([nx, ny]);
    }
  }
  const target = tx + "," + ty;
  if (!prev.has(target)) return null;
  const path = [];
  let cur = [tx, ty];
  while (cur && !(cur[0] === state.player.x && cur[1] === state.player.y)) {
    path.unshift(cur);
    cur = prev.get(cur[0] + "," + cur[1]);
  }
  return path;
}

// Walk to a tile, resolving any menu that opens with the given choices
// (menu kind -> option index). Enemies on the path get bumped through.
export function goTo(state, tx, ty, choices, guard) {
  let steps = 0;
  while (!(state.player.x === tx && state.player.y === ty)) {
    if (state.menu) {
      const pick = choices[state.menu.kind];
      if (pick === undefined) return false;
      choose(state, pick);
      continue;
    }
    if (state.phase === "dead" || state.phase === "won") return state.phase === "won";
    const path = pathTo(state, tx, ty);
    if (!path || !path.length) return false;
    const [nx, ny] = path[0];
    const before = state.player.x + "," + state.player.y;
    step(state, nx - state.player.x, ny - state.player.y);
    if (!state.menu && state.player.x + "," + state.player.y === before &&
        !(nx === tx && ny === ty)) {
      // Blocked by an enemy or ice slide: step again toward the target.
      step(state, Math.sign(tx - state.player.x), 0);
      if (state.player.x + "," + state.player.y === before) {
        step(state, 0, Math.sign(ty - state.player.y));
      }
    }
    if (++steps > (guard || 600)) return false;
  }
  return true;
}

function itemAt(state, id) {
  return state.items.find((it) => it.id === id);
}

export function stageShot(state, shot) {
  // Shared opening: rope, porter (share food -> true clue), lantern, bridge.
  const opening = () => {
    const rope = itemAt(state, "rope");
    goTo(state, rope.x, rope.y, {});
    goTo(state, 35, 12, {}); // beside the porter, bridge in view
  };
  const toMaw = () => {
    opening();
    goTo(state, state.porter.x, state.porter.y, {}); // porter menu opens
    choose(state, 0); // share food: true clue + torch
    const lantern = itemAt(state, "lantern");
    // Lantern is back in Region 3; fetch it before the chasm crossing.
    goTo(state, lantern.x, lantern.y, { bridge: 0 });
    goTo(state, 22, 12, { bridge: 0 }); // cross chasm, through the Deep
    const spikes = itemAt(state, "spikes");
    goTo(state, spikes.x, spikes.y, { bridge: 0 });
    goTo(state, 7, 13, { bridge: 0 }); // Glass Ice, above the Maw gate
    step(state, 0, 1); step(state, 0, 1); step(state, 0, 1); // bump the Maw
  };

  if (shot === "porter") {
    opening();
    goTo(state, state.porter.x, state.porter.y, {}); // menu open for the shot
  } else if (shot === "cover") {
    toMaw(); // Maw menu open, gear chips full of rope/lantern/spikes
  } else if (shot === "return") {
    toMaw();
    choose(state, 1); // lure the Maw: it will wake on the return
    goTo(state, 4, 21, {}); // Sun Bell
    if (state.quest.id === "relic") goTo(state, state.relic.x, state.relic.y, {});
    else if (state.quest.id === "curse") goTo(state, state.cairn.x, state.cairn.y, {});
    else goTo(state, 39, 20, {});
    // Head home as far as Bell Hollow: banner up, Maw awake at its gate,
    // rockfall and the new ledge both visible on the full map.
    goTo(state, 11, 19, { bridge: 0 });
  } else if (shot === "end") {
    toMaw();
    choose(state, 0); // fight: gate open both ways
    goTo(state, 4, 21, {});
    if (state.quest.id === "relic") goTo(state, state.relic.x, state.relic.y, {});
    else if (state.quest.id === "curse") goTo(state, state.cairn.x, state.cairn.y, {});
    else {
      goTo(state, 39, 20, {});
      for (let i = 0; i < 6 && state.phase === "out"; i++) step(state, 1, 0);
    }
    goTo(state, state.start.x, state.start.y, { bridge: 0, maw: 0 }, 900);
  }
  return state;
}
