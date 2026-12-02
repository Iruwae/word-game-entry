[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Iruwae/word-game-entry/rank.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Iruwae/word-game-entry/reward.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# WORDSPIRE

A word ladder with a secret inside. Climb a tower of words from the bottom
rung to the top: each move changes exactly **one letter** to make a new real
word. Two twists make every climb a puzzle of its own:

1. **The hidden word** — the letters you change on each rung, read bottom to
   top, spell a secret word. Reach the summit to reveal it. A different
   shortest path spells a different word, so the secret is a reason to climb
   again.
2. **The letter budget** — every new letter costs its Scrabble value
   (A/E/I/O/U = 1 … Q/Z = 10). You have 30 for the whole climb; a letter you
   cannot afford is blocked, not charged.

Three hand-designed climbs (Easy 4 letters, Classic 5, Hard 6), each verified
by BFS — the designed path is a shortest path and its changed letters spell a
real hidden word — plus a random-climb mode that deals a fresh tower from the
bundled dictionary. Hints (BFS, one optimal letter), undo, a 3-mistake limit,
stars against par, and a budget bonus round it out.

No network, no assets, no build step: open `game/index.html` in a browser
(or serve `game/`) and play with keyboard or mouse.
