# Guida insegnante · Il viaggio del modellista

In un gruppo da tre studenti, uno controlla il modello, uno fa i calcoli e uno spiega la scelta. Cambiate ruolo a ogni tappa. Le giornate sono tentativi sulla stessa fase del ciclo: realtà, ipotesi, equazioni, discretizzazione, calcolo, confronto e miglioramento.

Prerequisiti: proporzioni e lettura dei grafici per la 3ª; funzioni e pendenze per la 4ª; derivata, integrale e prime equazioni differenziali per la 5ª. Le tappe indicano la profondità consigliata. Dal pannello docente si può aprire una tappa senza modificare i progressi.

Per discutere: un modello può essere utile anche quando trascura qualcosa. Chiedere quale precisione serve alla decisione e in quale situazione le ipotesi potrebbero smettere di valere. Nei calcoli del Laboratorio, chiedere cosa significano un passo troppo grande e un residuo piccolo.

## 1. Che cos’è un modello

### Cosa tenere · 3ª

- **Tappa del ciclo** — Realtà.
- **Dati** — Ingressi: 4 m³/s. Evaporazione stimata: meno di 0,01 m³/s. Vuoi una precisione di circa 0,1 m³/s.
- **Domanda** — Quale scelta rispetta la precisione richiesta?
- **Soluzione** — 0,01 < 0,1 < 4 m³/s. È una semplificazione dichiarata, valida alla scala di tempo scelta.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Confronta le grandezze con la precisione richiesta.

### Prova contro i dati · 3ª

- **Tappa del ciclo** — Confronto.
- **Dati** — Livello misurato 1,4 m · modello 1,48 m · errore massimo ammesso 0,05 m.
- **Domanda** — Il modello è abbastanza preciso?
- **Soluzione** — |1,48 − 1,4| = 0,08 m. Poiché 0,08 > 0,05, serve migliorare il modello.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Calcola lo scarto.

## 2. La derivata

### Due misure, una pendenza · 3ª

- **Tappa del ciclo** — Equazioni.
- **Dati** — A 0 s, h = 2,0 m. A 3 s, h = 2,6 m.
- **Domanda** — Di quanto sale in media ogni secondo?
- **Soluzione** — Δh = 0,6 m. Dividendo per 3 s ottieni 0,2 m/s.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Cerca un aumento per secondo.

### La secante si avvicina · 4ª

- **Tappa del ciclo** — Discretizzazione.
- **Dati** — h(t) = 0,8 + 0,6t − 0,08t² + 0,015(t−2)³ (m). I due punti della secante sono centrati sul secondo 2.
- **Domanda** — Qual è la pendenza al secondo 2?
- **Soluzione** — h′(2) = 0,6 − 0,16 × 2 = 0,28 m/s. È sotto la soglia: per ora la paratoia può restare aperta.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Avvicina i due punti.

### Quando arriva il massimo · 4ª

- **Tappa del ciclo** — Calcolo.
- **Dati** — Il grafico della pendenza parte da 0,6 m/s e scende di 0,2 m/s ogni secondo.
- **Domanda** — A quale secondo la pendenza diventa zero?
- **Soluzione** — 0,6 − 0,2t = 0 per t = 3 s. Il segno cambia da + a −: il livello è al massimo.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Cerca il passaggio da pendenza positiva a negativa.

### Una pendenza nello spazio · 4ª

- **Tappa del ciclo** — Equazioni.
- **Dati** — A x = 0 m, η = 2,4 m. A x = 4 m, η = 2 m. K = 2 m²/s.
- **Domanda** — Qual è la portata per metro di larghezza q = −K·Δη/Δx?
- **Soluzione** — Δη/Δx = −0,1. Quindi q = +0,2 m²/s, verso x crescente.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? x cresce nel verso del canale.

## 3. L’integrale

### Rettangoli sotto la portata · 3ª

- **Tappa del ciclo** — Discretizzazione.
- **Dati** — Dividi [0; 4] in due intervalli da 2 s. Le portate ai bordi sono 1, 3 e 5 m³/s.
- **Domanda** — Quale volume dà la somma inferiore con due rettangoli?
- **Soluzione** — 2×1 + 2×3 = 8 m³. La somma superiore vale 16 m³. Raffinando i rettangoli, entrambe tendono a 12 m³.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Usa l’altezza più piccola di ogni intervallo.

### L’area con segno · 3ª

- **Tappa del ciclo** — Calcolo.
- **Dati** — +3 m³/s per i primi 2 s, −1 m³/s per i successivi 2 s.
- **Domanda** — Quanto volume netto è arrivato?
- **Soluzione** — 6 − 2 = 4 m³ netti.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? L’acqua che torna indietro va sottratta.

### Area e pendenza insieme · 4ª

- **Tappa del ciclo** — Confronto.
- **Dati** — V(0) = 0. La pendenza di V è la portata q.
- **Domanda** — Quale forma deve avere il grafico di V?
- **Soluzione** — Con q(t) = 1 + 0,5t, V(t) = t + 0,25t². La sua pendenza è q, e il suo aumento è l’area sotto q.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Una pendenza maggiore significa più acqua ogni secondo.

### La portata media · 3ª

- **Tappa del ciclo** — Calcolo.
- **Dati** — In 6 s sono arrivati 12 m³.
- **Domanda** — Qual è stata la portata media?
- **Soluzione** — 12 ÷ 6 = 2 m³/s.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Cerca il valore costante che avrebbe dato lo stesso volume.

### Riempire un tratto · 4ª

- **Tappa del ciclo** — Calcolo.
- **Dati** — Lunghezza 10 m. Area sezione all’inizio 2 m², alla fine 4 m².
- **Domanda** — Quanti metri cubi contiene il tratto pieno?
- **Soluzione** — 10 × (2 + 4)÷2 = 30 m³.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Integra l’area della sezione lungo la distanza.

## 4. Equazioni differenziali

### Leggi il bilancio · 3ª

- **Tappa del ciclo** — Equazioni.
- **Dati** — A = 2 m². Entrano 5 m³/s, escono 3 m³/s. A·h′ = Qᵢₙ − Qₒᵤₜ.
- **Domanda** — Quanto vale h′ in questo istante?
- **Soluzione** — h′ = (5 − 3)÷2 = 1 m/s.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Prima trova il volume netto per secondo.

### Un passo a mano · 4ª

- **Tappa del ciclo** — Discretizzazione.
- **Dati** — hₙ = 1 m, h′ₙ = 0,4 m/s, Δt = 0,5 s.
- **Domanda** — Quanto vale hₙ₊₁ col metodo di Eulero?
- **Soluzione** — 1 + 0,2 = 1,2 m. Il computer ripete lo stesso passo aggiornando la pendenza.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Somma al livello attuale il piccolo incremento.

### Quanto grande può essere il passo? · 5ª

- **Tappa del ciclo** — Confronto.
- **Dati** — Per h′ = −2h, Eulero è asintoticamente stabile se |1 − 2Δt| < 1.
- **Domanda** — Qual è il maggiore passo stabile tra questi?
- **Soluzione** — Tra le opzioni, 0,75 s è il più grande sotto 1 s. Il fattore è −0,5 e le oscillazioni si attenuano.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? La disuguaglianza è stretta.

### Il livello che non cambia · 4ª

- **Tappa del ciclo** — Equazioni.
- **Dati** — Entrano 6 m³/s e lo scarico vale 2h m³/s.
- **Domanda** — A quale livello entrata e uscita si eguagliano?
- **Soluzione** — h* = 6÷2 = 3 m. Sopra l’equilibrio l’uscita prevale e il livello scende.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? All’equilibrio h′ = 0.

### Uno scarico non lineare · 5ª

- **Tappa del ciclo** — Confronto.
- **Dati** — Scarico lineare q = h. Scarico di Torricelli q = √h, con coefficienti normalizzati alle unità adottate.
- **Domanda** — A h = 4 m, quale portata dà Torricelli?
- **Soluzione** — Torricelli dà 2 m³/s; il modello lineare ne darebbe 4. Le curve si separano al variare del livello.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Per Torricelli usa la radice.

## 5. Dalle celle alle derivate parziali

### Celle come piccoli bacini · 4ª

- **Tappa del ciclo** — Discretizzazione.
- **Dati** — Flusso in entrata 3 m³/s, uscita 2 m³/s. Considera un passo di 0,5 s.
- **Domanda** — Quanto volume guadagna quella cella?
- **Soluzione** — ΔV = +0,5 m³. La stessa uscita entra nella cella successiva: il bilancio globale si conserva.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Conta in entrata e in uscita.

### Il lato chiuso · 4ª

- **Tappa del ciclo** — Equazioni.
- **Dati** — La componente normale al lato è u·n. Il lato è impermeabile.
- **Domanda** — Quanto vale il flusso di massa attraverso il lato chiuso?
- **Soluzione** — h·(u·n) = 0. Il modello cambia la condizione al contorno solo sulla parte bloccata.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Distingui lungo e attraverso.

### Dal profilo al campo · 4ª

- **Tappa del ciclo** — Calcolo.
- **Dati** — Nel punto indicato il gradiente è ∇η = (0,10; −0,20). Usi q = −K∇η con K positivo.
- **Domanda** — Qual è il verso della componente x del flusso?
- **Soluzione** — qₓ = −0,10K < 0. Il flusso ha componente verso x minore.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Ti serve solo la prima componente.

### Un tronco obliquo · 5ª

- **Tappa del ciclo** — Discretizzazione.
- **Dati** — Le differenze finite usano nodi regolari. I volumi finiti modificano l’apertura delle facce. La mesh P1 usa triangoli.
- **Domanda** — Quale mesh rappresenta il lato obliquo con un bordo coincidente?
- **Soluzione** — Nella mesh P1 adattata il bordo del tronco è un bordo del dominio e la condizione di Neumann è naturale.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Cerca dove i bordi seguono il rettangolo ruotato.

## 6. Il modellista

### Scegli il parametro · 5ª

- **Tappa del ciclo** — Confronto.
- **Dati** — La tabella riporta i quadrati dei due errori. Somma i valori di ogni riga.
- **Domanda** — Quale valore di K dà la somma dei quadrati più piccola?
- **Soluzione** — Il minimo del confronto è il modello con il residuo quadratico minore. Nella variante iniziale K = 0.8 m²/s con somma 0.000785 m².
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo.
- **Discussione** — Quale grandezza o ipotesi stai usando? Confronta tutti i candidati.

### Proteggi il villaggio · 4ª

- **Tappa del ciclo** — Miglioramento.
- **Dati** — Il riquadro a valle è il villaggio. Il volume ammesso dipende dalla variante.
- **Domanda** — Quanto volume arriverà nel riquadro con il tronco che hai scelto?
- **Soluzione** — Il progetto vince se il volume misurato resta entro il limite e la previsione dista al massimo 0,025 m³. Una disposizione verificata è (2; 1), angolo 90°. Stima 0.121 m³, misura 0.132 m³.
- **Come si perde** — Si consumano i tentativi disponibili senza completare l’obiettivo, oppure il volume al villaggio supera il limite e serve una nuova prova.
- **Discussione** — Quale grandezza o ipotesi stai usando? Verifica se il tronco attraversa il flusso o lo costeggia.

[Tabella dei 22 livelli](tabella-livelli.md)
