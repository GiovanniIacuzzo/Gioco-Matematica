# Marble Star Challenge — specifica e limiti

## Identità e dati

- ID stabile: `marble-star-challenge`; livelli `marble-01`, `marble-02`, `marble-03`.
- Configurazioni di livello: `games/marble/web/levels.ts`. Core indipendente:
  `games/marble/core`; parser, campionamento e renderer sono in
  `games/marble/web`.
- Il menu, la sessione squadra e il servizio `results/` sono condivisi con
  Ruscello. La partecipazione di un gioco si completa quando tutti e tre i
  livelli hanno un tentativo valido concluso. Il completamento della sessione
  squadra è invece un'azione esplicita separata.
- I tentativi non validi non entrano nel totale. Per ogni livello si seleziona
  il miglior tentativo valido; a parità si conserva quello concluso prima,
  quindi l'ID lessicograficamente minore. Punteggio gioco 0–300, raccolta
  0–600; un livello mai giocato è `null`, distinto dal punteggio zero.

## Sintassi delle funzioni

La grammatica è implementata in `games/marble/web/functions.ts`, senza
`eval` o `new Function`:

```text
expression := sum
sum        := product (('+' | '-') product)*
product    := power (('*' | '/') power)*
power      := unary ('^' unary)?
unary      := ('+' | '-') unary | primary
primary    := number | x | parameter | '(' expression ')'
            | ('sin' | 'cos' | 'sqrt' | 'abs') '(' expression ')'
parameter  := m | q | a | h | k | A | w | p
```

Sono ammessi al massimo 160 caratteri, 96 nodi e 12 livelli di parentesi.
Gli esponenti sono interi da 0 a 8; non è supportata la moltiplicazione
implicita. Le divisioni per zero, radici non reali e valori non finiti
interrompono il tratto: non vengono connessi segmenti attraverso una
singolarità. Gli estremi del dominio sono inclusi e visibili. Il campionatore
divide ogni curva fino a errore verticale stimato ≤ 0,002 unità e ampiezza
orizzontale ≤ 0,04, con massimo 4096 segmenti per curva. Formula invalida
non cambia le curve già applicate.

Ogni livello limita il numero di curve. Quando gli estremi di due tratti
distano al massimo 0,16 m (il raggio della pallina), il frontend li aggancia
al loro punto medio comune prima di disegnare e passare la polilinea al core.
Il valore è limitato al raggio del disco per chiudere piccole imprecisioni di
inserimento senza collegare tratti distinti. La stessa coordinata condivisa è
usata dal renderer e dal core nativo/Wasm; gli estremi collegati non mostrano
più i terminali tondi delle superfici indipendenti. Tratti più lontani restano
separati. Ogni livello limita il numero di curve. Una curva che passa a meno di 0,32 m
dal centro iniziale viene rifiutata. I segmenti sono superfici solide a due
lati con estremi finiti. Curve che si incrociano costituiscono l'unione dei
segmenti; il core risolve i contatti nell'ordine deterministico ricevuto.
Vicino a incroci multipli questa risoluzione può dipendere dall'ordine e non
modella un giunto elastico esatto.

## Modello fisico effettivo

Il mondo è un dominio cartesiano 10 m × 10 m; +y è verso l'alto. Il disco ha
raggio 0,16 m, massa unitaria implicita e gravità `(0, −9,81) m/s²`. Non ha
rotazione né momento d'inerzia: non è un modello di rotolamento puro.
Restituzione normale `e=0,5`; il coefficiente d'attrito `μ=0,04` agisce come
impulso di Coulomb limitato all'impulso normale durante il contatto. Non è
implementato un termine viscoso o attrito persistente fra contatti.

Fra contatti si aggiorna la velocità con accelerazione costante e la posizione
con la velocità media del passo. Il passo nominale è 1/240 s. Ogni passo viene
subdiviso in modo che lo spostamento stimato sia al più un quarto del raggio.
Il disco collide con capsule (segmento più estremità tonde) attraverso la
proiezione della distanza minima; la normale è radiale rispetto al punto più
vicino. Questa suddivisione limita il tunneling nei casi verificati, ma non è
un risolutore generale di tempo d'impatto continuo.

La pallina viene persa quando il suo centro esce dal dominio. Le stelle sono
raccolte una sola volta verificando la distanza dal segmento percorso fra due
stati; la soglia è raggio disco + 0,20 m. Il tentativo termina all'uscita,
dopo 2 s simulati con velocità sotto 0,035 m/s, per errore numerico o per
conclusione manuale. Un timeout reale della scheda non cambia il moto.

La stessa polilinea campionata viene passata al core C++ e disegnata dal
canvas. Il ridimensionamento cambia soltanto la trasformazione di rendering.
Le collisioni sono in C++20 nativo e tramite C ABI/Wasm (`marble_core` e
`marble_wasm`); Ruscello mantiene il proprio core e Worker.

## Livelli e percorsi di riferimento verificati

Tutte le stelle sono centrate sulle superfici dei percorsi indicati. Gli
ostacoli sono segmenti immobili non attraversabili. Le prove native riportano
tre stelle su tre per i percorsi completi; una caduta senza curve raccoglie
una stella vicina alla partenza (33/100) e una caduta laterale ne raccoglie
zero. Il punteggio è `floor(100 × stelle raccolte / stelle presenti)`: con
tre stelle, 0, 33, 66 e 100. Non sono previsti bonus di tempo o tentativi.

1. **La prima rampa.** Una curva; `y = −0,5x + 7,5`, intervallo `[1,9]`.
   Stella ai punti `(3,6; 5,7)`, `(6,1; 4,45)`, `(8,2; 3,4)`. Una parete
   presso `x=8,7` rende rilevante mantenere la pallina sulla rampa.
2. **Curve e avvallamenti.** Due curve disponibili; soluzione
   `y = 0,1(x−5)² + 6`, `[1,9]`. La roccia verticale a `x=4,1` arriva a
   `y=5,6`; la superficie attraversa sopra il suo estremo con margine finito.
   Le stelle sono `(2,8; 6,484)`, `(5,3; 6,009)`, `(8; 6,9)`. Le altre curve
   permettono di provare traiettorie alternative.
3. **Percorso composto.** Tre tratti lineari contigui, con intervalli distinti:
   `−0,5x+7,8` su `[1; 3,5]`, `−0,45x+7,625` su `[3,5; 6,5]`, e
   `−0,55x+8,275` su `[6,5; 9,5]`. Le tre pareti sono fisse, poste a
   `x=2,5`, `4` e `7,9`; la prova usa i tratti di superficie per superarne gli
   estremi. Stelle: `(2,6; 6,5)`, `(5; 5,375)`, `(8,4; 3,655)`.

Le virgole nelle coppie di coordinate della prosa separano le coordinate x/y;
gli intervalli indicati sono estremi reali, non indici di griglia.

## Verifiche e limiti

`games/marble/tests/test_marble.cpp` controlla caduta libera analitica,
contatto piano/inclinato, impatto iniziale veloce, raggio finito, raccolta
swept, raffinamento temporale e percorsi dei tre livelli. `marble-functions`
controlla parser, input non valido, singolarità, errore geometrico e punteggio.
`tests/integration/marble-wasm.mjs` confronta stelle, posizione e tempo con
lo stesso scenario nativo. Il confronto dello stato a 60 passi (prima dei
contatti) è stretto; a fine livello verifica identità delle stelle e registra
posizione e durata senza imporre parità, perché sequenze di urti ripetuti sono
sensibili a differenze floating-point e tali quantità non determinano il
punteggio. `tests/e2e/marble.mjs` usa il modulo Wasm in browser;
la prova di produzione usa anche WebKit e ricarica offline.

Non sono implementati attrito viscoso, rotazione, corpi multipli, ostacoli
mobili, pareti di contenimento al bordo, un risolutore esatto per simultanei
contatti multipli o la persistenza dello stato fisico durante una ricarica.
Le curve sono superfici statiche durante il tentativo. I risultati restano
dati client e il servizio locale valida coerenza e idempotenza, non è un
meccanismo anti-cheat.
