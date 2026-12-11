#!/usr/bin/env python3
"""
Pick the puzzles for Challenge > Famous Mates from the Lichess open puzzle
database (CC0): for each named mating pattern Lichess tags (Arabian mate,
Anastasia's mate, Boden's mate, smothered mate...), forced mates in 2 to 7
moves, easiest first.

  python3 -I tools/select-famous-mates.py lichess_db_puzzle.csv.zst out.tsv
Writes: pattern <TAB> id <TAB> fen <TAB> moves <TAB> rating <TAB> themes
tools/build-famous-mates.js checks them and writes data/famous-mates.js.
"""
import csv, io, sys, collections

PATTERNS = ['smotheredMate', 'backRankMate', 'anastasiaMate', 'arabianMate', 'bodenMate', 'doubleBishopMate',
            'dovetailMate', 'hookMate', 'operaMate', 'pillsburysMate', 'morphysMate', 'epauletteMate',
            'swallowstailMate', 'blindSwineMate', 'cornerMate', 'killBoxMate', 'triangleMate', 'vukovicMate', 'balestraMate']
PER = 40


def main(src, dst):
    import zstandard
    pools = collections.defaultdict(list)
    with open(src, 'rb') as fh:
        r = csv.reader(io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(fh), encoding='utf-8'))
        col = {k: i for i, k in enumerate(next(r))}
        for row in r:
            ts = set(row[col['Themes']].split())
            if 'mate' not in ts:
                continue
            pat = [p for p in PATTERNS if p in ts]
            if not pat:
                continue
            moves = row[col['Moves']].split()
            n = len(moves) // 2
            if n < 2 or n > 7:
                continue
            rd, pop, plays = int(row[col['RatingDeviation']]), int(row[col['Popularity']]), int(row[col['NbPlays']])
            if rd >= 110 or pop < 75 or plays < 100:
                continue
            good = rd < 90 and pop >= 85 and plays >= 300
            pools[pat[0]].append((good, int(row[col['Rating']]), n, row[col['PuzzleId']], row[col['FEN']], ' '.join(moves), row[col['Themes']]))
    with open(dst, 'w') as out:
        for p in PATTERNS:
            lst = sorted(pools[p], key=lambda x: (not x[0], x[1]))
            best = [x for x in lst if x[0]] or lst
            best.sort(key=lambda x: x[1])
            # spread over the whole range of difficulty, and over mate lengths 2..7
            pick = []
            for k in range(2, 8):
                pick += [x for x in best if x[2] == k][:max(4, PER // 6)]
            rest = [x for x in best if x not in pick]
            step = max(1, len(rest) // max(1, PER - len(pick)))
            pick += rest[::step][:max(0, PER - len(pick))]
            pick.sort(key=lambda x: (x[2], x[1]))
            for x in pick:
                out.write('\t'.join([p, x[3], x[4], x[5], str(x[1]), x[6]]) + '\n')
            print(p, len(pools[p]), '->', len(pick), file=sys.stderr)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
