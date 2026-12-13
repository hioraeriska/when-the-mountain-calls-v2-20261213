// Boot: read seed/shot from the URL, build the world, draw, take input.
import { newGame } from "./world.js";
import { draw } from "./render.js";
import { attachInput } from "./input.js";
import { stageShot } from "./shots.js";

const params = new URLSearchParams(window.location.search);
const state = newGame(params.get("seed") || "MOUNTAIN-9");
const shot = params.get("shot");
if (shot) stageShot(state, shot);

const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");
function redraw() { draw(ctx, state); }
attachInput(state, redraw);
redraw();
window.__mountainState = state;
