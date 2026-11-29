#!/usr/bin/env python3
"""
Pick the Levels puzzles from the Lichess open puzzle database (CC0).

  curl -LO https://database.lichess.org/lichess_db_puzzle.csv.zst
  pip install zstandard
  python3 -I tools/select-lichess-puzzles.py lichess_db_puzzle.csv.zst out.tsv

Writes one line per chosen puzzle, ordered by difficulty (Level 1 first):
  id <TAB> fen <TAB> moves <TAB> rating <TAB> themes
tools/build-levels.js then checks every line with the app's engine and
writes the compact chunks in data/levels/.
"""
import collections, csv, io, random, sys

TOTAL = 200_000
# The mix of puzzles. Almost half of all mates in 3+ end with a rook or queen
# mating on the back rank: they get repetitive, so they are kept to about one
# level in ten, never close together. One level in five is a defence puzzle
# (find the only move that holds), to train seeing the opponent's threats.
SHARE = {'mate': 0.45, 'back': 0.10, 'tactic': 0.25, 'defense': 0.20}
BACK_RANK_GAP = 7
TACTIC_MIN = 900   # attacking tactics: at least this Lichess rating
# Difficulty curve: the Lichess rating aimed at for level n (0-based) rises
# quickly at first and then more slowly: START + (END - START) * (n / TOTAL) ** EXP.
START, END, EXP = 800, 2550, 0.5
MATE_TAGS = {'mateIn3', 'mateIn4', 'mateIn5'}
BANNED = {'hangingPiece', 'oneMove', 'mateIn1', 'mateIn2'}
TACTIC_TAGS = {'sacrifice', 'deflection', 'attraction', 'clearance', 'interference', 'discoveredAttack',
               'doubleCheck', 'skewer', 'fork', 'pin', 'xRayAttack', 'intermezzo', 'quietMove', 'zugzwang',
               'capturingDefender', 'trappedPiece', 'exposedKing', 'promotion', 'underPromotion',
               'advancedPawn', 'attackingF2F7', 'discoveredCheck', 'enPassant'}
DEFENSE_TAGS = {'defensiveMove', 'equality'}


ORDER = ['doubleCheck', 'discoveredCheck', 'discoveredAttack', 'skewer', 'fork', 'pin', 'deflection', 'attraction',
         'clearance', 'interference', 'xRayAttack', 'intermezzo', 'capturingDefender', 'trappedPiece', 'quietMove',
         'zugzwang', 'promotion', 'sacrifice']


def final_mate_on_back_rank(fen, moves):
    """Play the moves on a simple board: does a rook or queen give the final
    mate along the mated king's own back rank? (Lichess does not tag every one.)"""
    board = {}
    for r, row in enumerate(fen.split()[0].split('/')):
        f = 0
        for ch in row:
            if ch.isdigit():
                f += int(ch)
            else:
                board[(f, 7 - r)] = ch
                f += 1
    sq = lambda u: ('abcdefgh'.index(u[0]), int(u[1]) - 1)
    piece = None
    for u in moves:
        a, b = sq(u[:2]), sq(u[2:4])
        piece = board.pop(a)
        if piece in 'Kk' and abs(a[0] - b[0]) == 2:  # castling: move the rook too
            rf, rt = (7, 5) if b[0] == 6 else (0, 3)
            board[(rt, a[1])] = board.pop((rf, a[1]))
        if piece in 'Pp' and a[0] != b[0] and b not in board:  # en passant
            board.pop((b[0], a[1]), None)
        if len(u) == 5:
            piece = u[4].upper() if piece.isupper() else u[4]
        board[b] = piece
    king = 'k' if piece.isupper() else 'K'
    ks = next((s for s, ch in board.items() if ch == king), None)
    home = 7 if king == 'k' else 0
    return ks is not None and ks[1] == home and b[1] == home and piece.upper() in 'RQ'


def kind(rec):
    if rec[5]:
        return 'backRank'
    tags = rec[4].split()
    if DEFENSE_TAGS & set(tags) and 'mate' not in tags:
        return 'defense'
    for t in tags:
        if t.endswith('Mate'):
            return t
    for t in ORDER:
        if t in tags:
            return t
    return 'mate' if 'mate' in tags else 'other'


def spread(lst, window=60):
    """Avoid runs of the same idea (e.g. many back-rank mates in a row):
    take the next puzzle whose kind differs from the last two, looking only a
    few places ahead so the difficulty still rises steadily."""
    out = []
    pending = collections.deque(lst)
    last_br = -BACK_RANK_GAP
    while pending:
        recent = [kind(x) for x in out[-2:]]
        pick = 0
        for j in range(min(window, len(pending))):
            k = kind(pending[j])
            if k not in recent and (k != 'backRank' or len(out) - last_br >= BACK_RANK_GAP):
                pick = j
                break
        if kind(pending[pick]) == 'backRank':
            last_br = len(out)
        pending.rotate(-pick)
        out.append(pending.popleft())
        pending.rotate(pick)
    return out


def main(src, dst):
    import zstandard
    pools = {k: [] for k in SHARE}
    with open(src, 'rb') as fh:
        reader = csv.reader(io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(fh), encoding='utf-8'))
        header = next(reader)
        col = {k: i for i, k in enumerate(header)}
        for row in reader:
            try:
                rating = int(row[col['Rating']]); rd = int(row[col['RatingDeviation']])
                pop = int(row[col['Popularity']]); plays = int(row[col['NbPlays']])
            except ValueError:
                continue
            if rd >= 90 or pop < 85 or plays < 300:
                continue
            themes = row[col['Themes']].split()
            ts = set(themes)
            if ts & BANNED:
                continue
            moves = row[col['Moves']].split()
            solver = len(moves) // 2  # moves[0] is the opponent's move
            rec = (row[col['PuzzleId']], row[col['FEN']], ' '.join(moves), rating, ' '.join(themes), False)
            if ts & MATE_TAGS and 'mate' in ts:
                if solver >= 3:
                    br = 'backRankMate' in ts or final_mate_on_back_rank(rec[1], moves)
                    pools['back' if br else 'mate'].append(rec[:5] + (br,))
            elif 'mate' in ts or solver < 2:
                continue
            elif ts & DEFENSE_TAGS:
                pools['defense'].append(rec)
            elif rating >= TACTIC_MIN and ts & TACTIC_TAGS:
                pools['tactic'].append(rec)
    print('candidates: ' + ', '.join(f'{len(v)} {k}' for k, v in pools.items()), file=sys.stderr)
    rnd = random.Random(20261124)

    # Each pool by rating, so the puzzle closest to a target rating is quick to find.
    buckets = {}
    for k, lst in pools.items():
        rnd.shuffle(lst)
        b = collections.defaultdict(list)
        for r in lst:
            b[r[3]].append(r)
        buckets[k] = b
    left = {k: len(v) for k, v in pools.items()}

    def nearest(k, target, maxd):
        b = buckets[k]
        for d in range(0, maxd + 1):
            for rt in (target - d, target + d):
                if b.get(rt):
                    return rt
        return None

    chosen, count = [], {k: 0 for k in SHARE}
    last_back = -BACK_RANK_GAP
    for n in range(TOTAL):
        target = round(START + (END - START) * ((n + 0.5) / TOTAL) ** EXP)
        # The kind furthest behind its share that has a puzzle close to the
        # target; if none is close, the closest puzzle of any kind (so the
        # difficulty keeps rising even where one kind runs short).
        order = sorted((k for k in SHARE if left[k] and (k != 'back' or n - last_back >= BACK_RANK_GAP)),
                       key=lambda k: SHARE[k] * (n + 1) - count[k], reverse=True)
        pick = next(((k, rt) for k in order for rt in [nearest(k, target, 120)] if rt is not None), None)
        if pick is None:
            pick = min(((k, nearest(k, target, 3000)) for k in order), key=lambda x: abs(x[1] - target))
        k, rt = pick
        if k == 'back':
            last_back = n
        chosen.append(buckets[k][rt].pop())
        left[k] -= 1
        count[k] += 1
    chosen = spread(chosen)
    with open(dst, 'w', encoding='utf-8') as out:
        for r in chosen:
            out.write('\t'.join(map(str, r[:5])) + '\n')
    print(f'wrote {len(chosen)} puzzles: ' + ', '.join(f'{v} {k}' for k, v in count.items()), file=sys.stderr)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
