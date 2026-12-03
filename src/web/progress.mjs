import { masterSettings } from "../core/master.mjs";

export const progressKey = "ruscello-percorso-v1";
export const progressVersion = 3;

const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const finite = (value) => Number.isFinite(value);

function cleanRecord(record, keepPredictionStar) {
  if (!object(record)) return {};
  const next = { ...record };
  if (Array.isArray(record.stars)) {
    next.stars = [0, 1, 2].map((i) => Boolean(record.stars[i]) && (i !== 2 || keepPredictionStar));
  } else delete next.stars;
  if (Array.isArray(record.attempts)) next.attempts = record.attempts.filter(finite).slice(-12);
  else delete next.attempts;
  if (object(record.season)) {
    const { used, probes, variant, deadline, help } = record.season;
    if ([used, probes, variant].every((n) => Number.isSafeInteger(n) && n >= 0)) {
      next.season = { used: Math.min(10, used), probes: Math.min(6, probes), variant,
        deadline: finite(deadline) && deadline > 0 ? deadline : 0, help: help === true };
    } else delete next.season;
  } else delete next.season;
  if (!object(next.sheet) || typeof next.sheet.formula !== "string" || typeof next.sheet.text !== "string") {
    delete next.sheet;
  } else {
    if (!Array.isArray(next.values) || next.values.length !== 4 || !next.values.every(finite)) {
      next.values = [0, 0, 0, 0];
    }
    if (!Array.isArray(next.graph)) next.graph = [];
    else next.graph = next.graph.filter((row) => Array.isArray(row) && row.length === 5 && row.every(finite));
  }
  return next;
}

export function migrateProgress(raw) {
  const empty = { schemaVersion: progressVersion, levels: {}, teacher: false, master: masterSettings(null) };
  if (!object(raw) || (raw.schemaVersion ?? 0) > progressVersion) return empty;
  const keepPredictionStar = raw.rules === 2 || (raw.schemaVersion ?? 0) >= 3;
  const levels = object(raw.levels) ? Object.fromEntries(Object.entries(raw.levels)
    .filter(([id]) => /^[a-z][a-z0-9-]*$/.test(id))
    .map(([id, record]) => [id, cleanRecord(record, keepPredictionStar)])) : {};
  const progress = { ...raw, ...empty, levels, teacher: raw.teacher === true, master: masterSettings(raw.master) };
  delete progress.rules;
  const classroom = raw.classroom;
  if (object(classroom) && typeof classroom.code === "string" && object(classroom.config) &&
      typeof classroom.config.seed === "string" && Array.isArray(classroom.teams)) {
    progress.classroom = { ...classroom, teams: classroom.teams
      .filter((team) => object(team) && typeof team.name === "string")
      .map((team) => ({ ...team, record: cleanRecord(team.record, keepPredictionStar),
        trials: Array.isArray(team.trials) ? team.trials.filter((trial) => object(trial) && finite(trial.score)) : [] })) };
  } else delete progress.classroom;
  if (object(raw.journey)) {
    const source = object(raw.journey.records) ? raw.journey.records : {};
    const records = Object.fromEntries(Object.entries(source)
      .filter(([id, record]) => /^mod-[a-z][a-z0-9-]*$/.test(id) && object(record))
      .map(([id, record]) => [id, {
        ...record, won: record.won === true,
        used: Number.isSafeInteger(record.used) ? Math.max(0, Math.min(record.used, 10)) : 0,
        variant: Number.isSafeInteger(record.variant) && record.variant >= 0 ? record.variant : 0
      }]));
    progress.journey = { records, tutorial: raw.journey.tutorial === true, conductivity: [0.09, 0.3, 0.8].includes(raw.journey.conductivity)
      ? raw.journey.conductivity : undefined };
  } else delete progress.journey;
  return progress;
}

export function loadProgress() {
  try {
    return migrateProgress(JSON.parse(localStorage.getItem(progressKey)));
  } catch {
    return migrateProgress(null);
  }
}

export function saveProgress(progress) {
  try {
    const saved = localStorage.getItem(progressKey);
    if (saved && JSON.parse(saved)?.schemaVersion > progressVersion) return;
  } catch {
    // A corrupted older save can be replaced when the player next makes progress.
  }
  try {
    localStorage.setItem(progressKey, JSON.stringify({ ...progress, schemaVersion: progressVersion }));
  } catch {
    // Keep progress in memory when storage is unavailable.
  }
}
