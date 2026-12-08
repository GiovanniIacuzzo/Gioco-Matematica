# Piano di implementazione — squadra, livelli e risultati locali

| Attività | Criteri di accettazione | Stato |
|---|---|---|
| Calibrare l'acqua | Misurare area seed reale, area richiesta, peso marcatore e scenari di scavo identici agli input di gioco; 100 raggiungibile senza arrotondare acqua mancante | Verificato: 1,21875 m² = 312 marcatori × 0,00390625 m²; soglia 1 m² |
| Riprogettare i livelli | Ostacoli fissi in tutti; tre ostacoli mobili deterministici nel 3; soluzione perfetta e parziale, perdita e rimozione totale riproducibili | Verificato con scenari CLI nativi, dettagli in PROGRESS |
| Generalizzare i mobili | Lista con ID, geometrie e traiettorie; protocollo e core trattano più contorni, bilanci e vincoli documentati | ABI v6 e tre ostacoli verificati nativo/Wasm |
| Sessione di squadra | ID indipendente dal nickname, tentativi distinti, miglior risultato per livello, totale 0–300, progressione parziale e finalizzazione idempotente | Implementato e coperto da test di contratto |
| Curiosità finali | Tre spiegazioni differenti con misure provenienti dal core e formula facoltativa, visibili soltanto dopo ogni tentativo | Implementato; verifica browser CI pendente |
| Risultati su disco | Servizio Node sul solo loopback, schema versionato, scrittura atomica/idempotente in `results/`, checkpoint e coda browser offline; test su cartelle temporanee | Implementato; test di socket/browser CI pendenti perché il sandbox locale nega bind loopback |
| Contratti per altri giochi | Identificatori stabili per quattro minigiochi e schema risultati comune; nessuna schermata o logica per gli altri tre | Schema/ID predisposti; altri giochi non implementati |
| Verifica e consegna | Core nativo/Wasm, scenari, browser, PWA, errori del servizio, aggiornamenti e prestazioni misurati; commit/push fast-forward su `main` | Completato sul codice `55fdefc`; run GitHub Actions 48098533585 riuscito |

## Vincoli scientifici e di prodotto

- Conservare il core C++20 come unica fonte di geometria e misure. Il
  renderer non può aggiungere o rimuovere acqua.
- Il punteggio resta acqua 0–70 basata sul massimo trattenuto nel bacino
  più 10 punti per ciascun oggetto; il totale è un intero 0–100 per livello.
  Il completamento del livello non richiede 100 punti.
- I test di percorso usano coordinate/segmenti e raggio disponibili nella
  pala. Le soluzioni con scavo in corsa registrano il tempo simulato.
- Gli ostacoli prescritti si muovono secondo traiettorie deterministiche.
  Non sono corpi liberamente accoppiati. Ogni trasferimento di quantità di
  moto, trattamento delle particelle e lavoro del contorno va dichiarato.
- `results/` è runtime locale, escluso da Git. In repository restano schema
  e fixture sintetiche. Nessuno script di pulizia deve cancellare tale cartella.

## Ripresa

Consultare `PROGRESS.md` per SHA, misure e prossimo comando; annotare lì
ogni esito reale prima di terminare la sessione.
