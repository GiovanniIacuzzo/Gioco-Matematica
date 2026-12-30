import { report, printable } from '../../../../shared/score';
import type { SharedSession } from '../../../../shared/session';
const tips = {
  'marble-star-challenge': ['Funzioni', 'Come cambia il lancio se aumenti la pendenza della retta?'],
  'curve-architect': ['Interpolazione', 'Quale nodo potresti togliere senza perdere una stella?'],
  chess: ['Strategia', 'Quale risposta dell’avversario hai previsto prima di muovere?'],
};
export function addSummary(host: HTMLElement, s: SharedSession) {
  const result = report(s);
  if (!result.played) return;
  const section = document.createElement('section');
  section.className = 'learning';
  const title = document.createElement('h2');
  title.textContent = result.complete ? 'Attestato di partecipazione' : 'Riepilogo parziale';
  const name = document.createElement('p');
  name.textContent =
    s.teamName +
    ' · ' +
    printable(result.score100) +
    ' / 100 · ' +
    new Date(s.finalizedAt!).toLocaleDateString('it-IT');
  section.append(title, name);
  for (const game of result.games) {
    const [skill, question] = tips[game.id];
    const row = document.createElement('p'),
      label = document.createElement('strong');
    label.textContent = skill + ' · ' + (game.played ? printable(game.score100) + '/100' : 'Non consegnato');
    row.append(label, document.createElement('br'), question!);
    section.append(row);
  }
  const print = document.createElement('button');
  print.textContent = 'Stampa o salva in PDF';
  print.onclick = () => window.print();
  section.append(
    'Matematica in gioco · Risultati locali, senza certificazione esterna.',
    document.createElement('br'),
    print,
  );
  host.append(section);
}
