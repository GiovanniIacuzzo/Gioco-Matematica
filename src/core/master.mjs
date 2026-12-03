import { compileLevel } from "./level.mjs";

export const defaultPin = "2468";
const plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const bounded = (value, min, max, fallback) => Number.isFinite(value) && value >= min && value <= max ? value : fallback;
const cleanText = (value, length) => typeof value === "string" ? value.trim().slice(0, length) : "";

export function levelSettings(raw = {}) {
  const value = plain(raw) ? raw : {};
  return {
    days: Math.floor(bounded(value.days, 1, 10, 3)),
    timer: value.timer === true,
    seconds: Math.floor(bounded(value.seconds, 10, 600, 60)),
    aids: value.aids !== false,
    tolerance: bounded(value.tolerance, 0, 100, 15),
    depth: [3, 4, 5].includes(value.depth) ? value.depth : 5,
    question: cleanText(value.question, 280),
    answer: Number.isFinite(value.answer) ? value.answer : null
  };
}

export function customCard(card) {
  if (!plain(card) || !/^custom-[a-z0-9-]{1,60}$/.test(card.id) || !Number.isFinite(card.target) ||
      !plain(card.definition) || card.definition.width > 1400 || card.definition.height > 1000 ||
      card.definition.cellSize < 5 || card.definition.steps > 480 || card.definition.terrain?.length > 100 ||
      card.definition.outlets?.length > 12 || card.definition.maxLogs > 4) {
    throw new RangeError("Definizione del livello personalizzato non valida.");
  }
  const level = compileLevel(card.definition);
  if (level.outlets.filter(({ kind }) => kind === "mill").length < 2) throw new RangeError("Servono almeno due mulini.");
  return {
    id: card.id, name: cleanText(card.name, 65) || "Mappa personale", concept: "Una sfida del docente",
    mission: cleanText(card.mission, 280) || "Tocca la mappa, formula una previsione e prova il tuo modello.",
    chapter: 0, tool: "water", programme: "Confronto tra misura e previsione.", question: "Quale dato useresti per motivare la tua scelta?",
    target: card.target, high: card.target + 5, custom: true, definition: structuredClone(card.definition)
  };
}

export function masterSettings(raw) {
  const value = plain(raw) ? raw : {};
  const levels = plain(value.levels) ? Object.fromEntries(Object.entries(value.levels)
    .filter(([id]) => /^[a-z][a-z0-9-]{0,80}$/.test(id))
    .map(([id, settings]) => [id, levelSettings(settings)])) : {};
  return {
    pinHash: /^[a-f0-9]{64}$/.test(value.pinHash ?? "") ? value.pinHash : null,
    all: value.all === true,
    levels,
    custom: Array.isArray(value.custom) ? value.custom.slice(0, 30).flatMap((card) => {
      try { return [customCard(card)]; } catch { return []; }
    }) : []
  };
}

export async function hashPin(pin) {
  if (!/^\d{4,8}$/.test(pin)) throw new RangeError("Il PIN deve avere da 4 a 8 cifre.");
  const data = new TextEncoder().encode(`ruscello-docente:${pin}`);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return [...hash].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function resetMaster(progress, scope, id) {
  if (scope === "all") {
    delete progress.classroom;
    delete progress.journey;
    progress.levels = {};
    progress.teacher = false;
    progress.master = masterSettings(null);
  } else if (scope === "progress") {
    for (const record of Object.values(progress.journey?.records ?? {})) {
      record.used = 0;
      record.variant = 0;
      record.won = false;
    }
    for (const record of Object.values(progress.levels)) {
      delete record.season;
      delete record.stars;
      delete record.attempts;
    }
  } else if (scope === "book") {
    for (const record of Object.values(progress.journey?.records ?? {})) delete record.sheet;
    for (const record of Object.values(progress.levels)) {
      delete record.sheet;
      delete record.values;
      delete record.graph;
    }
  } else if (scope === "level") {
    delete progress.levels[id];
    if (progress.journey?.records) delete progress.journey.records[id];
  }
  else if (scope === "class") {
    for (const team of progress.classroom?.teams ?? []) {
      team.record = {};
      team.trials = [];
      team.done = false;
    }
  }
}

export function moveFixture(definition, key, x, y) {
  const copy = structuredClone(definition);
  const fixture = key === "source" ? copy.source : copy.outlets.find((outlet) => outlet.id === key);
  if (!fixture || !Number.isFinite(x) || !Number.isFinite(y)) throw new RangeError("Scegli coordinate valide.");
  const original = { x: fixture.x, y: fixture.y };
  const transform = (point) => point.x === original.x && point.y === original.y ? { ...point, x, y } : point;
  copy.terrain = copy.terrain.map((edge) => ({ ...edge, from: transform(edge.from), to: transform(edge.to) }));
  if (key === "source") copy.source = transform(fixture);
  else copy.outlets = copy.outlets.map((outlet) => outlet.id === key ? transform(outlet) : outlet);
  return copy;
}
