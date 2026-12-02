// render.js — DOM rendering. One render(state) call rebuilds #app from the
// state machine; clicks are handled by delegation in main.js.
import { CLIMB_BUDGET } from "./budget.js";
import { PUZZLES, revealedSecret } from "./game.js";
import { singleChangePosition } from "./ladder.js";

const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

function esc(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// One row of letter tiles. `goldPos` marks the changed letter; `ghost`
// renders empty slots; `dim` renders the not-yet-reached summit.
function tileRow(word, { goldPos = -1, ghost = false, dim = false, current = false } = {}) {
  const letters = ghost ? Array(word).fill("") : [...word];
  const tiles = letters
    .map((ch, i) => {
      const cls = ["tile"];
      if (ghost) cls.push("ghost");
      if (dim) cls.push("dim");
      if (i === goldPos) cls.push("gold");
      if (current) cls.push("current");
      return `<span class="${cls.join(" ")}">${esc(ch)}</span>`;
    })
    .join("");
  return `<div class="row${current ? " row-current" : ""}">${tiles}</div>`;
}

function towerHtml(state) {
  const p = state.puzzle;
  const rows = [];
  // Summit: the target word, dimmed until the player stands on it.
  const reached = state.rungs[state.rungs.length - 1] === p.target;
  rows.push(
    `<div class="summit-row"><span class="summit-label">SUMMIT</span>${tileRow(p.target, { dim: !reached })}</div>`
  );
  // Climbed rungs, newest just under the summit, start at the bottom.
  const climbed = [...state.rungs].reverse();
  climbed.forEach((word, revIdx) => {
    const idx = state.rungs.length - 1 - revIdx;
    const prev = idx > 0 ? state.rungs[idx - 1] : null;
    const goldPos = prev === null ? -1 : singleChangePosition(prev, word);
    const isCurrent = idx === state.rungs.length - 1 && state.screen === "play";
    const shake = state.shakeRung === idx ? " shake" : "";
    rows.push(
      `<div class="tower-row${shake}">${tileRow(word, { goldPos, current: isCurrent })}</div>`
    );
  });
  // Empty slots up to par, so the tower keeps its height.
  const remaining = p.par - (state.rungs.length - 1);
  for (let i = 0; i < remaining; i++) {
    rows.push(`<div class="tower-row">${tileRow(p.length, { ghost: true })}</div>`);
  }
  // Start label under the bottom rung.
  rows.push(`<div class="start-label">START · ${esc(p.start)}</div>`);
  return `<div class="tower">${rows.join("")}</div>`;
}

function keyboardHtml() {
  const rows = KEY_ROWS.map((letters) => {
    const keys = [...letters]
      .map((ch) => `<button class="key" data-key="${ch}" type="button">${ch}</button>`)
      .join("");
    return `<div class="key-row">${keys}</div>`;
  }).join("");
  return `<div class="keyboard">${rows}
    <div class="key-row">
      <button class="key wide" data-action="enter" type="button">ENTER ⏎</button>
      <button class="key wide" data-action="backspace" type="button">⌫ ERASE</button>
      <button class="key wide" data-action="hint" type="button">H · HINT</button>
      <button class="key wide" data-action="undo" type="button">U · UNDO</button>
    </div></div>`;
}

function playHtml(state) {
  const p = state.puzzle;
  const moves = state.rungs.length - 1;
  const budgetPct = Math.max(0, Math.round((state.budgetLeft / CLIMB_BUDGET) * 100));
  const mistakes = [0, 1, 2]
    .map((i) => `<span class="mistake${i < state.mistakes ? " spent" : ""}">${i < state.mistakes ? "✕" : "·"}</span>`)
    .join("");
  const secret = revealedSecret(state);
  const inputTiles = [...Array(p.length).keys()]
    .map((i) => {
      const ch = state.input[i] ?? "";
      return `<span class="tile${ch ? "" : " empty"}">${esc(ch)}</span>`;
    })
    .join("");
  return `<header class="play-head">
    <div class="brand">WORDSPIRE</div>
    <div class="hud">
      <span class="hud-item">PAR <b>${p.par}</b></span>
      <span class="hud-item">MOVES <b>${moves}</b></span>
      <span class="hud-item">MISTAKES ${mistakes}</span>
    </div>
  </header>
  <div class="climb-line">${esc(p.start)} → ${esc(p.target)} · ${esc(p.name)} climb${state.randomMode ? " · random" : ""}</div>
  <div class="play-main">
    <div class="tower-wrap">${towerHtml(state)}
      <div class="secret-strip"><span class="secret-label">SECRET</span><span class="secret-letters">${esc(secret)}</span></div>
    </div>
    <div class="side">
      <div class="budget-box">
        <div class="budget-head"><span>LETTER BUDGET</span><b>${state.budgetLeft} / ${CLIMB_BUDGET}</b></div>
        <div class="budget-bar"><div class="budget-fill" style="width:${budgetPct}%"></div></div>
        <p class="budget-note">Every new letter costs its Scrabble value.<br>A · E · I · O · U = 1 &nbsp;·&nbsp; Q · Z = 10</p>
      </div>
      <div class="input-box">
        <div class="input-label">YOUR NEXT RUNG</div>
        <div class="row input-tiles">${inputTiles}</div>
        <div class="message ${state.messageKind}">${esc(state.message)}</div>
      </div>
      ${keyboardHtml()}
      <div class="play-actions">
        <button class="btn ghost" data-action="quit" type="button">Change climb</button>
      </div>
    </div>
  </div>`;
}

function howtoHtml() {
  const cards = PUZZLES.map((p) => `
    <div class="card">
      <div class="card-name">${esc(p.name)}</div>
      <div class="card-route">${esc(p.start)} → ${esc(p.target)}</div>
      <div class="card-meta">${p.length} letters · par ${p.par}</div>
      <div class="card-blurb">${esc(p.blurb)}</div>
      <button class="btn" data-action="start" data-puzzle="${p.id}" type="button">Start climb</button>
    </div>`).join("");
  return `<div class="howto">
    <h1 class="title">WORDSPIRE</h1>
    <p class="tagline">A word ladder with a secret inside.</p>
    <div class="rules">
      <div class="rule"><span class="rule-num">1</span><p><b>Climb the tower.</b> Change exactly <b>one letter</b> to make a new real word, from the bottom rung to the top.</p></div>
      <div class="rule"><span class="rule-num">2</span><p><b>Spell the secret.</b> The letters you change, read bottom to top, spell a <b>hidden word</b> — revealed at the summit.</p></div>
      <div class="rule"><span class="rule-num">3</span><p><b>Mind the budget.</b> Every new letter costs its Scrabble value. You have <b>30</b> for the whole climb.</p></div>
    </div>
    <p class="controls">Type letters · <b>Enter</b> to climb · <b>Backspace</b> to erase · <b>H</b> hint · <b>U</b> undo · 3 mistakes ends the climb</p>
    <div class="cards">${cards}</div>
    <div class="random-row"><span>Or roll a fresh tower:</span>
      <button class="btn ghost" data-action="random" data-length="4" type="button">Random 4</button>
      <button class="btn ghost" data-action="random" data-length="5" type="button">Random 5</button>
      <button class="btn ghost" data-action="random" data-length="6" type="button">Random 6</button>
    </div>
  </div>`;
}

function winHtml(state) {
  const p = state.puzzle;
  const stars = "★".repeat(state.stars) + "☆".repeat(3 - state.stars);
  const secretBlock = state.secretFound
    ? `<div class="secret-big">${esc(state.secretSpelled)}</div><p class="secret-found">SECRET WORD FOUND — the letters you changed spelled it!</p>`
    : `<div class="secret-big">${esc(state.secretSpelled)}</div><p class="secret-missed">Your rungs spelled <b>${esc(state.secretSpelled)}</b>${p.hidden ? ` — the tower hid <b>${esc(p.hidden)}</b>. Climb the secret path next time!` : ""}</p>`;
  return `<div class="end">
    <h1 class="title small">SUMMIT!</h1>
    <p class="tagline">${esc(p.start)} → ${esc(p.target)} · ${esc(p.name)} climb</p>
    ${secretBlock}
    <div class="stars">${stars}</div>
    <ul class="score-lines">${state.scoreLines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
    <div class="score-total">SCORE <b>${state.score}</b></div>
    <div class="end-actions">
      <button class="btn" data-action="next" type="button">Next climb</button>
      <button class="btn ghost" data-action="quit" type="button">Choose difficulty</button>
    </div>
  </div>`;
}

function failHtml(state) {
  const p = state.puzzle;
  return `<div class="end">
    <h1 class="title small">THE CLIMB ENDS</h1>
    <p class="tagline">${esc(p.start)} → ${esc(p.target)} · ${esc(p.name)} climb</p>
    <p class="fail-note">${esc(state.message)}</p>
    <p class="fail-note">You reached rung ${state.rungs.length - 1} of ${p.par}.</p>
    <div class="end-actions">
      <button class="btn" data-action="retry" type="button">Retry this climb</button>
      <button class="btn ghost" data-action="quit" type="button">Choose difficulty</button>
    </div>
  </div>`;
}

export function render(state) {
  if (state.screen === "howto") return howtoHtml();
  if (state.screen === "play") return playHtml(state);
  if (state.screen === "win") return winHtml(state);
  return failHtml(state);
}

export function renderInto(app, state) {
  app.innerHTML = render(state);
}
