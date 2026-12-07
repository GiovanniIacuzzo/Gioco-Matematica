export async function registerOffline(notice: (message: string) => void) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.register(new URL('sw.js', document.baseURI));
  const observeInstall = () => {
    const incoming = registration.installing;
    if (!incoming) return;
    const update = Boolean(registration.active);
    incoming.addEventListener('statechange', () => {
      if (incoming.state === 'redundant')
        notice(update
          ? 'Aggiornamento incompleto. Puoi continuare con la versione attuale.'
          : 'Preparazione offline incompleta. Riprova con la connessione attiva.');
      if (incoming.state === 'installed' && update)
        notice('Aggiornamento pronto. Chiudi tutte le schede del gioco e riaprilo.');
    });
  };
  if (registration.waiting) notice('Aggiornamento pronto. Chiudi tutte le schede del gioco e riaprilo.');
  observeInstall();
  registration.addEventListener('updatefound', observeInstall);
}
