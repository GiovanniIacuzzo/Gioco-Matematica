const formats = new Map();

export function number(value, digits = 1) {
  if (!Number.isFinite(value)) return "—";
  if (!formats.has(digits)) formats.set(digits, new Intl.NumberFormat("it-IT", { maximumFractionDigits: digits }));
  const rounded = Math.round(Math.abs(value) * 10 ** digits) / 10 ** digits;
  return formats.get(digits).format(rounded ? Math.sign(value) * rounded : 0);
}

export function measures(result) {
  const [near, far] = result.mills.map((mill) => mill.volume);
  const captured = result.enemies.reduce((sum, intake) => sum + intake.volume, 0);
  const delivered = result.mills.reduce((sum, mill) => sum + mill.volume, 0);
  return { near, far, captured, delivered, share: delivered ? 100 * far / delivered : null };
}

export function award(level, result, logs, accurate = false) {
  const values = measures(result);
  const target = level.minimum;
  const value = target && values[target.kind];
  const meetsMinimum = !target || (value >= target.value && (target.maximum === undefined || value <= target.maximum));
  const meetsProjection = !level.angleTask || logs.some(({ angle, length }) =>
    Math.abs(Math.sin(angle) * length) >= level.angleTask.span - 0.1);
  const meetsIntake = level.captureLimit === undefined || values.captured <= level.captureLimit;
  const meetsPosition = !level.positionTolerance || logs.some(({ x, y }) =>
    Math.abs(x - level.marker.x) <= level.positionTolerance &&
    Math.abs(y - level.marker.y) <= level.positionTolerance);
  const meetsMills = !(level.definition?.outlets ?? []).some(({ id, minimumVolume }) => minimumVolume &&
    (result.mills.find((mill) => mill.id === id)?.volume ?? 0) < minimumVolume);
  const won = meetsMills && !result.failure && result.score >= level.target && meetsMinimum && meetsIntake && meetsPosition && meetsProjection;
  return [won, won && result.score >= level.high, won && accurate];
}

export function vectorAt(spatial, point) {
  const { rows, cols, cellSize, depth, flowX, flowY } = spatial;
  const x = Math.max(0, Math.min(cols - 1, Math.floor(point.x / cellSize)));
  const y = Math.max(0, Math.min(rows - 1, Math.floor(point.y / cellSize)));
  const i = y * cols + x;
  return { x: flowX[i], y: flowY[i], magnitude: Math.hypot(flowX[i], flowY[i]), depth: depth[i] };
}

export function lesson(level, result, { point, log, attempts = [], last = [] } = {}) {
  const f = number;
  const { near, far, captured, delivered, share } = measures(result);
  switch (level.id) {
    case "piano":
      return { formula: point ? `P = (${f(point.x)}; ${f(point.y)})` : "P = (x; y)",
        text: "La prima coordinata misura lo spostamento verso destra. La seconda misura lo spostamento verso il basso, a partire dall’angolo in alto a sinistra." };
    case "angoli": {
      const angle = log?.angle ?? 0;
      const length = log?.length ?? level.definition.log.length;
      return { formula: `${f(angle * 180 / Math.PI)}° = ${f(angle, 2)} rad · Δx = ${f(length * Math.cos(angle))} · Δy = ${f(length * Math.sin(angle))}`,
        text: "Con un tronco di lunghezza L, le proiezioni valgono L·cos α e L·sin α. Ruota il tronco e osserva quanto attraversa il letto del ruscello." };
    }
    case "vettori": {
      const v = vectorAt(result.spatial, point ?? level.definition.source);
      return { formula: `q = (${f(v.x, 2)}; ${f(v.y, 2)}) · |q| = ${f(v.magnitude, 2)} u/s`,
        text: "Un vettore descrive quanto flusso va a destra e in basso, con segno negativo nel verso opposto. Il modulo si calcola con √(qₓ² + qᵧ²)." };
    }
    case "percentuali":
      return { formula: share === null ? "Quota lontano = 100 · Vₗ / (Vᵥ + Vₗ)" : `100 · ${f(far)} / ${f(delivered)} ≈ ${f(share)}%`,
        text: "Per misurare la quota del mulino lontano, dividi il suo volume per tutta l’acqua consegnata ai due mulini. La presa e l’acqua rimasta hanno una voce a parte nel bilancio." };
    case "bilancio":
      return { formula: `${f(result.injected)} ≈ ${f(delivered)} + ${f(captured)} + ${f(result.remaining)}${result.spilled ? " + " + f(result.spilled) : ""} u`,
        text: "L’acqua immessa si ritrova nei mulini, nella presa, nel ruscello e, se l’acqua esonda, nel campo. Il simbolo ≈ tiene conto dell’arrotondamento delle quantità mostrate." };
    case "pesi": {
      const weights = ["near", "far", "intake"].map((id) =>
        level.definition.outlets.find((outlet) => outlet.id === id).weight);
      const [a, b, c] = weights;
      return { formula: `${f(a, 2)} · ${f(near)} + ${f(b, 2)} · ${f(far)} − ${f(c, 2)} · ${f(captured)} ≈ ${f(result.score)} pt`,
        text: "Moltiplica il volume di ciascun mulino per il suo peso e somma i contributi. Sottrai il volume alla presa moltiplicato per la penalità." };
    }
    case "portata": {
      const prior = last.at(-2);
      const rate = result.mills[1].rate;
      const time = prior ? result.time - prior.time : 0;
      return { formula: time > 0
        ? `ΔV / Δt ≈ ${f(far - prior.far, 3)} / ${f(time, 2)} = ${f((far - prior.far) / time, 2)} u/s`
        : `q = dV/dt · Portata lontano ora: ${f(rate, 2)} u/s`,
        text: "La pendenza della curva del volume è la portata. Tra due istanti, ΔV diviso Δt dà la portata media di quell’intervallo." };
    }
    case "accumulo":
      return { formula: `Σ qᵢ · 0,05 s = ${f(far)} u al mulino lontano`,
        text: "Ogni passo aggiunge un rettangolo di area portata × durata. Sommando le aree ottieni il volume consegnato, l’equivalente discreto dell’integrale della portata." };
    default:
      return { formula: `${level.free ? "P = Σ (peso · volume) ·" : "P = Vᵥ + 3Vₗ − Vₚ ·"} Migliore: ${f(attempts.length ? Math.max(...attempts, result.score) : result.score)} pt`,
        text: "Posizione e angolo sono le variabili che puoi cambiare per alzare il punteggio, entro il budget. Il record è il migliore risultato che hai osservato finora." };
  }
}
