# Stato effettivo

| Area | Stato |
|---|---|
| Core e geometria | Griglia MAC, pareti a celle, marcatori PIC/FLIP, pressione CG, misure regionali |
| Contratti e memoria | Verifiche native e sanitizzatori eseguiti |
| Fisica | Casi di proiezione, equilibrio, trasporto e bilanci documentati |
| Livelli | Tre scenari verticali. Il primo invariato, il secondo con due deviazioni verificate, il terzo con lamina scorrevole |
| Punteggio e conclusione | Massimo trattenuto e tre raccolte. Arresto manuale e quiete persistente nei livelli fissi. Errori fisici distinti |
| Pala | Raggio da 0,20 a 0,32 m. Lotti limitati alla griglia, anche durante il flusso. Il core protegge rocce, diga e confini |
| Giocatore | Nickname locale facoltativamente ricordato, preferenze di pala e audio persistenti |
| Risultati | Archivio locale versionato. Migliori risultati distinti per livello e regole. Gli abbandoni e gli errori restano fuori classifica |
| Navigazione | Avanti, indietro e riavvio ricreano il livello. La generazione di sessione invalida risposte tardive |
| Grafica | Terreno e rocce dalla maschera del core. Acqua ricostruita dai marcatori, con interpolazione temporale e ritaglio sui solidi |
| Wasm e browser | ABI v5 e confronto nativo/Wasm di tredici scenari. WebKit automatizzato distinto da Safari su macOS |
| Didattica | Equazione, misure e confronto tra area pesata e area occupata a fine tentativo |
| Audio | Sintesi a due texture periodiche e guadagno in funzione della velocità RMS. Volume, mute e segnali brevi; grafo Web Audio verificato automaticamente, ascolto qualitativo ancora da fare |
| PWA | Riapertura e partita offline, isolamento delle coppie JS/Wasm e rigetto di un aggiornamento misto verificati sulla build di produzione in Chromium 159 e WebKit 27.2 |

Dettaglio delle verifiche e dei blocchi in [DELIVERY_CHECKS.md](DELIVERY_CHECKS.md).
Le versioni browser CI non equivalgono a Safari macOS. Una prova su Safari
reale, altoparlanti e telefono resta utile per la dimostrazione scolastica.
