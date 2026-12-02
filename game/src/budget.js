// budget.js — the letter budget. Every new letter costs its Scrabble value,
// and each climb starts with a fixed budget of 30. A move whose letter costs
// more than the budget left is blocked, never charged.
export const LETTER_VALUES = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};

export const CLIMB_BUDGET = 30;

// Cost of the single letter a climb step introduces.
export function letterCost(letter) {
  return LETTER_VALUES[letter.toUpperCase()] ?? 0;
}

// Cost of moving from `from` to `to` (the one letter that changes), or 0
// when the words do not differ in exactly one position.
export function moveCost(from, to) {
  const a = from.toUpperCase();
  const b = to.toUpperCase();
  if (a.length !== b.length) return 0;
  let pos = -1;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      if (pos !== -1) return 0;
      pos = i;
    }
  }
  return pos === -1 ? 0 : letterCost(b[pos]);
}

// Cost of a whole hidden word (the letters a climb introduces, in order).
export function wordCost(word) {
  let total = 0;
  for (const ch of word.toUpperCase()) total += letterCost(ch);
  return total;
}
