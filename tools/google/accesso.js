import './login.css';
import { bindProfile, school, clearProfile, gameStore } from '../../shared/session/profile.ts';
const modeKey = 'mig:device-mode';
import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  browserSessionPersistence,
  GoogleAuthProvider,
  signInWithCredential,
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';
const root = document.querySelector('#app');
root.innerHTML = `
<main id="ingresso"><div id="scheda">
<svg viewBox="0 0 440 118" aria-hidden="true">
<defs><pattern id="quad" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#fff" opacity=".14"/></pattern></defs>
<path fill="#213667" d="M0 0h440v118H0z"/><path fill="url(#quad)" d="M0 0h440v118H0z"/>
<path d="M-5 24Q180 194 365 24T735 24" fill="none" stroke="#75ead5" stroke-width="4"/>
<circle cx="92" cy="71" r="11" fill="white"/>
<g fill="#ffca4c"><path id="star" d="M0 -15 4 -4 15 0 4 4 0 15 -4 4 -15 0 -4 -4Z" transform="translate(0 0)" visibility="hidden"/>
<path d="M287 49l4 11 11 4-11 4-4 11-4-11-11-4 11-4zM333 12l5 14 14 5-14 5-5 14-5-14-14-5 14-5z"/></g></svg>
<section><h1>Matematica in gioco</h1><p>Disegna una traiettoria, costruisci una curva e trova la mossa giusta. Riuscirai a raggiungere 100 punti?</p>
<label><input id="personal" type="checkbox"> Dispositivo personale · conserva i risultati</label><div id="googleBtn"></div><div role="status">Verifica della sessione…</div><button hidden>Riprova</button>
<small id="device"></small>
<details><summary>Come si gioca</summary><p>Scegli un nome di fantasia e prova i tutorial. Solo i tre tornei a tempo contano per il punteggio. Prima di uscire esporta il risultato dal menu.</p></details>
<details><summary>Privacy e dati di gioco</summary><p>Google e Firebase Authentication gestiscono l'accesso. Il gioco usa un identificatore derivato dall'account per separare i dati nel browser. I punteggi non vengono sincronizzati tra dispositivi.</p><p>Su un computer condiviso lascia la casella vuota. I file scaricati restano sul dispositivo. Uscire dal gioco non disconnette Google dagli altri siti.</p><p><a href="https://policies.google.com/privacy?hl=it" target="_blank" rel="noopener noreferrer">Privacy di Google</a></p></details>
</section></div></main>`;
const status = root.querySelector('[role=status]'),
  retry = root.querySelector('button'),
  slot = root.querySelector('#googleBtn');
const personal = root.querySelector('#personal');
personal.checked = false;
personal.onchange = () => {
  root.querySelector('#device').textContent = personal.checked
    ? 'Risultati conservati in questo browser anche dopo l’uscita. Evita questa opzione a scuola.'
    : 'Postazione condivisa · Esporta prima di uscire o chiudere la scheda.';
};
personal.onchange();
retry.onclick = () => location.reload();
let started = false,
  loading = false,
  busy = false;
const auth = initializeAuth(initializeApp(config), { persistence: browserSessionPersistence });
function fail(message) {
  if (started) return;
  status.textContent = message;
  retry.hidden = false;
}
function login() {
  if (loading) return;
  loading = true;
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  const timer = setTimeout(
    () => fail('Google non risponde. Controlla la connessione o apri la pagina in Chrome o Safari.'),
    10000,
  );
  script.onerror = () => {
    clearTimeout(timer);
    fail('Google non raggiungibile. Verifica la connessione.');
  };
  script.onload = () => {
    if (started) return;
    const gis = window.google.accounts.id;
    gis.initialize({
      client_id: clientId,
      auto_select: false,
      callback: async ({ credential }) => {
        if (busy || started) return;
        busy = true;
        status.textContent = 'Accesso in corso…';
        try {
          sessionStorage.setItem(modeKey, personal.checked ? 'personal' : 'school');
          await signInWithCredential(auth, GoogleAuthProvider.credential(credential));
        } catch (e) {
          fail('Accesso non riuscito (' + (e.code || 'rete') + '). Riprova con Google.');
        } finally {
          busy = false;
        }
      },
    });
    gis.renderButton(slot, {
      theme: 'filled_blue',
      text: 'continue_with',
      shape: 'pill',
      size: 'large',
      locale: 'it',
      width: Math.min(310, slot.clientWidth),
    });
    clearTimeout(timer);
    status.textContent = '';
    retry.hidden = true;
  };
  document.head.append(script);
}

function addExit() {
  const footer = root.querySelector('.arena footer');
  if (!footer || footer.querySelector('#esciGoogle')) return;
  const exit = document.createElement('button');
  exit.id = 'esciGoogle';
  exit.textContent = 'Esci dall’account di gioco';
  exit.onclick = async () => {
    if (
      !confirm(
        school()
          ? 'Uscire e cancellare le partite di questa scheda? Prima esporta i risultati.'
          : 'Uscire dal gioco? I risultati rimarranno in questo browser.',
      )
    )
      return;
    exit.disabled = true;
    try {
      await signOut(auth);
    } catch {
      exit.disabled = false;
      alert('Uscita non riuscita. Riprova.');
    }
  };
  footer.append(exit);
  if (!school()) {
    const remove = document.createElement('button');
    remove.textContent = 'Cancella dati locali';
    remove.onclick = () => {
      if (
        !confirm(
          'Eliminare tutte le partite di questo profilo in questo browser? Esporta prima i risultati e chiudi le altre schede.',
        )
      )
        return;
      clearProfile(gameStore());
      location.replace('/');
    };
    footer.append(remove);
  }
}
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});
onAuthStateChanged(
  auth,
  async (user) => {
    if (!user) {
      if (started) {
        root.replaceChildren();
        try {
          if (school()) clearProfile(sessionStorage);
          sessionStorage.removeItem(modeKey);
        } finally {
          location.replace('/');
        }
      } else login();
      return;
    }
    if (started) return;
    started = true;
    root.textContent = 'Preparazione della sfida…';
    try {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user.uid));
      bindProfile(
        Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join(''),
        sessionStorage.getItem(modeKey) === 'personal',
      );
      const storage = gameStore();
      storage.setItem('mig:check', '1');
      storage.removeItem('mig:check');
      await import('/src/app/bootstrap.ts');
      addExit();
      new MutationObserver(addExit).observe(root, { childList: true });
    } catch {
      root.textContent =
        'Gioco non disponibile. Controlla lo spazio e i permessi di archiviazione del browser. ';
      root.append(retry);
      retry.hidden = false;
      const leave = document.createElement('button');
      leave.textContent = 'Esci';
      leave.onclick = () => signOut(auth);
      root.append(leave);
    }
  },
  () => fail('Sessione non disponibile. Riprova.'),
);
