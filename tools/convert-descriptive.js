/*
 * Converts the game scores of "Chess Fundamentals" Part II from descriptive
 * notation (P - K 4, Kt x B ch) to moves the app can play, by matching each
 * description against the legal moves. A game is kept only if every move
 * matches exactly one legal move. Writes books/fundamentals/games.json.
 * Usage: node tools/convert-descriptive.js [book]
 *   fundamentals (default): the games of Part II, one per chapter
 *   bluebook: every "Game" inside each chapter, written in the older long style
 *             ("K. Kt. to K. B's 3d.", "Q. takes P.", "Castles on K's side")
 */
'use strict';
const fs = require('fs');
const L = require('./challenge-lib.js');
const { Core } = L;
const BOOK = process.argv[2] || 'fundamentals';
const book = JSON.parse(fs.readFileSync(`books/${BOOK}/text.json`, 'utf8'));

const { longStyle, norm, candidates, pick } = require('./descriptive-lib.js');

// Each game: its title, the chapter it is in, and its move-table rows.
const sources = [];
if (BOOK === 'fundamentals') {
  book.chapters.forEach((ch, idx) => {
    if (ch.part !== 'PART II') return;
    const players = /White:\s*([^<]*?)\s+Black:\s*([^<]*?)\.?\s*<\/p>/.exec(ch.html.replace(/&nbsp;/g, ' '));
    sources.push({ idx, title: ch.title, html: ch.html, white: players ? players[1].trim() : '', black: players ? players[2].trim() : '' });
  });
} else {
  book.chapters.forEach((ch, idx) => {
    const parts = ch.html.split(/(?=<p[^>]*>\s*<span[^>]*>Game<\/span>)/);
    for (const part of parts.slice(1)) {
      const head = /<p[^>]*>\s*<span[^>]*>Game<\/span>\s*([^<]*)/.exec(part);
      const title = ('Game ' + (head ? head[1] : '')).replace(/&mdash;/g, ' — ').replace(/\s+/g, ' ').trim();
      sources.push({ idx, title, html: part.split(/<h2/)[0], white: '', black: '' });
    }
  });
}
const out = [];
for (const src of sources) {
  const ch = src;
  const rows = [...ch.html.matchAll(/<tr>(.*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(c => norm(c[1])));
  const g = new Core.Chess();
  const sans = [];
  let ok = true, why = '', guessed = 0;
  for (const r of rows) {
    const mm = /^(\d+)\.\s*(.*)$/.exec(r[0] || '');
    if (!mm) continue;
    const num = +mm[1];
    const blackTxt = (r[1] || '').replace(/^\d+\.\s*/, '');
    const plies = [[mm[2], 0], [blackTxt, 1]];
    for (let [txt, side] of plies) {
      if (BOOK !== 'fundamentals') txt = longStyle(txt);
      if (!txt || /^\.+$/.test(txt.replace(/\s/g, ''))) continue;
      if (/resigns|drawn|wins|mate$/i.test(txt) && !/ - | x |O-O/.test(txt)) continue;
      const expectPly = (num - 1) * 2 + side;
      if (expectPly !== sans.length) { ok = false; why = `numbering at ${num}${side ? '...' : '.'} (${sans.length})`; break; }
      let c = candidates(g, txt);
      // "Q B x B": qualifiers name where a piece started, not where it is; if nothing fits, drop them
      if (!c.length) c = candidates(g, txt.replace(/(^|[x-]\s?)(?:[QK]\s)(?=(?:Kt|B|R)\b)/g, '$1'));
      const p = pick(g, c);
      if (!p) { ok = false; why = `${num}${side ? '...' : '.'} "${txt}" -> ${c.length} candidates`; break; }
      if (p.guessed) guessed++;
      sans.push(g.san(p.move, g.moves()));
      g.make(p.move);
    }
    if (!ok) break;
  }
  if (process.env.VERBOSE || BOOK === 'fundamentals') console.log((ok ? 'OK  ' : 'FAIL'), ch.title.slice(0, 60), sans.length, 'plies', ok ? `(${guessed} ties settled by the engine)` : why);
  if (ok && sans.length > 10) out.push({ idx: ch.idx, title: ch.title, white: ch.white, black: ch.black, moves: sans.join(' ') });
}
console.log(out.length, 'of', sources.length, 'games converted');
fs.writeFileSync(`books/${BOOK}/games.json`, JSON.stringify(out));
