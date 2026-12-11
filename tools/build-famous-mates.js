/*
 * Build data/famous-mates.js for Challenge > Famous Mates: the Lichess puzzles
 * chosen by tools/select-famous-mates.py (each a forced mate in 2-7 that ends
 * in a named pattern), plus the classic opening mates everyone should know.
 * Every line is replayed with the app's engine and must end in checkmate.
 *   node tools/build-famous-mates.js famous.tsv
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(['core', 'i18n', 'terms', 'coach', 'levels'].map(f => fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8')).join('\n') + ';this.Core=Core;this.Levels=Levels;', ctx);
const { Core, Levels } = ctx;
const P = ' pnbrqk';
const uci = m => Core.sqName(Core.mFrom(m)) + Core.sqName(Core.mTo(m)) + (Core.mPromo(m) ? P[Core.mPromo(m)] : '');
const fromUci = (g, u) => g.moves().find(m => uci(m) === u) || 0;
function endsInMate(fen, ucis) {
  const g = new Core.Chess(fen);
  for (const u of ucis) { const m = fromUci(g, u); if (!m) return false; g.make(m); }
  const st = g.status();
  return st.over && st.reason === 'checkmate';
}

// The classic named mates (lines from the starting position; the solver plays the side that mates).
const SAN = (sans) => { const g = new Core.Chess(); const out = []; for (const s of sans.split(' ')) { const m = g.moveFromSan(s); if (!m) throw new Error(s); out.push(uci(m)); g.make(m); } return out; };
const CLASSICS = [
  { id: 'fools', n: { en: "Fool's mate", es: 'Mate del loco' }, line: 'f3 e5 g4 Qh4#', from: 1,
    en: "The fastest mate in chess: after {{f3}} and {{g4}}, White has opened the diagonal e1–h4, and {{Qh4#}} is checkmate. The king cannot move, and nothing can block or take the queen. Lesson: don't weaken the squares around your king in the opening.",
    es: 'El mate más rápido del ajedrez: tras {{f3}} y {{g4}}, las blancas han abierto la diagonal e1–h4, y {{Qh4#}} es jaque mate. El rey no puede moverse y nada puede tapar ni capturar la dama. Lección: no debilites las casillas de tu rey en la apertura.' },
  { id: 'scholars', n: { en: "Scholar's mate", es: 'Mate del pastor' }, line: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', from: 0,
    en: "The queen and the bishop on c4 both aim at f7, the weakest square in Black's camp, defended only by the king. {{Qxf7#}} is checkmate. Black should have defended with {{Qe7}} or {{g6}} instead of {{Nf6}}.",
    es: 'La dama y el alfil de c4 apuntan a f7, la casilla más débil del campo negro, defendida solo por el rey. {{Qxf7#}} es jaque mate. Las negras debían defender con {{Qe7}} o {{g6}} en lugar de {{Nf6}}.' },
  { id: 'legals', n: { en: "Légal's mate", es: 'Mate de Légal' }, line: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', from: 9,
    en: "Black has just taken the queen ({{Bxd1}}), but it was a trap: {{Bxf7+}} drives the king to e7 (its only square, since the knight on e5 covers d7), and {{Nd5#}} is checkmate by three minor pieces. The pinned knight on f3 was never really pinned.",
    es: 'Las negras acaban de capturar la dama ({{Bxd1}}), pero era una trampa: {{Bxf7+}} obliga al rey a ir a e7 (su única casilla, porque el caballo de e5 controla d7), y {{Nd5#}} es jaque mate con tres piezas menores. El caballo de f3 nunca estuvo clavado de verdad.' },
  { id: 'blackburne', n: { en: 'Blackburne Shilling mate', es: 'Mate de Blackburne Shilling' }, line: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#', from: 8,
    en: "White took the bait twice ({{Nxe5}}, {{Nxf7}}). Now {{Qxg2}} attacks the rook, {{Qxe4+}} drives the bishop to e2, and {{Nf3#}} is a smothered mate: the king on e1 is boxed in by its own pieces.",
    es: 'Las blancas mordieron el anzuelo dos veces ({{Nxe5}}, {{Nxf7}}). Ahora {{Qxg2}} ataca la torre, {{Qxe4+}} obliga al alfil a ir a e2, y {{Nf3#}} es un mate de la coz: el rey de e1 queda encerrado por sus propias piezas.' }
];
const classics = CLASSICS.map(c => {
  const all = SAN(c.line);
  const g = new Core.Chess();
  for (let i = 0; i < c.from; i++) g.make(fromUci(g, all[i]));
  const f = g.fen(), rest = all.slice(c.from);
  let pre = null, sol = rest;
  if (c.from > 0) { pre = rest[0]; sol = rest.slice(1); } // the opponent's last move is shown first
  const fen = c.from > 0 ? (() => { const h = new Core.Chess(); for (let i = 0; i < c.from - 1; i++) h.make(fromUci(h, all[i])); return h.fen(); })() : f;
  if (c.from > 0) { pre = all[c.from - 1]; sol = all.slice(c.from); }
  if (!endsInMate(fen, (pre ? [pre] : []).concat(sol))) throw new Error('not mate: ' + c.id);
  return { id: c.id, n: c.n, f: fen, pre, s: sol.join(' '), g: 'm' + Math.ceil(sol.length / 2), en: c.en, es: c.es };
});

const rows = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean);
const groups = {};
let bad = 0;
for (const r of rows) {
  const [pat, id, fen, moves, rating, themes] = r.split('\t');
  if (!endsInMate(fen, moves.split(' '))) { bad++; continue; }
  const f = fen.split(' ');
  const mv = moves.split(' ').map(u => u.length === 5 ? u.slice(0, 4) + u[4].toUpperCase() : u).join('');
  (groups[pat] = groups[pat] || []).push([id, f[0], f[1], f[2], f[3], mv, rating, Levels.encodeThemes(themes.split(' '))].join(' '));
}
const out = { classics, groups: Object.entries(groups).map(([id, list]) => ({ id, rows: list.join('\n') })) };
fs.writeFileSync(path.join(ROOT, 'data', 'famous-mates.js'),
  '/* Challenge > Famous Mates. Puzzles from the Lichess open database (lichess.org, CC0), built by tools/build-famous-mates.js. */\n' +
  'window.FAMOUS_MATES = ' + JSON.stringify(out) + ';\n');
console.log(`${classics.length} classics, ${Object.values(groups).reduce((a, l) => a + l.length, 0)} puzzles in ${Object.keys(groups).length} patterns (${bad} dropped)`);
