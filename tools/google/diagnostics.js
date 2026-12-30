// Device-only, opt-in. Never store URLs, source snippets, team names or tokens.
export function monitorPolicy() {
  const key = 'mig:check-csp';
  const option = new URLSearchParams(location.search).get('csp');
  try {
    if (option === 'off') {
      sessionStorage.removeItem(key);
      return;
    }
    if (option === 'check') sessionStorage.setItem(key, '[]');
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    const events = new Set(JSON.parse(raw));
    const box = document.createElement('details');
    box.id = 'policy-check';
    const heading = document.createElement('summary'),
      out = document.createElement('div'),
      end = document.createElement('button');
    end.textContent = 'Termina verifica';
    box.append(heading, out, end);
    document.body.append(box);
    function refresh() {
      heading.textContent = 'CSP · ' + events.size + ' segnalazioni distinte';
      out.textContent = [...events].join('\n') || 'Nessuna violazione osservata durante questa prova.';
    }
    function record(e) {
      events.add((e.disposition === 'report' ? 'Avviso' : 'Blocco') + ' · ' + e.effectiveDirective);
      sessionStorage.setItem(key, JSON.stringify([...events]));
      refresh();
    }
    window.addEventListener('securitypolicyviolation', record);
    end.onclick = () => {
      window.removeEventListener('securitypolicyviolation', record);
      sessionStorage.removeItem(key);
      const url = new URL(location.href);
      url.searchParams.delete('csp');
      history.replaceState(null, '', url);
      box.remove();
    };
    refresh();
  } catch {
    console.warn('Controllo CSP non disponibile nella scheda.');
  }
}
