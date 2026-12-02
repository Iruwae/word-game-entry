// ladder.js — word-ladder math: neighbours, BFS shortest paths, validation,
// hints, and random climb generation. Neighbours are recomputed on the spot
// by one-letter substitution; no edges are ever stored.
import { WORD_SET, wordsOfLength } from "./words.js";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// All dictionary words one letter away from `word` (same length).
export function ladderNeighbors(word, wordSet = WORD_SET) {
  const upper = word.toUpperCase();
  const found = [];
  for (let pos = 0; pos < upper.length; pos++) {
    for (const letter of ALPHABET) {
      if (letter === upper[pos]) continue;
      const next = upper.slice(0, pos) + letter + upper.slice(pos + 1);
      if (wordSet.has(next.toLowerCase())) found.push(next);
    }
  }
  return found;
}

// Shortest path (list of words, start first) or null when unreachable.
export function bfsPath(start, target, wordSet = WORD_SET) {
  const s = start.toUpperCase();
  const t = target.toUpperCase();
  if (s === t) return [s];
  const cameFrom = new Map([[s, null]]);
  const queue = [s];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const next of ladderNeighbors(cur, wordSet)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, cur);
      if (next === t) {
        const path = [t];
        let node = cur;
        while (node !== null) {
          path.unshift(node);
          node = cameFrom.get(node);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

// Number of rungs on the shortest climb, or -1 when unreachable.
export function shortestDistance(start, target, wordSet = WORD_SET) {
  const path = bfsPath(start, target, wordSet);
  return path === null ? -1 : path.length - 1;
}

export function isDictionaryWord(word, wordSet = WORD_SET) {
  return typeof word === "string" && wordSet.has(word.toLowerCase());
}

// Every rung of a path is a dictionary word and each step changes exactly
// one letter. Used to verify a curated climb before it ships.
export function validateClimbPath(path, wordSet = WORD_SET) {
  if (!Array.isArray(path) || path.length < 2) return false;
  for (let i = 0; i < path.length; i++) {
    if (!isDictionaryWord(path[i], wordSet)) return false;
    if (i > 0 && singleChangePosition(path[i - 1], path[i]) === -1) return false;
  }
  return true;
}

// Position where two same-length words differ, or -1 unless they differ
// in exactly one position.
export function singleChangePosition(a, b) {
  if (a.length !== b.length) return -1;
  let pos = -1;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      if (pos !== -1) return -1;
      pos = i;
    }
  }
  return pos;
}

export function isLegalClimb(from, to) {
  return singleChangePosition(from.toUpperCase(), to.toUpperCase()) !== -1;
}

// One optimal next rung from `current` toward `target`, or null.
export function hintStep(current, target, wordSet = WORD_SET) {
  const path = bfsPath(current, target, wordSet);
  if (path === null || path.length < 2) return null;
  const next = path[1];
  const pos = singleChangePosition(current.toUpperCase(), next);
  return { word: next, position: pos, letter: next[pos] };
}

// The letters introduced on each rung of a path, bottom to top.
export function changedLetters(path) {
  const letters = [];
  for (let i = 1; i < path.length; i++) {
    const pos = singleChangePosition(path[i - 1], path[i]);
    letters.push(path[i][pos]);
  }
  return letters.join("");
}

// A random climb: pick a random start, then walk a random trie-pruned path
// whose changed letters spell a real word of the same length as the climb.
// Returns { start, target, path, hidden, par } or a plain BFS fallback
// (hidden null) when no secret-word path turns up in time.
export function generateRandomClimb(length, steps, tries = 60) {
  const words = wordsOfLength(length);
  const hiddenWords = wordsOfLength(steps);
  const trie = {};
  for (const w of hiddenWords) {
    let node = trie;
    for (const ch of w.toUpperCase()) node = node[ch] ??= {};
    node.$ = true;
  }
  const shuffled = [...words].sort(() => Math.random() - 0.5);
  for (const startWord of shuffled.slice(0, tries)) {
    const start = startWord.toUpperCase();
    const used = new Set();
    const path = [start];
    const changed = [];
    let found = null;
    const walk = (cur, node) => {
      if (found) return;
      if (path.length - 1 === steps) {
        if (node.$) found = { path: [...path], hidden: changed.join("") };
        return;
      }
      const positions = [...Array(length).keys()].sort(() => Math.random() - 0.5);
      for (const pos of positions) {
        if (used.has(pos)) continue;
        const letters = [...ALPHABET].sort(() => Math.random() - 0.5);
        for (const letter of letters) {
          if (letter === cur[pos]) continue;
          const next = cur.slice(0, pos) + letter + cur.slice(pos + 1);
          if (!WORD_SET.has(next.toLowerCase())) continue;
          const child = node[letter];
          if (!child) continue;
          used.add(pos);
          path.push(next);
          changed.push(letter);
          walk(next, child);
          changed.pop();
          path.pop();
          used.delete(pos);
          if (found) return;
        }
      }
    };
    walk(start, trie);
    if (found) {
      return {
        start,
        target: found.path[found.path.length - 1],
        path: found.path,
        hidden: found.hidden,
        par: steps,
      };
    }
  }
  // Fallback: any reachable pair at exactly `steps` rungs, no secret word.
  for (const startWord of shuffled.slice(0, 40)) {
    const start = startWord.toUpperCase();
    const seen = new Map([[start, [start]]]);
    const queue = [start];
    for (let head = 0; head < queue.length; head++) {
      const cur = queue[head];
      const curPath = seen.get(cur);
      if (curPath.length - 1 === steps) {
        return { start, target: cur, path: curPath, hidden: null, par: steps };
      }
      if (curPath.length - 1 >= steps) continue;
      for (const next of ladderNeighbors(cur)) {
        if (!seen.has(next)) {
          seen.set(next, [...curPath, next]);
          queue.push(next);
        }
      }
    }
  }
  return null;
}
