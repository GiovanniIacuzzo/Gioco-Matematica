import { math } from "./math-display.mjs";
import { journey } from "../levels/journey.mjs";
import { number } from "../core/learning.mjs";
import { drawChart } from "./charts.mjs";

const balanceColors = ["#71d9ca", "#f7c875", "#f39986", "#8e9abb", "#e7a9fa"];
const balanceLabels = ["Mulino vicino", "Mulino lontano", "Presa", "Nel ruscello", "Tracimato"];
export function balanceFigure(result) {
  const items = [...result.mills, ...result.enemies, { label: "Nel ruscello", volume: result.remaining }];
  if (result.spilled) items.push({ label: "Tracimato", volume: result.spilled });
  const figure = document.createElement("div");
  const bar = document.createElement("div");
  bar.className = "balance-track";
  bar.setAttribute("aria-hidden", "true");
  const key = document.createElement("div");
  key.className = "balance-key";
  items.forEach(({ label: name, volume: value }, i) => {
    const color = balanceColors[i % balanceColors.length];
    const span = document.createElement("span");
    span.style.flex = String(value);
    span.style.backgroundColor = color;
    bar.append(span);
    const label = document.createElement("span");
    label.style.color = color;
    label.textContent = `${name ?? balanceLabels[i]} ${number(value)} u`;
    key.append(label);
  });
  figure.append(bar, key);
  return figure;
}

export function celebrate(panel, reduced) {
  if (reduced.matches) return;
  for (let i = 0; i < 22; i += 1) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.setAttribute("aria-hidden", "true");
    const angle = i * Math.PI * 2 / 22;
    spark.style.setProperty("--dx", `${Math.cos(angle) * (75 + i % 5 * 16)}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * (60 + i % 5 * 13)}px`);
    spark.style.backgroundColor = balanceColors[i % balanceColors.length];
    spark.addEventListener("animationend", () => spark.remove(), { once: true });
    panel.append(spark);
    setTimeout(() => spark.remove(), 1000);
  }
}

export function openBook($, progress, campaign) {
  const entries = campaign.filter(({ id }) => progress.levels[id]?.sheet);
  const empty = document.createElement("p");
  empty.textContent = "Le schede si sbloccano quando raggiungi l’obiettivo di un livello.";
  const modelEntries = journey.filter(({ id }) => progress.journey?.records?.[id]?.sheet).map((card) => {
    const section = document.createElement("article");
    section.className = "card";
    const title = document.createElement("h3");
    title.textContent = card.name;
    const formula = document.createElement("p");
    formula.className = "formula";
    formula.textContent = progress.journey.records[card.id].sheet.formula;
    const text = document.createElement("p");
    text.textContent = progress.journey.records[card.id].sheet.text;
    const notation = progress.journey.records[card.id].sheet.tex;
    section.append(title);
    if (typeof notation === "string" && notation.length <= 400) {
      const rendered = document.createElement("p");
      rendered.className = "formula";
      math(rendered, notation);
      section.append(rendered);
    }
    section.append(formula, text);
    return section;
  });
  const result = [...modelEntries, ...entries.map((item) => makeCard(item, progress))];
  $("book-entries").replaceChildren(...(result.length ? result : [empty]));
  $("book").showModal();
}

function makeCard(item, progress) {
  const record = progress.levels[item.id];
  const section = document.createElement("article");
  section.className = "card";
  const heading = document.createElement("h3");
  heading.textContent = `${item.concept} · ${item.name}`;
  const formula = document.createElement("p");
  formula.className = "formula";
  formula.textContent = record.sheet.formula;
  const explanation = document.createElement("p");
  explanation.textContent = record.sheet.text;
  section.append(heading, formula, explanation);
  const figure = document.createElement("figure");
  if (item.tool === "chart" || item.tool === "attempts") {
    const chart = document.createElement("canvas");
    chart.style.cssText = "width:100%;height:100px";
    figure.append(chart);
    const mode = item.tool === "attempts" ? "attempts" : item.id === "portata" ? "volume" : "flow";
    requestAnimationFrame(() => drawChart(chart, record.graph.map(([time, near, far, nearRate, farRate]) =>
      ({ time, near, far, nearRate, farRate })), mode, record.attempts));
  } else if (item.tool === "water") {
    const [near, far, captured, remaining] = record.values;
    figure.append(balanceFigure({ mills: [{ volume: near }, { volume: far }], enemies: [{ volume: captured }], remaining }));
  } else {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 180 64");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "3");
    path.setAttribute("d", item.id === "piano" ? "M14 54V8H168M85 8V43H14M79 43H91M85 37V49"
      : "M14 12H154V54H14M14 12L142 49M142 49L127 34M142 49L121 51");
    svg.append(path);
    figure.append(svg);
  }
  const caption = document.createElement("figcaption");
  caption.textContent = item.tool === "grid" || item.tool === "vectors" ? "Schema degli assi e delle proiezioni" : "Dati della prova";
  figure.append(caption);
  section.append(figure);
  if (progress.teacher) {
    const note = document.createElement("p");
    note.className = "teacher-note";
    note.textContent = `${item.programme} Domanda: ${item.question}`;
    section.append(note);
  }
  return section;
}

