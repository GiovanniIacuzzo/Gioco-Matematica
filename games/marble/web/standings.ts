import { rank, total, save, download, readStandings, type Round, type restore } from './competition.ts';
import { atlas } from './atlas.ts';
import { $, button, input } from './view.ts';
export const scoring =
  '80 punti per le stelle in proporzione, 5 per il diamante, 15 se prendi tutte le stelle entro il numero ideale di curve. Ogni curva extra costa 5 punti di efficienza.';
export function showStandings(
  r: Round,
  actions: {
    book: ReturnType<typeof restore>;
    current: boolean;
    panel: (title: string, html: string) => void;
    jump: (index: number) => void;
    confirmEnd: () => void;
  },
) {
  const { panel, book } = actions;
  const rows = rank(book.rounds.filter((x) => x.minutes === r.minutes && x.code === r.code));
  panel(
    'Gara · ' + r.code,
    `<p id="standing"></p><div id="jump" class="race-jump"></div><p>${scoring}</p><div id="ranking"></div>
 <p>Classifica locale · ${r.minutes} minuti. A parità di punti precede chi consegna prima a partire dal proprio avvio. Il cronometro continua anche in questa finestra.</p>
 <button id="submit-round" class="primary">${r.end ? 'Torna alla squadra' : 'Concludi e registra'}</button>
 <button id="export">Esporta gara e classifica · JSON</button>
 <label>Unisci risultati di altre postazioni<input id="import" type="file" accept=".json,application/json" multiple></label>
 <p id="import-note" role="status">Usa solo file del tuo evento. Le classifiche locali non sono certificate.</p>`,
  );
  if (actions.current && !r.end) {
    r.stages.forEach((stageId, i) => {
      const jump = document.createElement('button');
      jump.textContent = 'P' + (i + 1) + ' · ' + (r.best[stageId]?.points ?? '—');
      jump.title = atlas[stageId]!.title;
      jump.onclick = () => actions.jump(i);
      $('jump').append(jump);
    });
    const timer = document.createElement('strong');
    timer.id = 'race-clock';
    timer.textContent = $('timer').textContent;
    $('jump').append(timer);
  }
  $('standing').textContent =
    r.name +
    ' · ' +
    r.stages.map((n, i) => 'Prova ' + (i + 1) + ' → ' + (r.best[n]?.points ?? '—')).join('  ·  ') +
    ' · Totale ' +
    total(r.best) +
    '/500';
  rows.forEach((entry, k) => {
    const div = document.createElement('div');
    div.className = 'rank';
    div.textContent =
      k +
      1 +
      '. ' +
      entry.name +
      ' · ' +
      total(entry.best) +
      '/500 · ' +
      Math.ceil((entry.end! - entry.start) / 1000) +
      ' s';
    $('ranking').append(div);
  });
  button('submit-round').onclick = () => {
    if (r.end) location.assign(new URL('./', document.baseURI));
    else actions.confirmEnd();
  };
  input('import').onchange = async () => {
    try {
      const files = Array.from(input('import').files ?? []);
      const rows: Round[] = [];
      for (const f of files) {
        if (f.size > 2000000) throw Error('File troppo grande.');
        rows.push(
          ...readStandings(
            await f.text(),
            r.code,
            r.minutes,
            atlas.map((m) => m.id),
          ),
        );
      }
      const ids = new Set(book.rounds.map((x) => x.id));
      let added = 0;
      for (const item of rows)
        if (!ids.has(item.id)) {
          ids.add(item.id);
          book.rounds.push(item);
          added++;
        }
      const saved = save(book);
      showStandings(r, actions);
      $('import-note').textContent =
        'Risultati aggiunti: ' + added + (saved ? '' : ' · Memoria piena, esporta subito.');
    } catch (e) {
      $('import-note').textContent = (e as Error).message;
    }
  };
  button('export').onclick = () =>
    download({
      version: 2,
      round: r,
      score: total(r.best),
      standings: rows.map((x) => ({ ...x, score: total(x.best) })),
    });
}
