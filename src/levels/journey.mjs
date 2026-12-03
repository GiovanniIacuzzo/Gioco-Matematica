import { number } from "../core/learning.mjs";

export const modelCycle = ["Realtà", "Ipotesi", "Equazioni", "Discretizzazione", "Calcolo", "Confronto", "Miglioramento"];
export const journeyChapters = [
  "Che cos’è un modello", "La derivata", "L’integrale", "Equazioni differenziali",
  "Dalle celle alle derivate parziali", "Il modellista"
];

const f = (value) => number(value, 3);
const curve = (x, y, name = "h (m)", domain = "Tempo (s)") => ({ x, lines: [{ name, y }], domain });
const graph = (end, evaluate, name) => {
  const x = Array.from({ length: 41 }, (_, i) => end * i / 40);
  return curve(x, x.map(evaluate), name);
};
const numeric = (answer, unit, tolerance = 0.02) => ({ answer, unit, tolerance });
const choice = (options, answer) => ({ options, answer });
const levels = [
  ["ipotesi", 0, 0, "Cosa tenere", 3, () => ({
    context: "Devi prevedere se il bacino sale nei prossimi trenta secondi.",
    data: "Ingressi: 4 m³/s. Evaporazione stimata: meno di 0,01 m³/s. Vuoi una precisione di circa 0,1 m³/s.",
    question: "Quale scelta rispetta la precisione richiesta?",
    response: choice(["Tenere la portata in ingresso e trascurare l’evaporazione.", "Tenere l’evaporazione e trascurare la portata.", "Trascurare entrambe."], 0),
    hints: ["Confronta le grandezze con la precisione richiesta.", "0,01 è meno di 0,1.", "Scarta il contributo più piccolo della precisione, non quello di 4 m³/s."],
    solution: "0,01 < 0,1 < 4 m³/s. È una semplificazione dichiarata, valida alla scala di tempo scelta."
  })],
  ["misura", 0, 5, "Prova contro i dati", 3, (v) => {
    const measured = 1.4 + (v % 4) * 0.1;
    return {
      context: "Il modello serve a decidere se chiudere una paratoia. Prima lo confronti con un dato.",
      data: `Livello misurato ${f(measured)} m · modello ${f(measured + 0.08)} m · errore massimo ammesso 0,05 m.`,
      question: "Il modello è abbastanza preciso?", response: choice(["Sì, l’errore è entro il margine.", "No, l’errore supera il margine.", "Non si può confrontare una misura con un calcolo."], 1),
      hints: ["Calcola lo scarto.", "Errore assoluto = |calcolo − misura|.", `Sottrai ${f(measured)} da ${f(measured + 0.08)}.`],
      solution: `|${f(measured + 0.08)} − ${f(measured)}| = 0,08 m. Poiché 0,08 > 0,05, serve migliorare il modello.`,
      plot: curve([0, 1, 2, 3], [0.8, 1, 1.2, measured])
    };
  }],
  ["pendenza", 1, 2, "Due misure, una pendenza", 3, (v) => {
    const delta = 0.6 + (v % 3) * 0.15;
    return {
      context: "Un sensore registra il livello del bacino in due istanti.",
      data: `A 0 s, h = 2,0 m. A 3 s, h = ${f(2 + delta)} m.`,
      question: "Di quanto sale in media ogni secondo?", response: numeric(delta / 3, "m/s", 0.005),
      hints: ["Cerca un aumento per secondo.", "Velocità media = Δh ÷ Δt.", `Calcola (${f(2 + delta)} − 2) ÷ 3.`],
      solution: `Δh = ${f(delta)} m. Dividendo per 3 s ottieni ${f(delta / 3)} m/s.`,
      plot: curve([0, 3], [2, 2 + delta])
    };
  }],
  ["tangente", 1, 3, "La secante si avvicina", 4, () => ({
    context: "La paratoia può restare aperta solo se il livello al secondo 2 sale a meno di 0,30 m/s.",
    data: "h(t) = 0,8 + 0,6t − 0,08t² + 0,015(t−2)³ (m). I due punti della secante sono centrati sul secondo 2.",
    question: "Qual è la pendenza al secondo 2?", response: numeric(0.28, "m/s", 0.015),
    hints: ["Avvicina i due punti.", "La derivata è il limite di Δh/Δt.", "Deriva: 0,6 − 0,16t + 0,045(t−2)². A t = 2 l’ultimo termine si annulla."],
    solution: "h′(2) = 0,6 − 0,16 × 2 = 0,28 m/s. È sotto la soglia: per ora la paratoia può restare aperta.",
    experiment: "secant"
  })],
  ["picco", 1, 4, "Quando arriva il massimo", 4, (v) => {
    const peak = 3 + v % 3;
    return {
      context: "La piena cresce finché l’entrata supera l’uscita, poi il livello cala.",
      data: `Il grafico della pendenza parte da ${f(peak * 0.2)} m/s e scende di 0,2 m/s ogni secondo.`,
      question: "A quale secondo la pendenza diventa zero?", response: numeric(peak, "s", 0.1),
      hints: ["Cerca il passaggio da pendenza positiva a negativa.", "Imponi h′ = 0.", `Dividi ${f(peak * 0.2)} per 0,2.`],
      solution: `${f(peak * 0.2)} − 0,2t = 0 per t = ${peak} s. Il segno cambia da + a −: il livello è al massimo.`,
      plot: graph(7, (t) => 0.2 * (peak - t), "h′ (m/s)")
    };
  }],
  ["spazio", 1, 2, "Una pendenza nello spazio", 4, (v) => {
    const height = 0.4 + (v % 3) * 0.1;
    return {
      context: "Due aste misurano la quota della superficie lungo un tratto rettilineo.",
      data: `A x = 0 m, η = ${f(2 + height)} m. A x = 4 m, η = 2 m. K = 2 m²/s.`,
      question: "Qual è la portata per metro di larghezza q = −K·Δη/Δx?",
      response: numeric(height / 2, "m²/s", 0.005),
      hints: ["x cresce nel verso del canale.", "La pendenza è negativa quando η scende.", `Fai −2 × (2 − ${f(2 + height)}) ÷ 4.`],
      solution: `Δη/Δx = −${f(height / 4)}. Quindi q = +${f(height / 2)} m²/s, verso x crescente.`,
      plot: { ...curve([0, 4], [2 + height, 2], "η (m)"), domain: "Posizione (m)" }
    };
  }],
  ["rettangoli", 2, 3, "Rettangoli sotto la portata", 3, () => ({
    context: "La portata aumenta da 1 a 5 m³/s in quattro secondi.",
    data: "Dividi [0; 4] in due intervalli da 2 s. Le portate ai bordi sono 1, 3 e 5 m³/s.",
    question: "Quale volume dà la somma inferiore con due rettangoli?",
    response: numeric(8, "m³", 0.05), hints: ["Usa l’altezza più piccola di ogni intervallo.", "Area = base × altezza.", "Somma 2 × 1 e 2 × 3."],
    solution: "2×1 + 2×3 = 8 m³. La somma superiore vale 16 m³. Raffinando i rettangoli, entrambe tendono a 12 m³.",
    experiment: "riemann"
  })],
  ["riflusso", 2, 4, "L’area con segno", 3, () => ({
    context: "Una ruota misura prima acqua in avanti e poi un breve riflusso.",
    data: "+3 m³/s per i primi 2 s, −1 m³/s per i successivi 2 s.",
    question: "Quanto volume netto è arrivato?", response: numeric(4, "m³", 0.05),
    hints: ["L’acqua che torna indietro va sottratta.", "Moltiplica portata e durata in ogni intervallo.", "Calcola 3×2 − 1×2."],
    solution: "6 − 2 = 4 m³ netti.",
    plot: curve([0, 2, 2, 4], [3, 3, -1, -1], "q (m³/s)")
  })],
  ["fondamentale", 2, 5, "Area e pendenza insieme", 4, () => ({
    context: "Arriva sempre più acqua al mulino. La portata passa da 1 a 3 m³/s.",
    data: "V(0) = 0. La pendenza di V è la portata q.",
    question: "Quale forma deve avere il grafico di V?",
    response: choice(["Cresce e diventa più ripido.", "Cresce con pendenza sempre uguale.", "Cresce e si appiattisce."], 0),
    hints: ["Una pendenza maggiore significa più acqua ogni secondo.", "V′(t) = q(t).", "Dal grafico leggevi che q cresce: cresce anche la pendenza di V."],
    solution: "Con q(t) = 1 + 0,5t, V(t) = t + 0,25t². La sua pendenza è q, e il suo aumento è l’area sotto q.",
    experiment: "fundamental"
  })],
  ["media", 2, 4, "La portata media", 3, (v) => {
    const q = 2 + v % 3;
    return {
      context: "Il mulino lavora per sei secondi.",
      data: `In 6 s sono arrivati ${q * 6} m³.`,
      question: "Qual è stata la portata media?", response: numeric(q, "m³/s", 0.025),
      hints: ["Cerca il valore costante che avrebbe dato lo stesso volume.", "Media = volume ÷ durata.", `Calcola ${q * 6} ÷ 6.`],
      solution: `${q * 6} ÷ 6 = ${q} m³/s.`
    };
  }],
  ["riempi", 2, 4, "Riempire un tratto", 4, () => ({
    context: "La sezione del canale cresce linearmente lungo un tratto.",
    data: "Lunghezza 10 m. Area sezione all’inizio 2 m², alla fine 4 m².",
    question: "Quanti metri cubi contiene il tratto pieno?", response: numeric(30, "m³", 0.15),
    hints: ["Integra l’area della sezione lungo la distanza.", "Il grafico A(x) delimita un trapezio.", "Base 10, altezza media (2 + 4) ÷ 2."],
    solution: "10 × (2 + 4)÷2 = 30 m³.",
    plot: { ...curve([0, 10], [2, 4], "A (m²)"), domain: "Posizione (m)" }
  })],
  ["equazione", 3, 2, "Leggi il bilancio", 3, () => ({
    context: "L’acqua entra nella vasca e una parte esce dallo scarico.",
    data: "A = 2 m². Entrano 5 m³/s, escono 3 m³/s. A·h′ = Qᵢₙ − Qₒᵤₜ.",
    question: "Quanto vale h′ in questo istante?", response: numeric(1, "m/s", 0.01),
    hints: ["Prima trova il volume netto per secondo.", "h′ = (Qᵢₙ − Qₒᵤₜ)÷A.", "Calcola (5 − 3)÷2."],
    solution: "h′ = (5 − 3)÷2 = 1 m/s."
  })],
  ["eulero", 3, 3, "Un passo a mano", 4, (v) => {
    const h = 1 + (v % 3) * 0.5;
    return {
      context: "Nel prossimo mezzo secondo approssimi la pendenza con il valore di adesso.",
      data: `hₙ = ${f(h)} m, h′ₙ = 0,4 m/s, Δt = 0,5 s.`,
      question: "Quanto vale hₙ₊₁ col metodo di Eulero?", response: numeric(h + 0.2, "m", 0.008),
      hints: ["Somma al livello attuale il piccolo incremento.", "hₙ₊₁ = hₙ + Δt × h′ₙ.", `Calcola ${f(h)} + 0,5 × 0,4.`],
      solution: `${f(h)} + 0,2 = ${f(h + 0.2)} m. Il computer ripete lo stesso passo aggiornando la pendenza.`,
      experiment: "euler"
    };
  }],
  ["stabile", 3, 5, "Quanto grande può essere il passo?", 5, () => ({
    context: "Ogni passo costa tempo di calcolo. Vuoi un passo grande ma stabile.",
    data: "Per h′ = −2h, Eulero è asintoticamente stabile se |1 − 2Δt| < 1.",
    question: "Qual è il maggiore passo stabile tra questi?", response: choice(["0,50 s", "0,75 s", "1,00 s", "1,25 s"], 1),
    hints: ["La disuguaglianza è stretta.", "La soglia è Δt < 1 s.", "A Δt = 1 s il fattore è −1; le oscillazioni non decadono."],
    solution: "Tra le opzioni, 0,75 s è il più grande sotto 1 s. Il fattore è −0,5 e le oscillazioni si attenuano.",
    experiment: "stability"
  })],
  ["equilibrio", 3, 2, "Il livello che non cambia", 4, (v) => {
    const q = 6 + v % 3 * 2;
    return {
      context: "L’entrata è costante e lo scarico cresce con il livello.",
      data: `Entrano ${q} m³/s e lo scarico vale 2h m³/s.`,
      question: "A quale livello entrata e uscita si eguagliano?", response: numeric(q / 2, "m", 0.02),
      hints: ["All’equilibrio h′ = 0.", "Imponi Qᵢₙ = 2h.", `Dividi ${q} per 2.`],
      solution: `h* = ${q}÷2 = ${q / 2} m. Sopra l’equilibrio l’uscita prevale e il livello scende.`,
      experiment: "cascade"
    };
  }],
  ["torricelli", 3, 5, "Uno scarico non lineare", 5, () => ({
    context: "Confronti due scarichi che coincidono a un metro.",
    data: "Scarico lineare q = h. Scarico di Torricelli q = √h, con coefficienti normalizzati alle unità adottate.",
    question: "A h = 4 m, quale portata dà Torricelli?", response: numeric(2, "m³/s", 0.02),
    hints: ["Per Torricelli usa la radice.", "La portata cresce meno che nel modello lineare.", "√4 = 2."],
    solution: "Torricelli dà 2 m³/s; il modello lineare ne darebbe 4. Le curve si separano al variare del livello.",
    experiment: "torricelli"
  })],
  ["catena", 4, 3, "Celle come piccoli bacini", 4, () => ({
    context: "Una cella del canale è un piccolo bacino collegato alle due celle vicine.",
    data: "Flusso in entrata 3 m³/s, uscita 2 m³/s. Considera un passo di 0,5 s.",
    question: "Quanto volume guadagna quella cella?", response: numeric(0.5, "m³", 0.005),
    hints: ["Conta in entrata e in uscita.", "ΔV = Δt·(entrata − uscita).", "Fai 0,5 × (3 − 2)."],
    solution: "ΔV = +0,5 m³. La stessa uscita entra nella cella successiva: il bilancio globale si conserva.",
    experiment: "chain"
  })],
  ["neumann", 4, 2, "Il lato chiuso", 4, () => ({
    context: "Il tronco chiude una faccia del modello. L’acqua può scorrere lungo il tronco.",
    data: "La profondità accanto alla faccia è 0,20 m. Il flusso per metro di larghezza vale h·(u·n).",
    question: "Quanto vale il flusso di massa attraverso il lato chiuso?", response: numeric(0, "m²/s", 0.005),
    hints: ["Distingui lungo e attraverso.", "La condizione è u·n = 0.", "Il flusso normale vale h·(u·n)."],
    solution: "h·(u·n) = 0. Il modello cambia la condizione al contorno solo sulla parte bloccata.",
    experiment: "boundary"
  })],
  ["campo", 4, 4, "Dal profilo al campo", 4, () => ({
    context: "La superficie dell’acqua cambia in due direzioni.",
    data: "Nel punto indicato il gradiente è ∇η = (0,10; −0,20). Usi q = −K∇η con K positivo.",
    question: "Qual è il verso della componente x del flusso?", response: choice(["Verso x maggiore.", "Verso x minore.", "Componente x nulla."], 1),
    hints: ["Ti serve solo la prima componente.", "Il segno meno inverte il verso.", "Il gradiente x è +0,10; la componente del flusso è negativa."],
    solution: "qₓ = −0,10K < 0. Il flusso ha componente verso x minore.",
    experiment: "boundary"
  })],
  ["mesh", 4, 3, "Un tronco obliquo", 5, () => ({
    context: "Tre metodi risolvono lo stesso problema stazionario davanti a un tronco obliquo.",
    data: "Le differenze finite usano nodi regolari. I volumi finiti modificano l’apertura delle facce. La mesh P1 usa triangoli.",
    question: "Quale mesh rappresenta il lato obliquo con un bordo coincidente?", response: choice(["Differenze finite su griglia.", "Volumi finiti su griglia cartesiana.", "Elementi finiti P1 con mesh adattata."], 2),
    hints: ["Cerca dove i bordi seguono il rettangolo ruotato.", "Nei P1 i triangoli possono cambiare forma.", "La mesh adattata mette vertici proprio sui quattro lati del tronco."],
    solution: "Nella mesh P1 adattata il bordo del tronco è un bordo del dominio e la condizione di Neumann è naturale.",
    experiment: "mesh"
  })],
  ["calibra", 5, 5, "Scegli il parametro", 5, () => ({
    context: "Due sonde del modello Saint-Venant fanno da dati osservati. Provi tre valori di K nel modello diffusivo.",
    data: "La tabella riporta i quadrati dei due errori. Somma i valori di ogni riga.",
    question: "Quale valore di K dà la somma dei quadrati più piccola?", hints: ["Confronta tutti i candidati.", "Errore totale = errore₁² + errore₂².", "Somma le due colonne dei quadrati e scegli la riga col totale minore."],
    solution: "Il minimo del confronto è il modello con il residuo quadratico minore.",
    experiment: "calibration"
  })],
  ["villaggio", 5, 6, "Proteggi il villaggio", 4, () => ({
    context: "Hai un tronco e tre prove. Il modello semplice ti dà la profondità media nel riquadro. Saint-Venant verifica il progetto con fondo variabile.",
    data: "Il riquadro a valle è il villaggio. Il volume ammesso dipende dalla variante.",
    question: "Quanto volume arriverà nel riquadro con il tronco che hai scelto?",
    response: numeric(0, "m³", 0.025),
    hints: ["Verifica se il tronco attraversa il flusso o lo costeggia.", "Moltiplica area e profondità media, poi confronta col limite.", "Prova a disporre il tronco di traverso prima del riquadro e moltiplica i due valori mostrati dal modello semplice."],
    solution: "Il progetto vince se il volume misurato resta entro il limite e la previsione dista al massimo 0,025 m³.",
    experiment: "project"
  })]
];

export const journey = levels.map(([id, chapter, stage, name, depth, describe]) => ({ id: `mod-${id}`, chapter, stage, name, depth, describe, modelling: true }));
