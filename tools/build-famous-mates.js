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
const START = Core.START_FEN;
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
// Taught and played from move 1: you are always the side that gives mate. When
// that is Black, White's first move is shown before your turn.
const classics = CLASSICS.map(c => {
  const all = SAN(c.line);
  const blackMates = all.length % 2 === 0;
  const pre = blackMates ? all[0] : null, sol = blackMates ? all.slice(1) : all;
  if (!endsInMate(START, all)) throw new Error('not mate: ' + c.id);
  return { id: c.id, n: c.n, f: START, pre, s: sol.join(' '), g: 'm' + Math.ceil(sol.length / 2), en: c.en, es: c.es };
});

// Background for each mate (shown from the banner in Famous mates).
const HISTORY = {
  fools: ["The shortest possible game of chess: Black mates on the second move. It is called Fool's mate because only a careless player can walk into it, by moving the f- and g-pawns that shelter the king. It has appeared in chess books for centuries as the classic warning about king safety.",
    'La partida más corta posible: las negras dan mate en la segunda jugada. Se llama mate del loco porque solo un jugador descuidado cae en él, al mover los peones f y g que protegen al rey. Aparece en los libros de ajedrez desde hace siglos como la advertencia clásica sobre la seguridad del rey.'],
  scholars: ["The best-known beginner's trap: queen and bishop both aim at f7, the only square defended by the king alone, and the queen takes there with mate on move four. Its English name comes from the idea that it is the first trick a young \"scholar\" learns; in Spanish it is the shepherd's mate. Knowing it means you will never fall for it: a knight on f6 is not enough, the queen must be met with Qe7 or g6.",
    'La trampa de principiantes más conocida: la dama y el alfil apuntan a f7, la única casilla defendida solo por el rey, y la dama captura allí con mate en la cuarta jugada. En inglés se llama «mate del estudiante», porque es el primer truco que aprende un joven aficionado. Conocerlo es no caer nunca: un caballo en f6 no basta, hay que responder a la dama con De7 o g6.'],
  legals: ["Named after Sire de Légal (1702–1792), the strongest French player of his day, who held court at the Café de la Régence in Paris and taught the young Philidor. In the famous game attributed to him (Légal–Saint Brie, Paris 1750) he seemed to lose his queen to a pin, but the queen was bait: three minor pieces then mate the king. The lesson: a pin on a knight is only real if the piece behind it is worth more than what you get.",
    'Debe su nombre a Sire de Légal (1702–1792), el mejor jugador francés de su época, que reinaba en el Café de la Régence de París y fue maestro del joven Philidor. En la famosa partida que se le atribuye (Légal–Saint Brie, París 1750) parecía perder la dama por una clavada, pero la dama era un cebo: tres piezas menores dan después mate al rey. La lección: una clavada sobre un caballo solo es real si la pieza de detrás vale más que lo que se gana.'],
  blackburne: ["Named after Joseph Henry Blackburne (1841–1924), one of England's greatest players, said to have won shillings from amateurs in coffee houses with this trap. After 3...Nd4 the e5-pawn looks free, but once White grabs it (and then the f7-pawn), the queen eats g2 and e4, and a knight gives a smothered mate on f3.",
    'Debe su nombre a Joseph Henry Blackburne (1841–1924), uno de los mejores jugadores ingleses, que según se cuenta ganaba chelines (shillings) a los aficionados de los cafés con esta trampa. Tras 3...Cd4 el peón de e5 parece gratis, pero si las blancas lo toman (y después el de f7), la dama come en g2 y e4, y un caballo da un mate de la coz en f3.'],
  smotheredMate: ["The king is surrounded by its own pieces and a single knight gives mate, since a knight's check cannot be blocked. It was already described by Lucena in 1497; the famous version with a queen sacrifice that forces a rook into the king's last escape square is known as Philidor's Legacy.",
    'El rey está rodeado por sus propias piezas y un solo caballo da mate, porque el jaque de caballo no se puede tapar. Ya lo describió Lucena en 1497; la versión famosa, con un sacrificio de dama que obliga a una torre a ocupar la última casilla del rey, se conoce como «la herencia de Philidor».'],
  backRankMate: ["The most common mate in real games: a rook or queen gives check along the back rank while the king is shut in by its own pawns. It is why strong players often make an escape square (luft) with h3 or g3 in time.",
    'El mate más frecuente en partidas reales: una torre o dama da jaque por la última fila mientras el rey está encerrado por sus propios peones. Por eso los jugadores fuertes abren a tiempo una casilla de escape (h3 o g3).'],
  anastasiaMate: ["Named after the novel Anastasia und das Schachspiel (1803) by Wilhelm Heinse, where the pattern appears. A knight takes away the king's escape squares and a rook or queen mates along the edge of the board, often after a queen sacrifice opens the h-file.",
    'Debe su nombre a la novela Anastasia und das Schachspiel (1803) de Wilhelm Heinse, donde aparece. Un caballo quita las casillas de escape al rey y una torre o dama da mate por el borde del tablero, a menudo tras un sacrificio de dama que abre la columna h.'],
  arabianMate: ["One of the oldest known checkmates: it already appears in Arabic manuscripts of shatranj, the ancestor of chess, over a thousand years ago. A rook mates the cornered king from the next square, protected by a knight that also covers the last escape square.",
    'Uno de los mates más antiguos que se conocen: ya aparece en manuscritos árabes de shatranj, el antepasado del ajedrez, hace más de mil años. Una torre da mate al rey arrinconado desde la casilla de al lado, protegida por un caballo que además controla la última casilla de escape.'],
  bodenMate: ["Named after the English player Samuel Boden, who finished a game this way in London in 1853. Two bishops on criss-crossing diagonals mate a king that castled queenside, its escape squares blocked by its own pieces, usually after a queen sacrifice on c3 or c6.",
    'Debe su nombre al jugador inglés Samuel Boden, que terminó así una partida en Londres en 1853. Dos alfiles en diagonales que se cruzan dan mate a un rey enrocado en el flanco de dama, con sus casillas de escape tapadas por sus propias piezas, normalmente tras un sacrificio de dama en c3 o c6.'],
  doubleBishopMate: ["Two bishops on neighbouring diagonals sweep the king's position: one gives check, the other covers the escape squares. A close relative of Boden's mate, it shows how deadly the bishop pair becomes in an open position.",
    'Dos alfiles en diagonales vecinas barren la posición del rey: uno da jaque y el otro controla las casillas de escape. Pariente cercano del mate de Boden, muestra lo letal que es la pareja de alfiles en una posición abierta.'],
  dovetailMate: ["The queen mates the king from a diagonally adjacent square, protected, while the king's two retreat squares behind it are blocked by its own pieces, forming the shape of a dovetail joint.",
    'La dama da mate al rey desde una casilla vecina en diagonal, protegida, mientras las dos casillas de retirada del rey están tapadas por sus propias piezas, formando la figura de una cola de paloma.'],
  hookMate: ["A rook mates next to the king, protected by a knight, which is in turn protected by a pawn: the three pieces form a hook. It often happens near the edge with the enemy king cut off by its own pawn.",
    'Una torre da mate junto al rey, protegida por un caballo, que a su vez está protegido por un peón: las tres piezas forman un gancho. Suele darse cerca del borde, con el rey rival encerrado por su propio peón.'],
  operaMate: ["Named after Paul Morphy's famous game against the Duke of Brunswick and Count Isouard, played in a box at the Paris Opera in 1858. A rook mates on the back rank, protected by a bishop from far away, while the king is blocked by its own pieces.",
    'Debe su nombre a la famosa partida de Paul Morphy contra el duque de Brunswick y el conde Isouard, jugada en un palco de la Ópera de París en 1858. Una torre da mate en la última fila, protegida a distancia por un alfil, mientras el rey está tapado por sus propias piezas.'],
  pillsburysMate: ["Named after the American master Harry Nelson Pillsbury (1872–1906). A rook gives mate on the g-file or back rank while a bishop on the long diagonal covers the king's escape, typically after the king's pawn cover has been broken.",
    'Debe su nombre al maestro estadounidense Harry Nelson Pillsbury (1872–1906). Una torre da mate por la columna g o la última fila mientras un alfil en la gran diagonal cubre la escapada del rey, normalmente después de romper la protección de peones del rey.'],
  morphysMate: ["Named after Paul Morphy (1837–1884). A bishop gives mate on the long diagonal against a cornered king, while a rook cuts it off along the file in front.",
    'Debe su nombre a Paul Morphy (1837–1884). Un alfil da mate por la gran diagonal a un rey arrinconado, mientras una torre le corta el paso por la columna de delante.'],
  epauletteMate: ["The king stands between two of its own pieces, usually rooks, like epaulettes on the shoulders of a uniform. The queen gives check from directly in front and the king cannot step sideways.",
    'El rey está entre dos de sus propias piezas, normalmente torres, como las charreteras en los hombros de un uniforme. La dama da jaque justo delante y el rey no puede apartarse a los lados.'],
  swallowstailMate: ["Also called the guéridon mate. The queen mates from the square in front of the king, protected, while the two diagonal squares behind the king are blocked by its own pieces, like a swallow's forked tail.",
    'También llamado mate del velador (guéridon). La dama da mate desde la casilla de delante del rey, protegida, mientras las dos casillas diagonales detrás del rey están tapadas por sus propias piezas, como la cola de una golondrina.'],
  blindSwineMate: ["Two rooks doubled on the seventh rank are nicknamed \"pigs\" because they devour everything. The name \"blind swine\" is attributed to the master Dawid Janowski: even pigs that only eat along the rank can mate a king in the corner.",
    'Dos torres dobladas en la séptima fila se apodan «cerdos» porque lo devoran todo. El nombre «cerdos ciegos» se atribuye al maestro Dawid Janowski: incluso unos cerdos que solo comen por la fila pueden dar mate a un rey en la esquina.'],
  cornerMate: ["The king is trapped in the corner: a rook or queen checks along the edge while a knight covers the escape square, and the king's own pawn blocks the rest.",
    'El rey queda atrapado en la esquina: una torre o dama da jaque por el borde mientras un caballo controla la casilla de escape, y el propio peón del rey tapa el resto.'],
  killBoxMate: ["A rook gives mate right next to the king, protected diagonally by the queen; together they draw a box around the king that leaves no square free.",
    'Una torre da mate justo al lado del rey, protegida en diagonal por la dama; juntas dibujan una caja alrededor del rey que no deja ninguna casilla libre.'],
  triangleMate: ["Queen and rook form a triangle with the king: the queen gives mate from a protected square while the rook covers the remaining escape squares.",
    'La dama y la torre forman un triángulo con el rey: la dama da mate desde una casilla protegida mientras la torre controla las casillas de escape que quedan.'],
  vukovicMate: ["Named after Vladimir Vuković, whose classic book The Art of Attack in Chess (1965) explained the great mating patterns. A rook mates on the edge, protected by its king or a pawn, while a knight covers the escape squares.",
    'Debe su nombre a Vladimir Vuković, cuyo libro clásico El arte del ataque en ajedrez (1965) explicó los grandes patrones de mate. Una torre da mate en el borde, protegida por su rey o un peón, mientras un caballo controla las casillas de escape.'],
  balestraMate: ["\"Balestra\" is a fencing term for a jump forward followed by a lunge. A bishop gives mate from a distance while the queen, from the side, takes away every escape square.",
    '«Balestra» es un término de esgrima: un salto adelante seguido de un ataque a fondo. Un alfil da mate a distancia mientras la dama, desde un lado, quita todas las casillas de escape.']
};
const history = Object.fromEntries(Object.entries(HISTORY).map(([k, [en, es]]) => [k, { en, es }]));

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
const out = { classics, history, groups: Object.entries(groups).map(([id, list]) => ({ id, rows: list.join('\n') })) };
fs.writeFileSync(path.join(ROOT, 'data', 'famous-mates.js'),
  '/* Challenge > Famous Mates. Puzzles from the Lichess open database (lichess.org, CC0), built by tools/build-famous-mates.js. */\n' +
  'window.FAMOUS_MATES = ' + JSON.stringify(out) + ';\n');
console.log(`${classics.length} classics, ${Object.values(groups).reduce((a, l) => a + l.length, 0)} puzzles in ${Object.keys(groups).length} patterns (${bad} dropped)`);
