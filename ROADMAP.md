# Roadmap di Ruscello · Il viaggio del modellista

## 1. Bug e affidabilità
- [x] Confermare avvio locale, Git e screenshot Playwright.
- [x] Riprodurre e correggere l’occultamento della sorgente.
- [x] Introdurre schema dei salvataggi e migrazione.
- [x] Collaudare campagna, Quaderno, cambi di schermata, ridimensionamento e touch. Documentare esito e limiti in `docs/bug-risolti.md`.

## 2. Pannello insegnante master
- [x] PIN locale, ripristini selettivi con conferma, livelli e stelle, configurazione didattica e domande.
- [x] Editor di mappe persistente, gestione del Quaderno, importazione ed esportazione JSON.
- [x] Modalità LIM con pausa, passo singolo, rallentamento, riavvolgimento e soluzione.

## 3. Motore e Laboratorio
- [x] Bacino 0D con ODE; diffusione 1D con differenze finite e volumi finiti; problema stazionario 2D con elementi finiti P1.
- [x] Saint-Venant 2D nel Laboratorio: ben bilanciato con fondo variabile, fronte asciutto e pareti interne impermeabili. Passo CFL esplicito.
- [x] Verifiche esponenziale, gaussiana, Ritter/Stoker, lago a riposo, conservazione e ordine misurato su più griglie. Grafici nel Laboratorio.

## 4. Il viaggio del modellista
- [x] Sei capitoli in ordine: ipotesi, derivata, integrale, equazioni differenziali, dalle celle alle PDE, calibrazione e progetto finale.
- [x] Ciclo della modellistica sempre visibile, Quaderno e guida insegnante con soluzioni.

## 5. Domande chiare
- [x] Dati sul grafico, una sola incognita, formato vincolato, massimo due passaggi e tre aiuti graduali.
- [x] Calcolo svolto dopo la risposta e revisione per classe 3ª, 4ª e 5ª.

## 6. Estetica
- [x] Diorama 3D con superficie h(x,y,t), lente del modellista, formule composte e grafici animati.
- [x] Identità visiva, mascotte originale, illustrazioni e guida di stile.

Per ogni fase: test, screenshot Playwright prima/dopo su LIM, desktop, iPad e telefono, verifica visiva, commit e push su `main`.

## Collaudo da proseguire in classe

- [ ] Misurare fluidità e leggibilità su LIM e tablet scolastici reali. Allargare la taratura della nuova campagna con prove osservate in classe.
- [ ] Verificare contro dati misurati sul campo e una soluzione di Stoker a valle bagnata, oltre al benchmark di Ritter già coperto.
