// game.js — the state machine: screens, moves, mistakes, budget, score.
// Pure logic; rendering lives in render.js and keys in input.js.
import { CLIMB_BUDGET, letterCost, moveCost, wordCost } from "./budget.js";
import {
  bfsPath,
  changedLetters,
  generateRandomClimb,
  hintStep,
  isDictionaryWord,
  isLegalClimb,
  shortestDistance,
  singleChangePosition,
  validateClimbPath,
} from "./ladder.js";

// Three hand-designed climbs. Each was verified by BFS before shipping:
// the designed path is a shortest path (moves == par) and the letters each
// rung introduces spell the hidden word, bottom to top.
export const PUZZLES = [
  {
    id: "easy",
    name: "Easy",
    length: 4,
    start: "BOLD",
    target: "HEAL",
    par: 4,
    hidden: "HEAL",
    path: ["BOLD", "HOLD", "HELD", "HEAD", "HEAL"],
    blurb: "Short words, gentle climb.",
  },
  {
    id: "classic",
    name: "Classic",
    length: 5,
    start: "BLACK",
    target: "STING",
    par: 5,
    hidden: "STING",
    path: ["BLACK", "SLACK", "STACK", "STICK", "STINK", "STING"],
    blurb: "The everyday climb.",
  },
  {
    id: "hard",
    name: "Hard",
    length: 6,
    start: "BATTLE",
    target: "NETTLE",
    par: 4,
    hidden: "OMEN",
    path: ["BATTLE", "BOTTLE", "MOTTLE", "METTLE", "NETTLE"],
    blurb: "Long words, few footholds.",
  },
];

export const MAX_MISTAKES = 3;

export function verifyPuzzles() {
  return PUZZLES.map((p) => {
    const pathOk = validateClimbPath(p.path);
    const par = shortestDistance(p.start, p.target);
    const hidden = changedLetters(p.path);
    const cost = wordCost(hidden);
    return {
      id: p.id,
      pathOk,
      par,
      parMatches: par === p.par,
      hidden,
      hiddenMatches: hidden === p.hidden,
      cost,
      withinBudget: cost <= CLIMB_BUDGET,
    };
  });
}

export function newGameState() {
  return {
    screen: "howto", // howto | play | win | fail
    puzzle: null,
    rungs: [], // words climbed so far, start first
    mistakes: 0,
    budgetLeft: CLIMB_BUDGET,
    message: "",
    messageKind: "info", // info | good | bad
    input: "",
    shakeRung: -1,
    stars: 0,
    score: 0,
    scoreLines: [],
    hintUsed: 0,
    randomMode: false,
    secretSpelled: "",
    secretFound: false,
  };
}

export function startPuzzle(state, puzzle, randomMode = false) {
  state.screen = "play";
  state.puzzle = puzzle;
  state.rungs = [puzzle.start];
  state.mistakes = 0;
  state.budgetLeft = CLIMB_BUDGET;
  state.message = `Climb from ${puzzle.start} to ${puzzle.target}. One letter at a time!`;
  state.messageKind = "info";
  state.input = "";
  state.shakeRung = -1;
  state.stars = 0;
  state.score = 0;
  state.scoreLines = [];
  state.hintUsed = 0;
  state.randomMode = randomMode;
  return state;
}

export function startRandomClimb(state, length) {
  const steps = length === 4 ? 4 : length === 5 ? 5 : 4;
  const climb = generateRandomClimb(length, steps);
  if (climb === null) return null;
  const puzzle = {
    id: `random-${length}`,
    name: "Random",
    length,
    start: climb.start,
    target: climb.target,
    par: climb.par,
    hidden: climb.hidden,
    path: climb.path,
    blurb: "A fresh climb, dealt by the tower.",
  };
  return startPuzzle(state, puzzle, true);
}

function finishClimb(state) {
  const moves = state.rungs.length - 1;
  const par = state.puzzle.par;
  const stars = moves <= par ? 3 : moves === par + 1 ? 2 : 1;
  const budgetBonus = state.budgetLeft * 5;
  const cleanBonus = state.mistakes === 0 ? 25 : 0;
  state.stars = stars;
  state.score = stars * 100 + budgetBonus + cleanBonus;
  state.scoreLines = [
    `Moves ${moves} vs par ${par} — ${stars} star${stars === 1 ? "" : "s"}`,
    `Budget left ${state.budgetLeft} — bonus +${budgetBonus}`,
    state.mistakes === 0 ? "No mistakes — bonus +25" : `${state.mistakes} mistake${state.mistakes === 1 ? "" : "s"} — no clean bonus`,
    `${state.hintUsed} hint${state.hintUsed === 1 ? "" : "s"} used`,
  ];
  // The secret is what the player's own rungs spelled, not the designed
  // path: another shortest path can spell a different word.
  const spelled = changedLetters(state.rungs);
  state.secretSpelled = spelled;
  state.secretFound = state.puzzle.hidden !== null && spelled === state.puzzle.hidden;
  state.screen = "win";
  state.message = state.secretFound
    ? `Summit! You spelled the secret word: ${spelled}.`
    : `Summit! Your rungs spelled ${spelled}.`;
  state.messageKind = "good";
  return state;
}

// One submitted word. Returns the (mutated) state.
export function submitWord(state, rawWord) {
  if (state.screen !== "play" || !state.puzzle) return state;
  const word = rawWord.toUpperCase().trim();
  const current = state.rungs[state.rungs.length - 1];
  const len = state.puzzle.length;
  state.shakeRung = -1;

  if (word.length !== len) {
    state.mistakes += 1;
    state.message = `That is ${word.length} letter${word.length === 1 ? "" : "s"} — this climb uses ${len}.`;
    state.messageKind = "bad";
    state.shakeRung = state.rungs.length - 1;
    return checkMistakes(state);
  }
  if (word === current) {
    state.message = "That is the rung you are standing on — change one letter.";
    state.messageKind = "bad";
    state.shakeRung = state.rungs.length - 1;
    state.mistakes += 1;
    return checkMistakes(state);
  }
  if (!isDictionaryWord(word)) {
    state.mistakes += 1;
    state.message = `"${word}" is not in the tower dictionary — try a real word.`;
    state.messageKind = "bad";
    state.shakeRung = state.rungs.length - 1;
    return checkMistakes(state);
  }
  const pos = singleChangePosition(current, word);
  if (pos === -1) {
    state.mistakes += 1;
    state.message = `"${word}" changes more than one letter — change exactly one.`;
    state.messageKind = "bad";
    state.shakeRung = state.rungs.length - 1;
    return checkMistakes(state);
  }
  const cost = letterCost(word[pos]);
  if (cost > state.budgetLeft) {
    state.message = `That letter costs ${cost} — over budget (${state.budgetLeft} left).`;
    state.messageKind = "bad";
    state.shakeRung = state.rungs.length - 1;
    return state; // blocked, not a mistake
  }
  state.budgetLeft -= cost;
  state.rungs.push(word);
  state.input = "";
  if (word === state.puzzle.target) {
    return finishClimb(state);
  }
  const left = shortestDistance(word, state.puzzle.target);
  state.message = `"${word}" climbs! Letter ${word[pos]} cost ${cost} — ${left} rung${left === 1 ? "" : "s"} to the top.`;
  state.messageKind = "good";
  return state;
}

function checkMistakes(state) {
  if (state.mistakes >= MAX_MISTAKES) {
    state.screen = "fail";
    state.message = `Three mistakes — the climb ends here. ${state.puzzle.start} to ${state.puzzle.target} waits for a retry.`;
    state.messageKind = "bad";
  }
  return state;
}

// Remove the last rung (never the start rung) and refund its letter cost.
export function undoMove(state) {
  if (state.screen !== "play" || state.rungs.length <= 1) return state;
  const removed = state.rungs.pop();
  const below = state.rungs[state.rungs.length - 1];
  state.budgetLeft += moveCost(below, removed);
  state.input = "";
  state.message = `"${removed}" stepped back down — ${state.budgetLeft} budget left.`;
  state.messageKind = "info";
  state.shakeRung = -1;
  return state;
}

// BFS hint: reveal one optimal next letter and pre-fill it in the input.
export function useHint(state) {
  if (state.screen !== "play" || !state.puzzle) return state;
  const current = state.rungs[state.rungs.length - 1];
  const hint = hintStep(current, state.puzzle.target);
  if (hint === null) {
    state.message = "No hint — you are already at the top, or stuck.";
    state.messageKind = "bad";
    return state;
  }
  state.hintUsed += 1;
  const filled = current.slice(0, hint.position) + hint.letter + current.slice(hint.position + 1);
  state.input = filled;
  state.message = `Hint: change letter ${hint.position + 1} to ${hint.letter} — press Enter to climb.`;
  state.messageKind = "info";
  return state;
}

// Letters the player has revealed so far, bottom to top, as a string.
// Built from the player's own rungs, so a different shortest path spells
// a different word. Unclimbed rungs show as dots.
export function revealedSecret(state) {
  if (!state.puzzle) return "";
  const spelled = changedLetters(state.rungs);
  const total = Math.max(state.puzzle.par, spelled.length);
  let out = spelled;
  while (out.length < total) out += "·";
  return out;
}

export function optimalPath(state) {
  if (!state.puzzle) return null;
  return bfsPath(state.rungs[state.rungs.length - 1], state.puzzle.target);
}

export { isLegalClimb };
