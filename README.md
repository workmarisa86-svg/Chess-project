# Chess Coach ♞

A complete chess game that runs in any browser — no installation, no build step, no frameworks.
Just open `index.html`.

## Features

- **Main menu** (no board): Play, Challenge, Settings, Statistics and Glossary, plus **Resume game**
  when a game is in progress (it survives closing the app). The English/Español switch and the
  light/dark toggle are always in the top bar. A 💡 *Did you know?* fact sits under the buttons.
- **Play**
  - *Vs Friend*: two players on one device, with optional clocks and auto-flip.
  - *Vs Robot → Alone*: choose White, Black or Random and a level (Beginner, Easy, Medium, Hard,
    Impossible) and play with no feedback.
  - *Vs Robot → Coach*: the same, plus a quiet coach. After each of your moves it shows one label —
    **Great**, **Accurate**, **Good** or **Blunder**. After a blunder you can *Take back*, *Show best
    move* or *Keep my move*. The **Best move** button (your turn only) reveals the best move with an
    arrow and a 1–3 sentence explanation from the engine's analysis (what it wins, threatens or
    stops, named with the proper term and a ▼ glossary dropdown), and you choose whether to play it.
- **Board screen**: a large board with Flip, Undo and (in Coach) Best move; a ⋯ menu with New game,
  Offer draw and Resign; the ⌄ chevron returns to the menu (asking to keep the game, resign or
  cancel). Compact player bars with captured pieces and clocks, a collapsible move list, the gold
  highlight of the opponent's last move, legal-move and check highlights, and sounds.
- **Full chess rules**: castling, en passant, promotion, checkmate, stalemate, threefold repetition,
  the fifty-move rule and insufficient material; time-outs (a draw if the opponent can't mate),
  resignation and draws by agreement.
- **Settings**: clock (none, 1+0, 3+2, 5+0, 10+0, 15+10, 30+0 or custom), board colors, coordinates,
  legal-move and last-move highlights, auto-queen, confirm moves on touch screens, auto-flip, sound,
  notation language, interface language, theme, and Reset settings. Everything is saved.
- **Statistics**: results by mode, level and color, the coach's counts (Great, Accurate, Good,
  Blunder, and how often you used Best move) and the challenge statistics. Reset asks for confirmation.
- **Glossary**: every term the coach uses, alphabetical, with explanations and mini-board examples.
- **Levels** (Challenge): a numbered path of about **200,000 puzzles** from the free Lichess puzzle
  database (CC0), like phone puzzle apps: Level 1, 2, 3… each a little harder than the last, never
  repeated. The card shows the level you are on (not how many there are). Difficulty climbs quickly
  at first: Level 1 is rated about 800, Level 10,000 about 1,200, Level 50,000 about 1,700 and Level
  100,000 about 2,100. For the first 100,000 levels the mix is about 45% forced mates in 3 or more
  (other than back-rank mates), 10% back-rank mates (never closer than 7 levels apart: almost half of
  all mates in the database end on the back rank), 25% attacking tactics (sacrifices, deflection,
  decoy, clearance, interference, discovered attacks, double checks, skewers, forks, pins, x-rays,
  in-between moves, quiet moves, zugzwang) and 20% **🛡️ Defend!** puzzles, where you must find the
  only move that holds. Higher up, where the hardest mates run out, tactics and defence take over.
  Trivial "free piece" and one-move puzzles are left out. The opponent's last move is shown in gold,
  then you play; the robot answers until the mate or the win. The level card shows the 🔥 current
  streak (levels solved at the first try, with no hint), the 🏆 best streak and the levels passed. A
  wrong move offers *Try again*, *Hint* and *Show answer*; after the answer you replay the solution
  yourself to pass the level, and the streak starts again. After each puzzle a written explanation in
  English or Spanish names the tactic (with glossary dropdowns) and says, move by move, which piece
  does what, why the defender's moves are forced and what is won, or why the king has no escape. For
  defence puzzles it says what the opponent's last move threatens, what happens if you ignore it, and
  (from a quick engine check) why the tempting alternatives fail. Each puzzle links to its page on
  lichess.org, and its Lichess rating updates your puzzle rating.
- **Famous mates** (Challenge): the named checkmates every player should know. The classic opening
  mates (Fool's, Scholar's, Légal's, Blackburne Shilling) and, for 19 named patterns (smothered,
  back-rank, Anastasia's, Arabian, Boden's, two-bishop, dovetail, hook, Opera, Pillsbury's, Morphy's,
  epaulette, swallow's tail, blind swine, corner, box, triangle, Vuković's, balestra), 40 real Lichess
  puzzles each: forced mates in 2 to 7 moves, shortest and easiest first, with progress per pattern
  and the same move-by-move explanations as Levels. Every mate is taught first: a step-by-step lesson
  (Next/Back through the moves, each explained) with its history (who it is named after, where it comes
  from), then you play it yourself, always as the side that gives mate, with hints, Try again and Show
  answer. The classic opening mates are taught and played from move 1. A banner during each puzzle
  opens the history or the lesson again. Built by `tools/select-famous-mates.py` and
  `tools/build-famous-mates.js` (every line replayed with the app's engine, ending in checkmate).
- **Challenge**: hundreds more puzzles in three categories — *Openings* (traps and punishing real opening
  mistakes), *Endgames* (basic mates, opposition, the rule of the square, pawn breakthroughs, king and pawn
  endings) and *Master games* (positions from famous games such as the Opera Game and the Immortal
  Game) — at five levels from Beginner to Impossible, with solved/total progress. The goal is shown
  above the board ("White to move · Mate in 2"). Play your move; in longer solutions the robot
  replies and you continue. A correct solution shows a short explanation, the theme (with a glossary
  dropdown), a *Did you know?* fact and, for master games, what was actually played. A wrong move
  offers *Try again*, *Hint* (highlights the piece to move) and *Show answer*. Optional timer, *Skip*,
  and random order without repeats until everything is solved. Every category has puzzles at every
  level: when you solve the last puzzle of a level, it says *Level complete* and offers *Next level*
  (the Challenge screen also ticks finished levels ✓ and shows a *Next level* button).
- **More books** in Lessons: *Opening Traps* (12 famous traps, from Fool's Mate to the Lasker Trap,
  most with a *Your turn* punishment) and *Masterpieces* (the Immortal Game, the Evergreen Game,
  Lasker–Thomas and Byrne–Fischer explained move by move, with *Guess the master's move*).
- **Modern notation in the classic books**: every move in *Chess Fundamentals* and *The Blue Book of
  Chess* has been rewritten from the old descriptive notation ("P - K 4", "K's Kt. to B's 3d.") into
  algebraic notation (e4, Nf3), even though the original editions use the old one. Each move was
  replayed on a real board (games from the opening position, examples from their diagram, whose
  positions were transcribed from the book's pictures), so the new moves are exact; about 96% of the
  roughly 15,900 moves are converted, and the few that cannot be placed exactly (mostly misprints in
  the originals) stay as printed. `node tools/books-to-algebraic.js fundamentals|bluebook --report r.txt`
  redoes it from `books/<book>/source/text-descriptive.json` and `books/<book>/diagrams.json`.
- **Classic book reader**: Capablanca's *Chess Fundamentals* (1921, public domain), complete and in its
  original English words, with its 150 diagrams and a guide to the old descriptive notation. Every
  chapter ends with *Hands-on* practice (the matching lessons), and 12 of the book's 14 annotated games
  can be played as *Guess Capablanca's moves*. Imported with `tools/import-fundamentals.py` and
  `tools/convert-descriptive.js`; the book loads only when opened and can be saved for offline reading.
- **More classic books**, complete and in their original words: *The Blue Book of Chess* (1910 edition,
  after Staunton: rudiments, all the main openings of the time and endings, with 30 of its 81 games
  playable as *Guess the winner's moves*) and F. M. Edge's *The Exploits and Triumphs of Paul Morphy*
  (1859). Imported with `tools/import-book.py`; games converted with `tools/convert-descriptive.js bluebook`.
- **Five more lesson books**: *Tactics Patterns* (Greek gift, Arabian and Anastasia's mates, windmill,
  clearance, desperado...), *Endgame Essentials* (key squares, rook pawns, rooks behind passed pawns,
  queen against pawn, bishop and knight mate), *How to Think in a Game*, *Pawn Structures* and
  *Your Opening Repertoire*, each with longer reading pages and hands-on practice.
- **Daily puzzle** (main menu): one puzzle a day matched to your puzzle rating (usually a Lichess
  puzzle near your rating, sometimes an opening, endgame or master-game position), with a 🔥 streak of
  days solved in a row.
- **Ratings**: an estimated game rating (from fair games against the robot in Alone mode; the robot
  levels are rated about 400/800/1200/1600/2000) and a puzzle rating (first try at each puzzle), both
  with Glicko-2, the system Lichess uses. Shown on the menu, in Robot setup and in Statistics.
- **Review missed puzzles** (Challenge): puzzles you got wrong (Levels included) come back until you solve them.
- **Your blunders become puzzles**: when you blunder against the robot (the coach spots it in Learn
  mode; Alone games are checked move by move in the background after the game), that position comes
  back in *Review missed* as "Find a better move than in your game", with what went wrong and the
  better move explained. Any move the engine rates about as good as its best is accepted.
- **Guess the master's move** (Challenge): play through five famous games as the winner and see how
  many of the master's moves you find.
- **Lessons**: a short course in nine chapters (first steps, simple mates, pawn endings, winning won
  games, opening principles, middlegame plans, tactics, rook endings and great games explained),
  22 lessons in English and Spanish. Each lesson is a few steps with a diagram (◀ ▶), then *Your turn*
  on the real board: the lesson's own position, checked by the engine, and Challenge puzzles on the
  same theme. Lessons read ✓ and practiced 🎯 are remembered. The order of topics follows the classic
  path of Capablanca's *Chess Fundamentals* (1921); the text is our own.
- **Analysis board** (inside Challenge): set up any position with a palette of pieces and an eraser,
  by typing (e.g. `Kg1 Rc3 Ph7 kg8`) or with a FEN (Copy/Paste). Clear, Start position, Flip, side to
  move and castling rights. Friendly checks (no pawns on the first/last rank, one king each, kings not
  touching, the side not to move can't be in check). **Best move** runs the engine in a Web Worker
  (progress bar, Cancel) and shows the best move with an arrow, the top three candidates with an
  evaluation, and why the best one works. Play it, keep exploring, Undo, or Edit again.
- **Challenge statistics**: the level reached, levels passed and the Levels streaks; puzzles solved,
  first-try accuracy, current and best streak, and results by category and difficulty, with their own
  Reset (which keeps the level you reached).

## Install it and play offline

When the game is opened from a web address (such as the GitHub Pages link below), it works as an
installable app (a PWA):

- **After the first visit it works with no internet connection** — the app, the computer opponent,
  the coach and the glossary are all stored on the device.
- **Install button** (⬇ in the top bar):
  - *Chrome / Edge (computer or Android)*: opens the browser's install prompt.
  - *iPhone / iPad (Safari)*: shows how to use Share → *Add to Home Screen*.
  - *Safari on Mac*: shows how to use File → *Add to Dock*.
- Once installed it opens in its own window with the Chess Coach icon, like any other app.
- When you publish changes, installed copies download them in the background and show
  **"A new version is available — Reload"**, so players can switch whenever they like. Apps left
  open for a long time also check for updates every hour.

Offline mode and installing need the game to be served from a web address; opening `index.html`
straight from your disk still works for playing, but without those two extras.

### Sharing the domain with other apps

All GitHub Pages sites of one account share a domain (`<user>.github.io`), and with it the
browser's saved data. Chess Coach keeps strictly to its own space:

- the service worker, manifest `id`, `start_url` and `scope` are all limited to `/Chess-project/`
  (written as `./`, which the browser resolves relative to this folder);
- the service worker ignores every request outside `/Chess-project/`;
- saved settings and statistics use keys starting with `chess-coach.` (for example
  `chess-coach.stats`), and offline caches are named `chess-coach-v…`. Only those are ever
  read or deleted. Data saved by older versions under `chesscoach.` is moved over automatically.

If you add more apps on the same domain, give each one its own scope and its own name prefixes
too, and make sure their service workers only delete their own caches.

## Files

```
index.html       page layout
css/style.css    styles (responsive, light/dark)
js/core.js       chess rules, evaluation and search engine (also runs in a Web Worker)
js/i18n.js       interface text in English and Spanish
js/terms.js      glossary terms, openings and opening book
js/facts.js      "Did you know?" facts
js/coach.js      move ratings and best-move explanations
js/levels.js     the Levels path: reads the puzzle files and writes each puzzle's explanation
js/sound.js      board sounds (synthesized, no audio files)
js/app.js        board, controls, game flow, challenge and analysis board
books/bluebook/, books/morphy/  the other classic books (same layout)
books/fundamentals/  Capablanca's book: text.json (chapters), games.json (converted games), img/ (diagrams)
data/lessons.js  the Lessons course (loaded when Lessons opens; cached for offline use)
data/challenges.js  the puzzles (loaded only when Challenge opens; cached for offline use)
data/levels/     the Levels puzzles, 2,000 per file (000.js … 099.js, about 18 MB in all); each file
                 loads only when its levels are reached, and is then kept for offline use
tools/           Node.js scripts that generate and verify the puzzles (not used by the app)
manifest.webmanifest  app name, colors and icons for installing
sw.js            service worker: stores the app for offline use
icons/           app icons
pieces/cburnett/ chess piece images (see credits below)
```

## How the puzzles are made

The puzzles in `data/challenges.js` are generated and checked with the app's own engine by the
scripts in `tools/` (Node.js, not used by the app):

- `node tools/mine-tactics.js <seed> <minutes> <out.jsonl>` plays engine games with human-like
  mistakes and keeps the positions where a decisive tactic appears.
- `node tools/build-challenges.js <mined.jsonl...>` adds opening traps and punished opening
  mistakes, endgames and positions from famous games, verifies everything and writes the data file.

Every stored solution is replayed and must be legal, and at every step the solver's move must be
clearly the best one: a forced mate (and no equally fast alternative), the only move that holds a
draw, or a decisive margin over the second-best move. Positions that fail are discarded. The
explanations are written from the engine's analysis by the coach, in English and Spanish.

### The Levels puzzles (Lichess)

The Levels come from the [Lichess open puzzle database](https://database.lichess.org/#puzzles)
(public domain, CC0):

- `python3 -I tools/select-lichess-puzzles.py lichess_db_puzzle.csv.zst levels.tsv` (needs
  `pip install zstandard`) keeps well-tested puzzles (rating deviation under 90, popularity 85+,
  300+ plays) without the `hangingPiece` or `oneMove` themes, in four groups: mates in 3 or more,
  back-rank mates (found by playing the line out, since Lichess does not tag them all), attacking
  tactics rated 900+ and defence puzzles (`defensiveMove` or `equality`), all with at least two moves
  to find. For each level it aims at a target rating on a curve that rises fast at first
  (`START`, `END`, `EXP` at the top of the script), takes the group furthest behind its share
  (`SHARE`) that has a puzzle close to that rating, keeps back-rank mates apart, and avoids the same
  idea twice in a row.
- `node tools/build-levels.js levels.tsv --check 300 --report sample.txt` replays every line with
  the app's engine (every move legal, every mate puzzle ends in checkmate), searches a random sample
  of 300 with the engine to confirm the first move, drops any that fail, and writes `data/levels/`
  in a compact form (about 18 MB): one line per puzzle with the Lichess id, the position, the moves written
  together, the rating and one-letter theme codes. `--report` writes the explanations of a sample of
  levels to read through.

The explanations are not stored: `js/levels.js` writes them when a puzzle starts, from the Lichess
theme tags, the coach's tactic detection (`Coach.detectTactics` on each of your moves, with the rest
of the solution as the line) and the solution itself (captures, forced replies, the king's blocked
escape squares, the material won).

## Publish it with GitHub Pages

1. Push these files to the repository's default branch (for example `main`), with `index.html` at the root.
2. On GitHub, open the repository → **Settings** → **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Choose the branch (`main`) and the folder **/ (root)**, then click **Save**.
5. Wait a minute or two. The page shows your link, e.g.
   `https://<your-username>.github.io/<repository-name>/`.

Every time you push changes to that branch, the site updates automatically.

## Credits

Levels puzzles: the **[Lichess open database](https://database.lichess.org/)** (lichess.org), released
into the public domain under **CC0**. Each puzzle links to its page on lichess.org.

Chess pieces: the **cburnett** set by
**[Colin M.L. Burnett](https://en.wikipedia.org/wiki/User:Cburnett)**, licensed under the
**GNU GPL v2 or later** (as distributed by [Lichess](https://github.com/lichess-org/lila)).
The two bishops were modified: the cross on the mitre is replaced by the traditional diagonal
slit. The license text and details are in [`pieces/cburnett/`](pieces/cburnett/README.md).
