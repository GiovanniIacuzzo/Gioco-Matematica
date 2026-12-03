import { elbow, networkFor } from "./networks.mjs";
import { firstLevel } from "./first.mjs";
import { seededDefinition } from "./generated.mjs";

export const chapters = ["Sulle sponde", "Verso i mulini", "La corrente cambia"];
const tutorial = { ...firstLevel.log, x: 505, y: 150, angle: Math.PI / 2 };
const opening = { ...firstLevel, maxLogs: 1, log: { ...firstLevel.log, angle: 0 } };

const pressure = { limit: 0.88 };
function risky(definition, hazards) {
  return { ...definition, hazards: { pressure, ...hazards } };
}

const weighted = seededDefinition("ghiaia", 0, 2);
weighted.outlets = weighted.outlets.map((outlet) => ({ ...outlet,
  weight: ({ near: 1, far: 3.5, intake: 1.25 })[outlet.id] }));

export const campaign = [
  { id: "piano", chapter: 0, name: "Un punto sul fiume", concept: "Coordinate cartesiane", tool: "grid",
    mission: "Trova le coordinate della consegna sulla griglia, poi metti il tronco di traverso.",
    definition: opening, marker: tutorial, positionTolerance: 30, target: 68, high: 93, par: 1,
    programme: "Piano cartesiano, coppie ordinate, orientamento degli assi.",
    question: "Che cosa cambia se scambi x e y? In quale direzione cresce y sulla mappa?" },
  { id: "angoli", chapter: 0, name: "Di traverso", concept: "Angoli e trigonometria", tool: "grid",
    mission: "Ruota il tronco vicino alla presa. Cerca un angolo che cambi il percorso dell’acqua.",
    definition: elbow(opening), marker: tutorial, angleTask: { span: 50 }, target: 84, high: 106, par: 1,
    programme: "Gradi, radianti, seno e coseno come proiezioni.",
    question: "Perché la proiezione orizzontale è negativa oltre i 90°? A 90° quale proiezione si annulla?" },
  { id: "vettori", chapter: 0, name: "Segui le frecce", concept: "Componenti e modulo", tool: "vectors",
    mission: "Esplora la corrente con le frecce. Devi deviare l’acqua che punta verso la presa.",
    definition: seededDefinition("ardesia", 0, 2), target: 68, high: 79, par: 1,
    programme: "Vettori nel piano, componenti cartesiane e teorema di Pitagora.",
    question: "Due vettori con lo stesso modulo possono spingere l’acqua in versi opposti?" },
  { id: "percentuali", chapter: 1, name: "Una parte più grande", concept: "Proporzioni e percentuali", tool: "water",
    mission: "Bilancia le consegne. Una quota troppo alta vale quanto una quota troppo bassa.",
    definition: seededDefinition("quarzo", 0, 2), target: 58, high: 80, par: 1,
    minimum: { kind: "share", value: 29, maximum: 36 },
    programme: "Rapporti, percentuali e scelta del denominatore.",
    question: "Il 30% di poca acqua può essere meno del 20% di molta acqua? Come lo vedi in partita?" },
  { id: "bilancio", chapter: 1, name: "Dov’è finita l’acqua?", concept: "Conservazione e bilancio", tool: "water",
    mission: "Proteggi l’acqua dalla presa e poi rintraccia tutte le unità immesse nel bilancio.",
    definition: risky(seededDefinition("muschio", 1, 2), { flood: { x: 235, y: 233, radius: 32, depth: 0.25, limit: 3 } }), target: 45, high: 66, par: 1, captureLimit: 22,
    programme: "Conservazione, somme, residuo ed errore di arrotondamento.",
    question: "Come si ricava l’acqua rimasta conoscendo le altre tre quantità?" },
  { id: "pesi", chapter: 1, name: "Ogni goccia vale", concept: "Punteggio lineare pesato", tool: "water",
    mission: "Ogni unità vale 1 punto al vicino, 3,5 al lontano. La presa costa 1,25 punti per unità.",
    definition: weighted, target: 59, high: 73, par: 1,
    programme: "Combinazioni lineari, coefficienti, variazioni marginali.",
    question: "Che cosa succede al punteggio se sposti una unità dal vicino al lontano? E dalla presa al lontano?" },
  { id: "portata", chapter: 2, name: "Il ritmo della ruota", concept: "Portata e pendenza", tool: "chart",
    mission: "Fai arrivare più acqua al mulino lontano. Osserva dove la sua curva si fa ripida.",
    definition: risky(networkFor(seededDefinition("quarzo", 0, 2), "stagno"), { wheel: { outlet: 1, from: 8, rate: 0.30, duration: 2 } }), target: 91, high: 94, par: 1,
    minimum: { kind: "far", value: 13 },
    programme: "Tasso di variazione, pendenza, derivata come interpretazione di un grafico.",
    question: "Quando la portata è zero, che forma ha la curva del volume accumulato?" },
  { id: "accumulo", chapter: 2, name: "L’area sotto l’acqua", concept: "Volume e integrale", tool: "chart",
    mission: "Sostieni la portata nel tempo. Fai crescere l’area sotto la curva del mulino lontano.",
    definition: networkFor(seededDefinition("ardesia", 0, 2), "ansa-lunga"), target: 77, high: 81, par: 1,
    minimum: { kind: "far", value: 6 },
    programme: "Somme di rettangoli, integrale come accumulo, unità di misura.",
    question: "Una portata piccola ma costante può dare più volume di un picco breve?" },
  { id: "ottimo", chapter: 2, name: "Maestri del ruscello", concept: "Ottimizzazione con vincoli", tool: "attempts",
    mission: "Confronta i tuoi tentativi. Usa bene il budget e cerca una disposizione sempre più efficace.",
    definition: risky(seededDefinition("ansa", 0, 3), { surge: { at: 6, factor: 1.10 } }), target: 90, high: 94, par: 2,
    programme: "Funzione obiettivo, variabili decisionali, vincoli e ricerca di soluzioni.",
    question: "Migliorare un tentativo dimostra che hai trovato il massimo globale? Come cercheresti ancora?" }
].map((card) => ({
  ...card,
  definition: {
    ...card.definition,
    width: card.definition.width + card.chapter * 50,
    height: card.definition.height + card.chapter * 20
  }
}));
