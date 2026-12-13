// Keyboard input: arrows / WASD / HJKL move, 1-3 choose, R rest, . wait.
import { step, choose, rest } from "./world.js";

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
};

export function attachInput(state, redraw) {
  window.addEventListener("keydown", (event) => {
    const k = event.key;
    if (state.menu && (k === "1" || k === "2" || k === "3")) {
      choose(state, Number(k) - 1);
    } else if (MOVES[k]) {
      step(state, MOVES[k][0], MOVES[k][1]);
      event.preventDefault();
    } else if (k === "r" || k === "R") {
      rest(state);
    } else if (k === ".") {
      state.turns++;
    } else {
      return;
    }
    redraw();
  });
}
