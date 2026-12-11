/*
 * Rewrites every move in the classic books from old descriptive notation
 * ("P - K 4", "Kt x B ch", "K. Kt. to K. B's 3d.") into modern algebraic
 * notation ("e4", "Nxe6+", "Nf3"), by replaying the moves on a real board:
 * a description only becomes algebraic when it matches a legal move in the
 * position it refers to, so the new moves are exact.
 *
 *   node tools/books-to-algebraic.js fundamentals|bluebook [--report out.txt]
 *
 * Reads books/<book>/source/text-descriptive.json (the imported original) and
 * books/<book>/diagrams.json (each diagram's position, transcribed from the
 * book's pictures: "img file": "FEN piece placement"), writes
 * books/<book>/text.json.
 *
 * How the position for each move is found (as a reader would):
 *  - move tables are the main line; a game starts from the opening position,
 *    an example starts from the diagram above it;
 *  - a numbered move ("12. B - Kt 5", "11...", "2. ........ K - B 5") is
 *    looked up at that move number in the lines read so far (a variation
 *    branches off there);
 *  - moves in the running text are side lines: they continue each other
 *    within a paragraph and never change the main line;
 *  - an unnumbered move is tried as the next move, then as an alternative to
 *    the last few moves played.
 * When a description fits several legal moves the engine settles it (the
 * author meant the sensible one). Moves that cannot be placed stay as they
 * are and are listed in the report; books/<book>/notation-fixes.json can name
 * them by hand ("chapter:occurrence": "SAN").
 * Squares and files mentioned in the text ("at K R 6", "the Q B file") are
 * converted too, from the point of view of the side the sentence is about.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./challenge-lib.js');
const D = require('./descriptive-lib.js');
const { Core } = L;

const BOOK = process.argv[2] || 'fundamentals';
const REPORT = (i => (i > 0 ? process.argv[i + 1] : null))(process.argv.indexOf('--report'));
const DIR = path.join(__dirname, '..', 'books', BOOK);
const LONG = BOOK !== 'fundamentals'; // the Blue Book writes moves out in words
const src = JSON.parse(fs.readFileSync(path.join(DIR, 'source', 'text-descriptive.json'), 'utf8'));
const diagrams = fs.existsSync(path.join(DIR, 'diagrams.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'diagrams.json'), 'utf8')) : {};
const fixes = fs.existsSync(path.join(DIR, 'notation-fixes.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'notation-fixes.json'), 'utf8')) : {};
const START = Core.START_FEN;

// ------------------------------------------------------------------ html -> plain text with a map back
const ENT = { nbsp: ' ', times: 'x', mdash: '—', ndash: '–', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' };
function flatten(html) {
  const plain = [], from = [], to = [], events = [];
  let i = 0;
  while (i < html.length) {
    if (html[i] === '<') {
      const j = html.indexOf('>', i);
      const tag = html.slice(i, j + 1);
      const m = /^<\/?([a-z0-9]+)/i.exec(tag);
      const name = m ? m[1].toLowerCase() : '';
      events.push({ at: plain.length, name, close: tag[1] === '/', tag });
      // keep words apart where tags separate them
      if (/^(p|td|tr|br|h\d|div|table|figure|li)$/.test(name)) { plain.push(' '); from.push(i); to.push(i); }
      i = j + 1;
      continue;
    }
    if (html[i] === '&') {
      const m = /^&(#x?[0-9a-f]+|[a-z]+);/i.exec(html.slice(i, i + 10));
      if (m) {
        const e = m[1];
        const ch = e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] || '?');
        plain.push(ch === ' ' ? ' ' : ch); from.push(i); to.push(i + m[0].length);
        i += m[0].length;
        continue;
      }
    }
    const c = html[i];
    plain.push(c === ' ' ? ' ' : c === '×' ? 'x' : c); from.push(i); to.push(i + 1);
    i++;
  }
  return { plain: plain.join(''), from, to, events };
}

// ------------------------------------------------------------------ finding moves in the text
const SP = '[ ]?';
const SQ = `(?:(?:Q|K)(?:${SP}(?:R|Kt|B))?|R|Kt|B)${SP}[1-8]`;
const MOVER = `(?:(?:Q|K)[ ])?(?:(?:R|Kt|B)[ ])?(?:Kt|K|Q|R|B|P)`;
const TGT_PIECE = `(?:(?:Q|K)[ ])?(?:(?:R|Kt|B)[ ])?(?:Kt|K|Q|R|B|P)(?:${SP}\\(${SQ}\\))?`;
const SHORT = new RegExp(
  `(?<![A-Za-z])(?:O${SP}-${SP}O(?:${SP}-${SP}O)?|${MOVER}(?:${SP}\\(${SQ}\\))?${SP}(?:-${SP}${SQ}|[xX]${SP}(?:${SQ}|${TGT_PIECE})))` +
  `(?:${SP}\\((?:Q|R|B|Kt)\\)|${SP}=${SP}(?:Q|R|B|Kt))?(?:[ ](?:dis\\.?[ ]|dbl\\.?[ ])?ch\\b\\.?|[ ]mate\\b|[ ]e\\.[ ]?p\\.)?(?![A-Za-z0-9])`, 'g');
// Blue Book: "K's Kt. to B's 3d.", "Q. takes P. (ch.)", "Castles on K's side", "K. to his 2d"
const W = `(?:Kt|K|Q|R|B|P)(?:\\.|'s)?`;
const LONG_RE = new RegExp(
  `(?<![A-Za-z])(?:Castles(?:[ ]\\(?(?:on[ ])?(?:the[ ])?(?:K|Q)(?:\\.|'s|ing's|ueen's)?[ ]side\\.?\\)?)?|(?:${W}[ ]){0,2}${W}[ ](?:to|takes)[ ](?:his[ ]|her[ ])?(?:${W}[ ]){0,2}` +
  `(?:(?:\\d(?:st|d|nd|rd|th)|sq(?:uare)?)\\.?|${W}(?:[ ]P\\.)?))(?:[ ]?\\((?:ch|check)\\.?\\)|[ ]checks?\\b\\.?|[ ]en[ ]passant)?`, 'g');

function findMoves(plain) {
  const out = [];
  const re = LONG ? LONG_RE : SHORT;
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(plain))) {
    let text = m[0], end = m.index + text.length;
    if (LONG && /^Castles$/.test(text) && plain[end] === '.') { end++; text += '.'; }
    if (LONG && /\.$/.test(text) && !/(?:\d(?:st|d|nd|rd|th)|sq)\.$|\b(?:Kt|K|Q|R|B|P)\.$/.test(text)) { text = text.slice(0, -1); end--; }
    // the move number just before it: "12. ", "2. ........ ", "1... ", "3 "
    const before = plain.slice(Math.max(0, m.index - 24), m.index);
    const nm = /(?:^|[^\d.])(\d{1,3})(\s*\.{2,}\s*|\s*\.\s*\.{2,}\s*|\s*…\s*|\.\s*|\s+)$/.exec(before);
    let num = null, black = null;
    // not the rank at the end of the previous move ("P - K 4 P - K 4")
    const pre = nm ? before.slice(0, before.length - nm[0].length + (nm[0].length - nm[1].length - nm[2].length)) : '';
    if (nm && !/(?:(?:^|[^A-Za-z])(?:Kt|K|Q|R|B|P|ch)|\((?:Q|R|B|Kt)\))\s*$/.test(pre)) { num = +nm[1]; if (/\.\s*\.|…|\.{2,}/.test(nm[2])) black = true; }
    out.push({ start: m.index, end, text, num, black });
  }
  return out;
}

// ------------------------------------------------------------------ positions
const fenOf = (place, turn) => `${place} ${turn} - - 0 1`;
function legalFen(fen) {
  try { const g = new Core.Chess(fen); return g.inCheck(g.turn ^ 8) ? null : g; } catch (e) { return null; }
}
// Lines: lists of positions { fen, ply } (ply null = not yet numbered).
let lineSeq = 0;
const newLine = (hist, kind) => ({ id: ++lineSeq, hist, kind });

// Where each piece started (square -> home square), so "K R" can mean the
// king's rook even after it has crossed to the queen's side. Unknown (null)
// for diagram positions: there the qualifier goes by where the piece stands.
function startOrig() {
  const o = {};
  for (let f = 0; f < 8; f++) for (const r of [0, 1, 6, 7]) o[r * 16 + f] = r * 16 + f;
  return o;
}
function moveOrig(orig, g, m) {
  if (!orig) return null;
  const o = Object.assign({}, orig), from = Core.mFrom(m), to = Core.mTo(m);
  o[to] = o[from]; delete o[from];
  if (Core.mFlags(m) & Core.F_CASTLE) { // the rook jumps over
    const r = to & 0x70, kside = (to & 7) === 6;
    o[r + (kside ? 5 : 3)] = o[r + (kside ? 7 : 0)]; delete o[r + (kside ? 7 : 0)];
  }
  return o;
}
function tryAt(fen, text, orig, strict) {
  const g = new Core.Chess(fen);
  let t = LONG ? D.longStyle(text) : D.norm(text);
  let c = null;
  const q = /^(Q|K) (R|Kt|B)\b/.exec(t);
  if (q && orig) { // "Q R", "K Kt", "K B": the piece that started on that side
    const own = D.candidates(g, t.slice(2)).filter(m => orig[Core.mFrom(m)] !== undefined && ((orig[Core.mFrom(m)] & 7) < 4) === (q[1] === 'Q'));
    if (own.length) c = own;
  }
  if (!c) c = D.candidates(g, t);
  if (!c.length && !strict) c = D.candidates(g, t.replace(/(^|[x-]\s?)(?:[QK]\s)(?=(?:Kt|B|R)\b)/g, '$1'));
  if (!c.length) return null;
  const p = D.pick(g, c);
  if (!p) return null;
  const san = g.san(p.move, g.moves());
  const o2 = moveOrig(orig, g, p.move);
  g.make(p.move);
  return { san, after: g.fen(), guessed: !!p.guessed, orig: o2 };
}
// The same position with the other side to move (a threat: "threatens B - B 5").
function passFen(fen) {
  const f = fen.split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-';
  return f.join(' ');
}

// ------------------------------------------------------------------ one chapter
function convertChapter(ch, ci, stats, report) {
  const { plain, from, to, events } = flatten(ch.html);
  const moves = findMoves(plain);
  const isGame = /^GAME\b/.test(ch.title);

  // ---- pass 1: where each move stands (table cell or running text, diagrams before it)
  const ctx = [];
  // Diagrams printed on a plate and referred to by number in the text ("Diagram 3."):
  // the picture is the one labelled "No. 3."
  const byNo = {};
  for (const m of ch.html.matchAll(/No\.\s*(\d+)\.[\s\S]{0,200}?<img src="[^"]*\/([^"/]+)"/g)) if (diagrams[m[2]]) byNo[m[1]] = diagrams[m[2]];
  const marks = [...plain.matchAll(/Diagram\s+(\d+)\b/g)].filter(m => byNo[m[1]]).map(m => ({ at: m.index, place: byNo[m[1]] }));
  let mk = 0;
  {
    let ev = 0, block = 0, inTable = 0, col = -1, tableNo = -1, depth = 0, row = null;
    const rows = {};
    for (const mv of moves) {
      const diags = [];
      while (ev < events.length && events[ev].at <= mv.start) {
        const e = events[ev++];
        if (/^(p|table|h\d|div|figure)$/.test(e.name) && !e.close && !(e.name === 'p' && inTable)) block++;
        if (e.name === 'table') {
          inTable += e.close ? -1 : 1;
          if (!e.close && depth++ === 0) tableNo++;
          if (e.close) depth--;
        }
        if (e.name === 'tr' && !e.close) { col = -1; row = { cells: 0 }; if (inTable) (rows[tableNo] = rows[tableNo] || []).push(row); }
        if (e.name === 'td' && !e.close) { col++; if (row) row.cells++; }
        if (e.name === 'img') {
          const f = /src="[^"]*\/([^"/]+)"/.exec(e.tag);
          if (f && diagrams[f[1]]) diags.push(diagrams[f[1]]);
        }
      }
      while (mk < marks.length && marks[mk].at <= mv.start) diags.push(marks[mk++].place);
      ctx.push({ mv, table: inTable > 0, col, block, tableNo: inTable > 0 ? tableNo : -1, diags });
    }
    // flush remaining tr/td counts for rows after the last move (not needed)
    for (; ev < events.length; ev++) {
      const e = events[ev];
      if (e.name === 'table') { if (!e.close && depth++ === 0) tableNo++; if (e.close) depth--; }
      if (e.name === 'tr' && !e.close) { row = { cells: 0 }; (rows[tableNo] = rows[tableNo] || []).push(row); }
      if (e.name === 'td' && !e.close && row) row.cells++;
    }
    // Tables that list alternatives ("Black may play— 1. ... 2. ... 3. ..."):
    // one move per row, one cell per row, numbered one after another.
    const byTable = {};
    ctx.forEach(c => { if (c.tableNo >= 0) (byTable[c.tableNo] = byTable[c.tableNo] || []).push(c); });
    for (const [t, list] of Object.entries(byTable)) {
      const rs = (rows[t] || []).filter(r => r.cells);
      const alts = list.length >= 2 && list.every(c => c.mv.num) && rs.every(r => r.cells === 1) &&
        list.every((c, i) => i === 0 || c.mv.num === list[i - 1].mv.num + 1);
      list.forEach(c => { c.alts = alts; });
    }
    for (const c of ctx) {
      // a black move: "2. ........ P - Q 4", or the second column of a move table
      let black = c.mv.black;
      if (black === null && c.table && c.col === 1) black = true;
      if (black === null && c.table && c.col === 0 && !c.alts) black = false;
      c.black = black;
      const n = c.mv.num;
      c.plies = n ? (black === true ? [n * 2 - 1] : black === false ? [n * 2 - 2] : [n * 2 - 2, n * 2 - 1]) : null;
    }
  }

  // ---- pass 2: follow the lines
  let lines = [newLine([{ fen: START, ply: 0, orig: startOrig() }], 'start')];
  let main = lines[0], last = main, blockLine = null, curBlock = -1, altsTable = -1, altsBase = null;
  const repl = [];
  const keep = line => { lines.push(line); if (lines.length > 40) lines.splice(1, 1); };

  // How many of the next main-line moves fit, playing on from a position (to repair misprints).
  function lookahead(k, fen, ply, orig, n) {
    let count = 0;
    for (let j = k + 1; j < ctx.length && count < n; j++) {
      const c = ctx[j];
      if (!c.table || c.alts) continue;
      if (c.plies && !c.plies.includes(ply)) break;
      if (c.black !== null && (fen.split(' ')[1] === 'b') !== c.black) break;
      const r = tryAt(fen, c.mv.text, orig);
      if (!r) break;
      fen = r.after; orig = r.orig; ply++; count++;
    }
    return count;
  }

  ctx.forEach((c, k) => {
    const { mv, table } = c;
    for (const place of c.diags) {
      // the kings are not always told apart in the pictures: try them swapped as well (the swapped root comes second)
      const swapped = place.replace(/[Kk]/g, x => x === 'K' ? 'k' : 'K');
      for (const pl of swapped === place ? [place] : [swapped, place]) {
        const root = newLine([{ fen: pl, ply: null, diagram: true }], 'diagram');
        keep(root);
        if (!isGame) { main = root; last = root; }
      }
    }
    if (c.block !== curBlock) { curBlock = c.block; blockLine = null; }
    const key = `${ci}:${k + 1}`;
    const black = c.black, plies = c.plies;
    if (fixes[key]) { stats.ok++; repl.push({ start: mv.start, end: mv.end, text: fixes[key] }); return; }

    // In a list of alternatives every move answers the same position.
    if (c.alts) {
      if (altsTable !== c.tableNo) { altsTable = c.tableNo; altsBase = { line: last, idx: last.hist.length - 1 }; }
      const e = altsBase.line.hist[altsBase.idx];
      const r = e.diagram ? null : tryAt(e.fen, mv.text, e.orig);
      if (r) {
        stats.ok++;
        repl.push({ start: mv.start, end: mv.end, text: r.san });
        keep(newLine(altsBase.line.hist.slice(0, altsBase.idx + 1).concat([{ fen: r.after, ply: e.ply === null ? null : e.ply + 1, orig: r.orig }]), 'side'));
        return;
      }
    }

    const tries = [];
    const seen = new Set();
    const add = (line, idx) => {
      const id = line.id + ':' + idx;
      if (idx < 0 || idx >= line.hist.length || seen.has(id)) return;
      seen.add(id);
      tries.push({ line, idx });
    };
    const ordered = [blockLine, main, last].concat(lines.slice().reverse()).filter(Boolean);
    const okPly = (e, ply) => e.ply === null || e.ply === ply;
    if (blockLine) {
      const end = blockLine.hist.length - 1;
      if (!plies || plies.some(p => okPly(blockLine.hist[end], p))) add(blockLine, end);
    }
    if (plies) {
      for (const line of ordered) line.hist.forEach((e, i) => { if (plies.some(p => e.ply === p)) add(line, i); });
      for (const line of ordered) if (line.hist[0].ply === null) add(line, 0);
    } else {
      for (const line of [main, last]) add(line, line.hist.length - 1);
      for (let back = 1; back <= 6; back++) for (const line of [main, last]) add(line, line.hist.length - 1 - back);
      if (!table) for (const line of ordered) add(line, line.hist.length - 1);
    }
    if (process.env.DEBUG === key) console.log(key, mv, plies, tries.map(t => [t.line.kind, t.idx, t.line.hist[t.idx].ply, t.line.hist[t.idx].fen]));
    let done = null;
    for (const t of tries) {
      const e = t.line.hist[t.idx];
      const sides = e.diagram ? (black === true ? ['b'] : black === false ? ['w'] : ['w', 'b']) : [null];
      for (const sd of sides) {
        const fen = sd ? fenOf(e.fen, sd) : e.fen;
        if (sd && !legalFen(fen)) continue;
        if (black !== null && ((sd || fen.split(' ')[1]) === 'b') !== black) continue;
        const r = tryAt(fen, mv.text, e.orig);
        if (r) { done = { ...r, t, fen, sd }; break; }
      }
      if (done) break;
    }
    // a threat in the notes: the side that just moved, moving again
    if (!done && !plies && !table) {
      for (const line of [blockLine, main, last].filter(Boolean)) {
        const e = line.hist[line.hist.length - 1];
        if (e.diagram) continue;
        const fen = passFen(e.fen);
        if (!legalFen(fen)) continue;
        const r = tryAt(fen, mv.text, e.orig);
        if (r) { done = { ...r, t: { line, idx: line.hist.length - 1 }, fen, pass: true }; break; }
      }
    }
    // a misprint in a game score: the legal move that lets the next moves go on
    if (!done && table && !c.alts) {
      const e = main.hist[main.hist.length - 1];
      const ply = e.ply;
      if (!e.diagram && (!plies || plies.includes(ply)) && (black === null || (e.fen.split(' ')[1] === 'b') === black)) {
        const g = new Core.Chess(e.fen);
        const scored = g.moves().map(m => {
          const gg = new Core.Chess(e.fen);
          const san = gg.san(m, gg.moves());
          const o2 = moveOrig(e.orig, gg, m);
          gg.make(m);
          return { san, after: gg.fen(), orig: o2, score: lookahead(k, gg.fen(), ply + 1, o2, 8) };
        }).sort((a, b) => b.score - a.score);
        // the repair must look like what is printed: the same kind of piece (or castling), and
        // the same target square when the print names one
        const t = LONG ? D.longStyle(mv.text) : D.norm(mv.text);
        const castle = /^O\s?-\s?O/.test(t);
        const pm = /^(?:[QK] )?(?:(?:R|Kt|B) )?(Kt|K|Q|R|B|P)\b/.exec(t);
        const letter = pm ? { Kt: 'N', K: 'K', Q: 'Q', R: 'R', B: 'B', P: '' }[pm[1]] : null;
        const like = x => castle ? /^O-O/.test(x.san) : letter !== null && (letter ? x.san[0] === letter : /^[a-h]/.test(x.san));
        for (const x of scored) if (!like(x)) x.score = -1;
        scored.sort((a, b) => b.score - a.score);
        if (scored.length && scored[0].score >= 5 && (scored.length === 1 || scored[1].score < scored[0].score)) {
          done = { ...scored[0], t: { line: main, idx: main.hist.length - 1 }, fen: e.fen, corrected: true };
          stats.corrected++;
          report.push(`${key}  CORRECTED ${ch.title} :: "${mv.text}" -> ${scored[0].san} (the next ${scored[0].score} moves fit)`);
        }
      }
    }
    if (!done && black !== null) {
      // the printed move translated as it stands (it names its piece and square exactly)
      const t = (LONG ? D.longStyle(mv.text) : D.norm(mv.text)).replace(/\s*(ch|dis ch|mate)$/i, '');
      const m = /^(?:[QK] )?(?:(?:R|Kt|B) )?(Kt|K|Q|R|B|P) - ([QK])(?: (R|Kt|B))? ([1-8])(?: \(?(Q|R|B|Kt)\)?)?$/.exec(t);
      if (m && !(m[1] === 'P' && false)) {
        const file = 'abcdefgh'[D.FILE[m[3] ? m[2] + m[3] : m[2]]];
        const rank = black ? 9 - +m[4] : +m[4];
        const letter = { Kt: 'N', K: 'K', Q: 'Q', R: 'R', B: 'B', P: '' }[m[1]];
        const promo = m[5] ? '=' + ({ Kt: 'N', Q: 'Q', R: 'R', B: 'B' }[m[5]]) : '';
        stats.direct++;
        report.push(`${key}  DIRECT ${ch.title} :: "${mv.text}" -> ${letter}${file}${rank}${promo}`);
        repl.push({ start: mv.start, end: mv.end, text: `${letter}${file}${rank}${promo}` });
        return;
      }
    }
    if (!done) {
      stats.failed++;
      report.push(`${key}  ${ch.title} :: "${mv.text}"${mv.num ? ` (no. ${mv.num}${black ? '...' : ''})` : ''}  …${plain.slice(Math.max(0, mv.start - 70), mv.start).replace(/\s+/g, ' ')}[[${mv.text}]]${plain.slice(mv.end, mv.end + 40).replace(/\s+/g, ' ')}`);
      return;
    }
    stats.ok++;
    if (done.guessed) stats.guessed++;
    if (process.env.TRACE && key.startsWith(process.env.TRACE + ':')) console.log(key, mv.text, '->', done.san, 'line', done.t.line.id, done.t.line.kind, 'idx', done.t.idx, 'ply', done.t.line.hist[done.t.idx].ply, 'main', main.id, main.hist.length);
    repl.push({ start: mv.start, end: mv.end, text: done.san });
    // the line this move belongs to
    const { line, idx } = done.t;
    const base = line.hist.slice(0, idx + 1).map(x => ({ ...x }));
    if (done.sd) { // a diagram: now its side to move and numbering are known
      const ply = plies ? (done.sd === 'b' ? Math.max(...plies.filter(p => p % 2 === 1).concat([1])) : Math.max(...plies.filter(p => p % 2 === 0).concat([0]))) : (done.sd === 'b' ? 1 : 0);
      base[base.length - 1] = { fen: done.fen, ply, orig: null };
    } else if (base[base.length - 1].ply === null) {
      base[base.length - 1].ply = plies ? plies[0] : 0;
    }
    const lastPly = base[base.length - 1].ply;
    const next = { fen: done.after, ply: lastPly === null ? null : lastPly + (done.pass ? 2 : 1), orig: done.orig };
    if (done.pass) { // a threat is a side line of its own
      const tl = newLine(base.concat([next]), 'side');
      keep(tl); blockLine = tl; last = tl;
      return;
    }
    let target;
    if (line === blockLine && idx === line.hist.length - 1) { line.hist.push(next); target = line; }
    else if (table && line === main && idx === line.hist.length - 1) { line.hist.push(next); target = line; }
    else { target = newLine(base.concat([next]), table ? 'main' : 'side'); keep(target); }
    if (table) main = target;
    blockLine = table ? null : target;
    last = target;
    c.san = done.san;
  });
  // apply the replacements to the html (back to front)
  let html = ch.html;
  for (const r of repl.sort((a, b) => b.start - a.start)) html = html.slice(0, from[r.start]) + r.text + html.slice(to[r.end - 1]);
  if (LONG) html = html.replace(/\b(O-O(?:-O)?)\.(?=[\s<])/g, '$1'); // "Castles." kept its abbreviation point
  return { html, ctx };
}

const stats = { ok: 0, failed: 0, guessed: 0, corrected: 0, direct: 0 };
const report = [];
const out = JSON.parse(JSON.stringify(src));
src.chapters.forEach((ch, ci) => {
  const r = convertChapter(ch, ci, stats, report);
  out.chapters[ci].html = r.html;
});
fs.writeFileSync(path.join(DIR, 'text.json'), JSON.stringify(out));
console.log(`${BOOK}: ${stats.ok} moves converted (${stats.guessed} ties settled by the engine, ${stats.corrected} misprints repaired, ${stats.direct} written directly from the print), ${stats.failed} left as they were`);
if (REPORT) fs.writeFileSync(REPORT, report.join('\n') + '\n');
