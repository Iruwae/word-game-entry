// shots.js — deterministic states for screenshots. Read ?shot= from the URL:
//   howto — the title / how-to screen
//   play  — mid-climb: two rungs climbed, a third word typed, feedback showing
//   win   — the summit screen with the secret word revealed
// Anything else starts the plain how-to screen. These states use the same
// state machine and rendering as real play, so a screenshot is a real game.
import { PUZZLES, startPuzzle, submitWord } from "./game.js";

export function applyShot(state, search) {
  const params = new URLSearchParams(search);
  const shot = params.get("shot");
  if (shot === "play") {
    const puzzle = PUZZLES.find((p) => p.id === "classic");
    startPuzzle(state, puzzle);
    submitWord(state, "SLACK");
    submitWord(state, "STACK");
    state.input = "STICK";
    state.message = "Two rungs up! STICK is the next foothold — press Enter to climb.";
    state.messageKind = "good";
    return "play";
  }
  if (shot === "win") {
    const puzzle = PUZZLES.find((p) => p.id === "easy");
    startPuzzle(state, puzzle);
    submitWord(state, "HOLD");
    submitWord(state, "HELD");
    submitWord(state, "HEAD");
    submitWord(state, "HEAL");
    return "win";
  }
  if (shot === "fail") {
    const puzzle = PUZZLES.find((p) => p.id === "classic");
    startPuzzle(state, puzzle);
    submitWord(state, "ZZZZZ");
    submitWord(state, "STACKS");
    submitWord(state, "SLATE");
    return "fail";
  }
  return "howto";
}
