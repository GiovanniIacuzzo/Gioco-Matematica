# Ruscello · Qualità professionale

Restiamo nei capitoli 1 e 2. Ogni fase richiede test, Playwright, confronto
visivo, commit e push su main.

## 1. Architettura
- [x] Diagramma, proprietà dello stato e contratti di dipendenza.
- [x] Vite, lint e formattazione del codice nuovo, Vitest e protocollo TypeScript strict.
- [ ] Convertire i moduli JavaScript rimanenti e verificare il limite di 300 righe sul nuovo codice.
- [x] Separare Worker, regole, heightmap, renderer e interfaccia.
- [x] Avviare il modulo di flusso C++17 con CMake, prove native e WASM.

## 2. Motore
- [x] MUSCL, HLLC, SSP-RK2, idrostatica, asciutto/bagnato, Manning, CFL e contorni nel solutore nativo.
- [ ] Integrare il nuovo backend nella Realtà e ritarare i sette scenari sul WASM.
- [x] Ritter, Stoker, Thacker, simmetria, ripetibilità, ordine misurato e benchmark.
- [x] Modello locale come piano e prova di chiusura spaziale su griglia grossa in un altro Worker.
- [x] Documentazione matematica e grafico della convergenza.

## 3. Prestazioni
- [x] Accumulatore nel Worker a ×1, ×2 e ×4, campioni trasferibili e interpolazione.
- [x] Buffer dell’acqua persistenti, frecce istanziate, decorazioni raggruppate e risoluzione adattiva.
- [x] Debug nascosto e misura in Chromium con prova automatica dell’orologio.
- [ ] Rispettare e ripetere il limite di 33 ms su una postazione fissata.

## 4. Gioco e chiarezza
- [x] Ritardi, aperture a corsa limitata e cinque strategie automatiche su ogni livello.
- [x] Schede missione, paratoie toccabili, asta e riferimento rosso della riva.
- [ ] Rifinire il fronte iniziale e convalidare il ritmo delle missioni con studenti.
- [x] Grafico annotato, calcolo in KaTeX e Quaderno.

## 5. Collaudo
- [x] Matrice Playwright con sette livelli, due esiti e quattro dimensioni.
- [x] Regressioni su touch, paratoia 3D, Quaderno, pannello, ridimensionamento e uscita a metà prova.
- [x] Gate unico di CI per build, matematica, collaudo e pubblicazione.
