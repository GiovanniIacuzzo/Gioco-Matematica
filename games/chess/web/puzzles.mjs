// Each line contains a starting position and the forced sequence in coordinate notation.
function puzzle(fen, line, title, tip, why) {
  const moves = line.split(' ');
  return { fen, moves, title, tip, why, mate: title.startsWith('Matto'), count: (moves.length + 1) / 2 };
}
function mate(data, tip) {
  const [board, turn, ...moves] = data.split(' ');
  return puzzle(
    board + ' ' + turn,
    moves.join(' '),
    'Matto in ' + (moves.length + 1) / 2,
    tip,
    'Il re è sotto scacco. Non può fuggire, catturare chi lo attacca o bloccare lo scacco.',
  );
}
export const puzzles = [
  puzzle(
    '7k/5q2/6p1/8/2B5/8/5PPP/6K1 w',
    'c4f7',
    'Cattura la donna',
    'L’alfiere si muove in diagonale. Quale pezzo avversario è rimasto senza difesa?',
    'La donna vale circa 9 pedoni. Nessuno può riprendere il tuo alfiere.',
  ),
  puzzle(
    'q3k3/5ppp/8/3N4/8/8/5PPP/6K1 w',
    'd5c7 e8d7 c7a8',
    'Forchetta di cavallo',
    'Dai scacco e attacca la donna con la stessa mossa. Il cavallo salta a L.',
    'Il re ha dovuto spostarsi. Il cavallo ha potuto prendere la donna.',
  ),
  mate('6k1/5ppp/8/8/8/8/5PPP/R5K1 w a1a8', 'I pedoni bloccano il re. Attacca lungo l’ultima traversa.'),
  // Explore 1
  puzzle(
    '3q4/8/8/3k4/8/8/5PPP/R5K1 w',
    'a1d1 d5c5 d1d8',
    'Infilata di torre',
    'Allinea la torre con re e donna. Dai scacco e conquista la donna.',
    'Il re era davanti alla donna. Spostandosi ha liberato la colonna d.',
  ),
  puzzle(
    '7k/8/7q/8/3N4/8/1B3PPP/6K1 w',
    'd4f5 h8g8 f5h6',
    'Scacco di scoperta',
    'Libera la diagonale dell’alfiere e attacca la donna con il cavallo.',
    'L’alfiere ha dato scacco mentre il cavallo attaccava la donna.',
  ),
  puzzle(
    '3r2k1/5ppp/8/8/3p4/8/2Q1K3/8 b',
    'd4d3 e2d1 d3c2',
    'Forchetta di pedone',
    'Avanza con scacco e attacca la donna con il pedone.',
    'Anche un solo pedone può minacciare due pezzi di grande valore.',
  ),
  mate('8/2k5/5q2/P5r1/8/1P6/p2Pp3/2K3R1 b g5c5', 'Una torre può attaccare da lontano.'),
  mate('1k6/8/P5B1/N3pRp1/6KP/7p/6Q1/8 w g2b7', 'Cerca una casa protetta vicino al re.'),
  // Tournament 1
  mate('2k5/1R6/Q3K3/2N1P2p/7r/4pp2/6P1/7b w a6a8', ''),
  mate('3Q4/1P1Pn2k/2p5/8/5p2/2q5/5b2/7K b c3h3', ''),
  mate('5q2/5R1B/1P1p4/4r3/5p2/k2n4/2P2Pb1/K7 b e5e1', ''),
  mate('6q1/1K1kp3/8/8/2N2pPP/Q3R3/8/8 w a3e7', ''),
  mate('8/2R1n3/1k4P1/3P1q2/6P1/4p3/3RKp2/7r b h1e1', ''),
  // Explore 2
  mate('2k5/pNp4R/P3P1Kp/8/5r2/3B4/8/8 w h7h8 f4f8 h8f8', 'Costringi la torre a interporsi.'),
  mate('5k2/7p/8/3R3N/8/b1r4p/2r2P2/1K6 b c2b2 b1a1 c3c1', 'Usa le due torri in successione.'),
  mate('4k3/7P/3R4/4N1Pp/7p/7r/6p1/4Q1K1 w h7h8q e8e7 h8d8', 'Trasforma il pedone in una donna.'),
  mate('4k3/B5K1/2p2P2/8/1P6/1Q1p4/p7/2r5 w b3e6 e8d8 a7b6', 'Dopo il primo scacco, cambia diagonale.'),
  mate('N7/4p3/7b/1PR5/5p2/1k1B4/3K2P1/1q6 b f4f3 c5g5 h6g5', 'Apri una linea spostando il pedone.'),
  // Tournament 2
  mate('2q4R/1k1N4/3B4/8/1P6/4r1p1/p3P2n/K7 b c8c1 a1a2 e3a3', ''),
  mate('4k3/4N3/3P4/R1p4K/4n1Q1/4P3/8/3r4 w a5a8 e8f7 g4g6', ''),
  mate('8/8/4P1pQ/4k3/qb6/3p3P/1K6/8 b a4c2 b2a1 b4c3', ''),
  mate('2R5/3R4/1P1P4/4q3/8/2Pr1p2/K4p2/2k2n2 b e5a5 a2b3 f1d2', ''),
  mate('k1K5/2Bp4/PP4r1/2b5/Q7/2p5/6n1/8 w b6b7 a8a7 b7b8q', ''),
  // Explore 3
  mate(
    '1K3k2/3B4/4Q3/1R6/n2P4/P2N2pb/7p/4r3 w e6f6 f8g8 b5g5 g8h7 f6g7',
    'Alterna donna e torre per restringere lo spazio.',
  ),
  mate(
    '2R5/k1Pp3b/P7/1R2Br2/p7/8/4p3/2K5 w c8a8 a7a8 c7c8q a8a7 c8b7',
    'Sacrifica una torre per liberare la promozione.',
  ),
  mate(
    '8/7b/2N5/1Pqk4/6p1/3p3R/1BP4K/8 b c5f2 h2h1 h7e4 h3f3 e4f3',
    'Porta la donna vicino al re, poi usa l’alfiere.',
  ),
  mate('8/k6p/2pQ1Rr1/1P5K/8/P7/4rp2/8 w d6c7 a7a8 f6f8 e2e8 f8e8', 'Dai il primo scacco in diagonale.'),
  mate(
    '5R2/8/5q2/1Nk5/5PPB/4p3/5p1r/5K2 b f6a1 f1e2 f2f1q e2e3 f1e2',
    'Il pedone può diventare una donna con scacco.',
  ),
  // Tournament 3
  mate('1K3Q2/3k2p1/3p1pbN/6P1/8/3P4/7R/6r1 w f8c8 d7e7 h2e2 g6e4 e2e4', ''),
  mate('6N1/2r4k/1r1p4/4QP2/2P2p2/8/1p2R3/1K6 w e2h2 h7g8 e5h8 g8f7 h2h7', ''),
  mate('7k/2P5/2r5/2R5/1P2n3/2P5/2p1b2p/6BK b e2f3 h1h2 c6h6 c5h5 h6h5', ''),
  mate('8/4R1r1/3r4/2k1b3/5P2/1P5p/K2Pp3/8 b d6a6 a2b1 a6a1 b1c2 e2e1n', ''),
  mate('r2k4/3P4/1R6/8/6n1/2K4P/1pN1Q3/8 w e2e8 d8c7 d7d8q a8d8 e8c6', ''),
];
export const training = [3, 4, 5, 6, 7, 13, 14, 15, 16, 17, 23, 24, 25, 26, 27];
export const pointsFor = (step, count) => Math.round((100 * step) / count);
