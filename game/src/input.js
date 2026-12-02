// input.js — keyboard and on-screen keyboard. Physical keys: letters type,
// Enter climbs, Backspace erases, H hints, U undoes. On-screen keys do the
// same through data-key / data-action attributes.
import { PUZZLES, startPuzzle, startRandomClimb, submitWord, undoMove, useHint } from "./game.js";
import { renderInto } from "./render.js";

export function attachInput(app, state) {
  const redraw = () => renderInto(app, state);

  function typeLetter(letter) {
    if (state.screen !== "play" || !state.puzzle) return;
    if (state.input.length >= state.puzzle.length) return;
    state.input += letter;
    state.shakeRung = -1;
    redraw();
  }

  function eraseLetter() {
    if (state.screen !== "play") return;
    state.input = state.input.slice(0, -1);
    redraw();
  }

  function climb() {
    if (state.screen !== "play" || !state.input) return;
    submitWord(state, state.input);
    redraw();
  }

  function hint() {
    useHint(state);
    redraw();
  }

  function undo() {
    undoMove(state);
    redraw();
  }

  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      typeLetter(key.toUpperCase());
    } else if (key === "Backspace") {
      event.preventDefault();
      eraseLetter();
    } else if (key === "Enter") {
      climb();
    } else if (key === "h" || key === "H") {
      hint();
    } else if (key === "u" || key === "U") {
      undo();
    }
  });

  app.addEventListener("click", (event) => {
    const keyButton = event.target.closest("[data-key]");
    if (keyButton) {
      typeLetter(keyButton.dataset.key);
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === "enter") climb();
    else if (action === "backspace") eraseLetter();
    else if (action === "hint") hint();
    else if (action === "undo") undo();
    else if (action === "start") {
      const puzzle = PUZZLES.find((p) => p.id === actionButton.dataset.puzzle);
      if (puzzle) {
        startPuzzle(state, puzzle);
        redraw();
      }
    } else if (action === "random") {
      const length = Number(actionButton.dataset.length);
      const ok = startRandomClimb(state, length);
      if (!ok) {
        state.message = "No random climb found — try again.";
        state.messageKind = "bad";
      }
      redraw();
    } else if (action === "next") {
      if (state.randomMode) {
        const ok = startRandomClimb(state, state.puzzle.length);
        if (!ok) state.screen = "howto";
      } else if (state.puzzle) {
        startPuzzle(state, state.puzzle);
      }
      redraw();
    } else if (action === "retry") {
      if (state.puzzle) startPuzzle(state, state.puzzle);
      redraw();
    } else if (action === "quit") {
      state.screen = "howto";
      state.puzzle = null;
      redraw();
    }
  });

  return { redraw, typeLetter, eraseLetter, climb, hint, undo };
}
