import { measures, number } from "./learning.mjs";

const prompts = {
  piano: ["far", "Quanta acqua arriverà al mulino lontano?", "u", 1],
  angoli: ["score", "Quanti punti otterrai con questo angolo?", "pt", 2],
  vettori: ["captured", "Quanta acqua raggiungerà la presa?", "u", 1],
  percentuali: ["share", "Che percentuale delle consegne andrà al mulino lontano?", "%", 2],
  bilancio: ["remaining", "Quanta acqua resterà nel ruscello?", "u", 3],
  pesi: ["score", "Quanti punti vale la tua distribuzione?", "pt", 2],
  portata: ["peak", "Quale sarà la portata massima al mulino lontano?", "u/s", 0.2],
  accumulo: ["far", "Quanta acqua accumulerà il mulino lontano?", "u", 1],
  ottimo: ["score", "Quale punteggio prevedi con questa disposizione?", "pt", 2]
};

const guides = {
  far: "Per stimare un volume, moltiplica una portata media plausibile per la durata in cui arriva acqua.",
  score: "Stima i volumi vicino, lontano e alla presa. Moltiplica ogni volume per il suo peso e sottrai la penalità.",
  captured: "Segui le frecce verso la presa. Se prevedi una portata media costante, volume = portata × tempo.",
  share: "Stima prima i due volumi. La quota lontano vale 100 × lontano ÷ (vicino + lontano).",
  remaining: "Calcola l’acqua immessa dalla portata della sorgente e dalla durata. Sottrai le consegne, la presa e l’eventuale acqua nel campo.",
  peak: "Un picco è la massima portata in un istante. Distinguilo dalla media, che vale volume totale diviso durata."
};

export function forecastFor(id) {
  const [kind, question, unit, floor] = prompts[id] ?? prompts.ottimo;
  return { kind, question, unit, floor, guide: guides[kind], tolerance: 15 };
}

export function parseForecast(raw, kind) {
  const text = raw.trim().replace(",", ".");
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) && (kind === "score" || value >= 0) &&
    (kind !== "share" || value <= 100) ? value : null;
}

export function actualForecast(kind, result, samples) {
  if (kind === "peak") return Math.max(0, ...samples.map(({ farRate }) => farRate));
  return measures(result)[kind] ?? result[kind] ?? null;
}

export function compareForecast(info, predicted, actual) {
  if (actual === null || !Number.isFinite(actual)) return null;
  const absolute = Math.abs(predicted - actual);
  const relative = actual === 0 ? (absolute === 0 ? 0 : null) : 100 * absolute / Math.abs(actual);
  const permitted = Math.max(info.floor, Math.abs(actual) * info.tolerance / 100);
  return { absolute, relative, permitted, good: absolute <= permitted + 1e-9 };
}

export function explainForecast(info, predicted, actual, error) {
  if (!error) return "Quota non definita: entrambi i mulini hanno ricevuto zero.";
  const ratio = error.relative === null ? "Errore relativo non definito: il risultato è zero."
    : `Errore relativo: ${number(error.absolute, 2)} ÷ |${number(actual, 2)}| ≈ ${number(error.relative)}%.`;
  return `Previsto ${number(predicted, 2)} ${info.unit}, misurato ${number(actual, 2)} ${info.unit}. |${number(predicted, 2)} − (${number(actual, 2)})| ≈ ${number(error.absolute, 2)} ${info.unit}. ${ratio} Margine stella: ${number(error.permitted, 2)} ${info.unit}.`;
}

export function eventText(event) {
  const when = `A ${number(event.time, 2)} s`;
  if (event.kind === "surge") return `${when} arriva la piena: sorgente a ${number(event.value)} u/s.`;
  if (event.kind === "break") return `${when} cede il tronco: Δh ${number(event.value, 2)} supera ${number(event.limit, 2)}. Cerca di ridurre il dislivello lasciando un varco.`;
  if (event.kind === "flood") return `${when} il campo si allaga: ${number(event.value, 2)} u oltre la soglia ${number(event.limit, 2)}. Confronta il volume in ingresso con quello che il ramo riesce a smaltire.`;
  return `${when} il mulino si ferma: portata sotto ${number(event.limit, 2)} u/s per ${number(event.duration)} s. Cerca un intervallo in cui la curva del volume rimane quasi piatta.`;
}
