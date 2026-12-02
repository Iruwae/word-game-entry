// main.js — bootstrap. Creates the state, applies a ?shot= state when one
// is given, renders, and wires the keyboard and on-screen keys.
import { newGameState } from "./game.js";
import { attachInput } from "./input.js";
import { renderInto } from "./render.js";
import { applyShot } from "./shots.js";

const app = document.getElementById("app");
const state = newGameState();

applyShot(state, window.location.search);
renderInto(app, state);
attachInput(app, state);
