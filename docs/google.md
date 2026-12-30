# Collaudo Google in locale

Dalla radice del progetto usa Node 24, npm ci e npm run build:wasm con Emscripten 4.0.10 attivo. Google-Locale/config.mjs resta escluso da Git. Deve esportare firebaseConfig con apiKey, authDomain, appId e projectId del client Web, più clientId OAuth Web. Nessuna credenziale amministrativa.

1. Esegui `node tools/google/prepara-hosting.mjs` per ricostruire Google-Locale/Hosting-Sicurezza/public e firebase.json. La cartella è generata. Non aggiungere dati personali.
2. Esegui `node tools/google/preview.mjs` e apri http://localhost:5178. Il server ascolta solo in locale. Google deve autorizzare l'origine esatta e Firebase deve consentire localhost. Il login usa il progetto Firebase configurato e può registrare un utente reale. Usa un account di prova. Non eseguire il vecchio avvia.mjs.
3. Lascia la casella vuota. Crea una squadra, completa una prova, ricarica e verifica il recupero. Esporta risultato JSON e CSV. Esci dal gioco e rientra. I risultati della sessione temporanea non devono riapparire. Chiudere la scheda può perdere i dati. Il ripristino delle schede del browser può conservare lo stato. Esci esplicitamente.
4. Su dispositivo privato seleziona la casella prima del login. Verifica che il rientro con la stessa opzione e lo stesso account recuperi i dati. Un altro account deve vedere un archivio distinto. Dopo aver esportato, verifica Cancella dati locali. Non cancella i download o l'account Firebase.
5. Le vecchie chiavi di salvataggio senza proprietario non vengono assegnate automaticamente. Prima del passaggio esporta le singole squadre dal vecchio sito. Per riaprire un risultato usa Gestisci postazione e il singolo JSON, massimo 2 MiB. Il backup della postazione è di consultazione. Non usare dati reali di studenti per il collaudo.

La separazione dei profili nel browser riduce gli scambi accidentali, non protegge da chi controlla il dispositivo. Usa una scheda e un profilo ospite per ciascuna postazione condivisa. La versione Google non installa il service worker della demo. Le modifiche a Firebase Hosting richiedono pubblicazione separata.

## Controlli prima della produzione

- Verificare in Chrome e Safari accesso Google, chiusura popup, ricarica, uscita e caricamento dei motori. Controllare la console per le segnalazioni CSP. La policy completa è in osservazione locale senza raccolta remota. Restano attivi i vincoli su frame, base, oggetti e moduli.
- Verificare le intestazioni effettive su un canale di prova. In locale le regole di cache sono simulate. Non promuovere in produzione se fallisce una prova.
- Completare l'informativa con titolare, contatto, finalità, basi, tempi, destinatari, diritti e cancellazione account. Il testo in pagina è solo una sintesi tecnica.
- Controllare MFA degli amministratori, IAM, domini OAuth e Firebase, provider, quote e avvisi di spesa. Verificare i servizi effettivamente attivi, le rispettive regole e l'eventuale compatibilità con App Check. Non abilitare blocchi senza prima osservare le richieste legittime.
- Configurare manualmente su GitHub regole del ramo e segnalazioni private. Se CodeQL è già in configurazione predefinita scegliere una sola modalità prima di attivare il workflow personalizzato.
- Il risultato stampabile è didattico. Una classifica centralizzata richiede un servizio che convalidi identità, prove, orari e consegne. Questa versione non lo attiva.
