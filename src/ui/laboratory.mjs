import { labEquations, math, sampleText } from "./math-display.mjs";
import { fmt as format } from "./valley-trace.mjs";
const number = (value, digits) => Number.isFinite(value) ? format(value, digits) : "—";

const experiments = {
  tank: {
    knob: ["Passo Δt (s)", 0.025, 3, 0.025, 0.2],
    equation: "A·dh/dt = Q − k·h",
    guide: "La curva chiara è la soluzione esponenziale. I punti colorati avanzano per passi di Eulero. Aumenta il passo e osserva oscillazioni e perdita di positività."
  },
  diffusion: {
    knob: ["Numero di celle", 32, 256, 32, 96],
    equation: "∂h/∂t + ∂q/∂x = 0, q = −K·∂h/∂x",
    guide: "Un rilievo gaussiano si allarga. Sulla griglia uniforme, la differenza centrale produce lo stesso aggiornamento dei volumi finiti. Raddoppia le celle e confronta l’errore."
  },
  dam: {
    knob: ["Celle longitudinali", 80, 320, 80, 160],
    equation: "∂h/∂t + ∇·(h u) = 0 · Flusso di Rusanov",
    guide: "Una diga si apre su fondo piatto e a valle asciutto. La curva di Ritter è la soluzione di riferimento fino a quando il fronte non raggiunge il bordo."
  },
  lake: {
    knob: ["Celle longitudinali", 20, 80, 20, 40],
    equation: "η = h + z costante, u = 0",
    guide: "Ricostruzione idrostatica su fondo irregolare. Le correzioni di pressione compensano il termine del fondo, anche vicino alla riva asciutta."
  },
  wall: {
    knob: ["Angolo del tronco (°)", 0, 180, 5, 65],
    equation: "∂h/∂t + ∇·(h u) = S",
    guide: "Il colore rappresenta la profondità e le frecce la quantità di moto. La parete taglia le facce della griglia: sulla parte coperta il flusso normale è zero."
  },
  fem: {
    knob: ["Angolo del tronco (°)", 0, 180, 5, 35],
    equation: "∇·(K∇η) = 0",
    guide: "Stesso rettangolo e stessi valori ai bordi sinistro e destro. Nella mesh P1 i triangoli seguono il tronco obliquo. A destra l’ostacolo è campionato sui nodi della griglia."
  },
  verification: {
    equation: "p = log(E grosso / E fine) ÷ log(2)",
    guide: "Ogni riga dimezza il passo o raddoppia le celle. Un ordine 1 indica circa metà errore. Un ordine 2 indica circa un quarto."
  }
};

const exp = (n) => Number.isFinite(n) ? n.toExponential(3).replace(".", ",") : "—";

function preparePlot(canvas) {
  const width = Math.max(10, Math.round(canvas.clientWidth));
  const height = Math.max(10, Math.round(canvas.clientHeight));
  const dpi = devicePixelRatio || 1;
  canvas.width = width * dpi;
  canvas.height = height * dpi;
  const context = canvas.getContext("2d");
  context.scale(dpi, dpi);
  context.fillStyle = "#132b27";
  context.fillRect(0, 0, width, height);
  return { context, width, height };
}

function curve(canvas, result, xUnit, yUnit) {
  const { context: c, width, height } = preparePlot(canvas);
  const x = (n) => 40 + (n - result.x[0]) / (result.x.at(-1) - result.x[0] || 1) * (width - 65);
  const top = Math.max(0.1, ...result.reference, ...result.values);
  const bottom = Math.min(0, ...result.reference, ...result.values);
  const y = (n) => height - 33 - (n - bottom) / (top - bottom) * (height - 53);
  c.font = "12px system-ui";
  c.fillStyle = "#dce9d5";
  c.fillText(`${number(top, 2)} ${yUnit}`, 7, 15);
  c.fillText(`${number(result.x[0], 2)} ${xUnit}`, 40, height - 9);
  c.textAlign = "right";
  c.fillText(`${number(result.x.at(-1), 2)} ${xUnit}`, width - 18, height - 9);
  c.textAlign = "left";
  c.strokeStyle = "#6f8f80";
  c.beginPath(); c.moveTo(40, 20); c.lineTo(40, height - 33); c.lineTo(width - 23, height - 33); c.stroke();
  for (const [i, values] of [result.reference, result.values].entries()) {
    c.strokeStyle = i ? "#ffcd76" : "#b9e8e4";
    c.lineWidth = i ? 2 : 1.4;
    c.setLineDash(i ? [] : [5, 4]);
    c.beginPath();
    for (const [index, value] of values.entries()) {
      if (!Number.isFinite(value)) continue;
      if (index) c.lineTo(x(result.x[index]), y(value));
      else c.moveTo(x(result.x[index]), y(value));
    }
    c.stroke();
    if (i && values.length <= 60) {
      c.fillStyle = "#ffcd76";
      for (const [index, value] of values.entries()) {
        if (Number.isFinite(value)) c.fillRect(x(result.x[index]) - 2, y(value) - 2, 4, 4);
      }
    }
  }
  canvas.setAttribute("aria-label", `Confronto fra calcolo e riferimento. Errore ${exp(result.error)}.`);
}

function shade(value) {
  const t = Math.max(0, Math.min(1, value));
  return `rgb(${Math.round(30 + 110 * t)} ${Math.round(64 + 125 * t)} ${Math.round(79 + 90 * t)})`;
}

function field(canvas, state) {
  const { context: c, width, height } = preparePlot(canvas);
  const dx = (width - 24) / state.cols, dy = (height - 24) / state.rows;
  const maximum = Math.max(0.001, ...state.depth);
  for (const [i, depth] of state.depth.entries()) {
    const col = i % state.cols, row = Math.floor(i / state.cols);
    const x = 12 + col * dx, y = 12 + row * dy;
    c.fillStyle = depth > 1e-8 ? shade(depth / maximum) : "#71644a";
    c.fillRect(x, y, dx + 0.4, dy + 0.4);
    if (state.east[i] < 0.99 || state.south[i] < 0.99) {
      c.strokeStyle = "#ffba76";
      c.lineWidth = 2;
      if (state.east[i] < 0.99) {
        c.beginPath(); c.moveTo(x + dx, y); c.lineTo(x + dx, y + dy); c.stroke();
      }
      if (state.south[i] < 0.99) {
        c.beginPath(); c.moveTo(x, y + dy); c.lineTo(x + dx, y + dy); c.stroke();
      }
    }
    if (col % 4 === 2 && row % 4 === 2 && Math.hypot(state.momentumX[i], state.momentumY[i]) > 0.007) {
      c.save();
      c.translate(x + dx / 2, y + dy / 2);
      c.rotate(Math.atan2(state.momentumY[i], state.momentumX[i]));
      c.strokeStyle = "#e7f2e7";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-4, 0); c.lineTo(5, 0); c.lineTo(2, -2);
      c.moveTo(5, 0); c.lineTo(2, 2); c.stroke();
      c.restore();
    }
  }
  canvas.setAttribute("aria-label", `Campo di profondità. Colore più chiaro per profondità maggiore. Massimo ${number(maximum, 3)} metri.`);
}

function meshes(first, second, third, result) {
  const { mesh, raster, volumes } = result;
  const a = preparePlot(first);
  const b = preparePlot(second);
  const d = preparePlot(third);
  const locate = ({ width, height }, [x, y]) => [12 + x / mesh.width * (width - 24), 12 + y / mesh.height * (height - 24)];
  for (const triangle of mesh.triangles) {
    a.context.fillStyle = shade(triangle.reduce((sum, i) => sum + mesh.values[i] / 3, 0));
    a.context.strokeStyle = "#203a37";
    a.context.lineWidth = 0.5;
    a.context.beginPath();
    triangle.map((i) => locate(a, mesh.nodes[i])).forEach(([x, y], i) => {
      if (i) a.context.lineTo(x, y);
      else a.context.moveTo(x, y);
    });
    a.context.closePath(); a.context.fill(); a.context.stroke();
  }
  for (const [view, field] of [[b, raster], [d, volumes]]) {
    const dx = (view.width - 24) / field.nx, dy = (view.height - 24) / field.ny;
    field.nodes.forEach((point, i) => {
      const [x, y] = locate(view, point);
      view.context.fillStyle = field.solid[i] ? "#132b27" : shade(field.values[i]);
      view.context.fillRect(x - dx / 2 + 0.4, y - dy / 2 + 0.4, dx - 0.8, dy - 0.8);
    });
  }
  first.setAttribute("aria-label", "Elementi finiti: triangoli adattati al contorno.");
  second.setAttribute("aria-label", "Differenze finite: celle escluse a scalini.");
  third.setAttribute("aria-label", "Volumi finiti: apertura parziale delle facce.");
}

export function createLaboratory($) {
  let worker, latest, pending, sequence = 0;
  let kind = "tank";
  let replica, drawn, loading = false;
  const supportsScene = () => ["wall", "lake"].includes(kind);
  async function renderReplica() {
    if (!supportsScene() || !latest || !worker) return;
    if (!replica && !loading) {
      loading = true;
      const owner = worker;
      try {
        const { createDiorama } = await import("../render/diorama.mjs");
        if (worker === owner) replica = createDiorama($("lab-diorama"), { compact: true });
      } catch {
        // The numerical planimetry remains available.
      } finally {
        loading = false;
      }
    }
    if (!replica || !supportsScene() || !latest || latest === drawn) return;
    $("lab-diorama-shell").hidden = false;
    replica.use(latest, kind === "wall" && $("lab-wall").checked ? latest.log : null);
    drawn = latest;
  }

  $("lab-lens").addEventListener("click", () => {
    const on = $("lab-lens").getAttribute("aria-pressed") !== "true";
    $("lab-lens").setAttribute("aria-pressed", String(on));
    replica?.lens(on);
    $("lab-sample").textContent = on ? "Tocca una cella o premi Invio per misurarla." : "";
  });
  $("lab-diorama").addEventListener("model-sample", ({ detail }) => { $("lab-sample").textContent = sampleText(detail); });

  function table(groups) {
    $("lab-orders").replaceChildren(...groups.map(({ label, grid, benchmark, rows }) => {
      const t = document.createElement("table");
      const title = t.createCaption();
      title.textContent = label;
      const heading = t.createTHead().insertRow();
      for (const label of [grid, benchmark, "Ordine p", "Bilancio (m³)"]) {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.textContent = label;
        heading.append(cell);
      }
      const body = t.createTBody();
      for (const item of rows) {
        const row = body.insertRow();
        for (const value of [number(item.size, 3), exp(item.error), number(item.order, 3), exp(item.massError)]) {
          row.insertCell().textContent = value;
        }
      }
      return t;
    }));
  }

  function paint() {
    if (!latest || !worker) return;
    if (kind === "verification") { table(latest); return; }
    if (kind === "fem") meshes($("lab-plot"), $("lab-plot-2"), $("lab-plot-3"), latest);
    else if (["wall", "lake"].includes(kind)) field($("lab-plot"), latest);
    else curve($("lab-plot"), latest, kind === "tank" ? "s" : "m", "m");
  }

  function update() {
    clearTimeout(pending);
    const id = ++sequence;
    const value = $("lab-slider").valueAsNumber;
    $("lab-value").textContent = number(value, 3);
    const wall = $("lab-wall").checked && ["wall", "fem"].includes(kind);
    const boundary = kind === "wall" ? String.raw`\mathbf u\cdot\mathbf n=0` : String.raw`K\partial_n\eta=0`;
    math($("lab-equation"), labEquations[kind] + (wall ? String.raw`\qquad\boxed{${boundary}}\;\text{al tronco}` : ""));
    $("lab-measure").textContent = "Calcolo in corso…";
    pending = setTimeout(() => worker?.postMessage({ id, kind, value, method: $("lab-method").value,
      unsafe: $("lab-unsafe").checked, wall: $("lab-wall").checked }), 65);
  }

  function choose() {
    kind = $("lab-kind").value;
    latest = null;
    $("lab-diorama-shell").hidden = true;
    $("lab-orders").replaceChildren();
    const item = experiments[kind];
    $("lab-slider-label").hidden = !item.knob;
    if (item.knob) {
      const [label, min, max, step, value] = item.knob;
      $("lab-variable").textContent = label;
      Object.assign($("lab-slider"), { min, max, step, value });
    }
    $("lab-method-label").hidden = kind !== "diffusion";
    $("lab-unsafe-label").hidden = !["diffusion", "dam"].includes(kind);
    $("lab-unsafe").checked = false;
    $("lab-wall-label").hidden = !["wall", "fem"].includes(kind);
    $("lab-figures").hidden = kind === "verification";
    $("lab-compare").hidden = $("lab-compare-vf").hidden = kind !== "fem";
    $("lab-guide").textContent = item.guide;
    $("lab-caption").textContent = kind === "fem" ? "Elementi finiti P1 · bordo adattato" : ["wall", "lake"].includes(kind)
      ? "Profondità: scuro = poco profondo · chiaro = più profondo" : "Linea tratteggiata: riferimento · linea oro: calcolo";
    update();
  }

  $("lab-kind").addEventListener("change", choose);
  for (const id of ["lab-method", "lab-unsafe", "lab-wall", "lab-slider"]) $(id).addEventListener("input", update);
  new ResizeObserver(paint).observe($("lab-figures"));
  return {
    open() {
      if (worker) return;
      worker = new Worker(new URL("../sim/lab-worker.mjs", import.meta.url), { type: "module" });
      worker.addEventListener("message", ({ data }) => {
        if (data.id !== sequence) return;
        if (data.error) { $("lab-measure").textContent = data.error; return; }
        latest = data.result;
        if (latest.unstable) $("lab-measure").textContent = typeof latest.unstable === "string" ? latest.unstable
          : "Calcolo interrotto: il passo ha prodotto una profondità negativa.";
        else if (kind === "diffusion" && $("lab-unsafe").checked) $("lab-measure").textContent =
          `Passo fuori soglia (K·Δt/Δx² > ½). I valori sono ancora non negativi all’ultimo campione · errore L¹ ${exp(latest.error)}.`;
        else if (kind === "verification") $("lab-measure").textContent = "Misure calcolate sui quattro raffinamenti di ogni esperimento.";
        else if (kind === "fem") $("lab-measure").textContent = `${latest.mesh.triangles.length} triangoli · residuo P1 ${exp(latest.mesh.residual)} · residuo DF ${exp(latest.raster.residual)} · residuo VF ${exp(latest.volumes.residual)}`;
        else if (kind === "lake") $("lab-measure").textContent = `Variazione massima h ${exp(latest.error)} m · momento massimo ${exp(latest.momentum)} m²/s · bilancio ${exp(latest.massError)} m³`;
        else if (kind === "wall") $("lab-measure").textContent = `Bilancio ${exp(latest.massError)} m³ · CFL massimo ${number(latest.cflPeak, 3)} · ${latest.steps} passi`;
        else $("lab-measure").textContent = `Errore ${exp(latest.error)}${kind === "tank" ? " m" : " (L¹)"}${kind === "dam"
          ? ` · bilancio ${exp(latest.massError)} m³ · CFL massimo ${number(latest.cflPeak, 3)}` : ""}`;
        paint();
        renderReplica();
      });
      worker.addEventListener("error", () => { $("lab-measure").textContent = "Il Worker del Laboratorio non risponde."; });
      choose();
    },
    close() {
      sequence += 1;
      clearTimeout(pending);
      worker?.terminate();
      worker = null;
      replica?.destroy();
      replica = drawn = null;
      $("lab-lens").setAttribute("aria-pressed", "false");
      $("lab-sample").textContent = "";
      $("lab-diorama-shell").hidden = true;
    }
  };
}
