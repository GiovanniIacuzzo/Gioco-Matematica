import { describeRun, showDebrief } from "./debrief.mjs";
import { valley } from "../content/valley.mjs";
import { loadHero } from "./hero-diorama.mjs";
import { createLaboratory } from "./laboratory.mjs";
import { createSound } from "./sound.mjs";
import { createPlay } from "./valley-play.mjs";
import { defaultPin, hashPin, loadValley, saveValley } from "./valley-progress.mjs";
import { fmt } from "./valley-trace.mjs";
import { renderWorld } from "./world-route.mjs";

const $ = (id) => document.getElementById(id);
const data = loadValley();
const sound = createSound();
const lab = createLaboratory($);
const hero = loadHero($, () => {});
let screen = "home", level, disposeRoute, teacher = false, demo = false;
const save = () => saveValley(data);
const chapters = ["Guardare l’acqua", "La pendenza"];
const unlocked = (card) => {
  const index = valley.indexOf(card);
  return data.all || index === 0 || (valley[index - 1]?.teaching.revealModel && data.forecastUnlocked) || data.records[card.id]?.stars || data.records[valley[index-1].id]?.stars;
};
const game = createPlay($, { onEnd, lesson: () => data.lesson && teacher, cue: sound.play });

function show(id) {
  if (screen === "home") hero.stop();
  if (screen === "laboratory") lab.close();
  disposeRoute?.(); disposeRoute = null;
  game.close();
  screen = id;
  for (const section of ["home", "valley-map", "valley-play", "laboratory"]) $(section).hidden = section !== id;
  window.scrollTo(0, 0);
}

function route() {
  show("valley-map");
  disposeRoute = renderWorld($("valley-route"), chapters, valley, data.records, unlocked, play, !data.tutorial,
    () => { data.tutorial = true; save(); });
  $("valley-title").focus();
}

function play(card, demonstration = false) {
  show("valley-play");
  level = card;
  demo = demonstration;
  game.open(level);
}

function onEnd(result) {
  const { won, stars, reason, reading, comparison, time, history, intervention } = result;
  const notes = describeRun(level, history, won ? intervention ?? time : time);
  showDebrief($, level, history, notes, innerWidth > 760);
  if (level.teaching.revealModel && !demo) {
    data.forecastUnlocked = true;
    save();
  }
  if (won && !demo) {
    const best = data.records[level.id]?.stars ?? 0;
    data.records[level.id] = { stars: Math.max(best, stars), lesson: level.learned, comparison, notes, history,
      measurement: level.target
        ? `${fmt(Math.max(...reading.water) * 1000,1)} litri raccolti in ${fmt(time)} s`
        : `Livello ${fmt(reading.height,3)} m a ${fmt(time)} s` };
    save();
  }
  $("result-title").textContent = won ? "La valle respira!" : "La valle chiede aiuto";
  $("result-stars").textContent = won ? "★".repeat(stars) + "☆".repeat(3-stars) : `Fine a ${fmt(time)} s`;
  $("result-reason").textContent = reason;
  $("result-comparison").textContent = comparison;
  $("result-cue").textContent = level.teaching.revealModel ? "Ci serve un modo per vedere il futuro." : won ? level.learned : level.hint;
  $("result-next").hidden = !won && level.id !== "flood";
  $("round-result").dataset.won = String(won);
  $("round-result").showModal();
}

$("journey-start").addEventListener("click", route);
$("trail-button").addEventListener("click", route);
$("result-retry").addEventListener("click", () => { $("round-result").close(); play(level, demo); });
$("result-next").addEventListener("click", () => {
  $("round-result").close();
  const next = valley[valley.indexOf(level) + 1];
  if (next) play(next, demo);
  else route();
});
$("result-replay").addEventListener("click", () => {
  $("round-result").close();
  game.replay(() => { if (screen === "valley-play") $("round-result").showModal(); });
});

$("audio-button").addEventListener("click", () => {
  const button = $("audio-button"), on = button.getAttribute("aria-pressed") !== "true";
  button.setAttribute("aria-pressed", String(on));
  button.textContent = on ? "Audio acceso" : "Audio spento";
  sound.toggle(on);
});
$("notebook-button").addEventListener("click", () => {
  const entries = valley.filter(({ id }) => data.records[id]).map((card) => {
    const article = document.createElement("article");
    const title = document.createElement("h3"); title.textContent = card.name;
    article.append(title);
    for (const text of [card.learned, data.records[card.id].measurement, data.records[card.id].comparison]) {
      const p = document.createElement("p"); p.textContent = text; article.append(p);
    }
    const saved = data.records[card.id];
    if (saved.notes && Array.isArray(saved.history)) {
      const exercise = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = "Cosa è successo, matematicamente";
      const graph = document.createElement("div");
      const equation = document.createElement("p");
      const calculation = document.createElement("p");
      const application = document.createElement("p");
      exercise.append(summary, graph, equation, calculation, application);
      const elements = { "result-math": exercise, "result-graph": graph, "result-equation": equation,
        "result-math-text": calculation, "result-application": application };
      showDebrief((id) => elements[id], card, saved.history, saved.notes);
      article.append(exercise);
    }
    return article;
  });
  const empty = document.createElement("p");
  empty.textContent = "Le prime misure entreranno qui dopo una vittoria.";
  $("book-entries").replaceChildren(...(entries.length ? entries : [empty]));
  $("book").showModal();
});

const refresh = () => {
  $("master-login").hidden = teacher;
  $("master-body").hidden = !teacher;
  $("laboratory-button").hidden = !teacher;
  $("master-all").checked = data.all;
  $("master-lesson").checked = data.lesson;
};
$("master-level").append(...valley.map((item) => new Option(item.name, item.id)));
$("master-button").addEventListener("click", () => {
  refresh();
  $("master-status").textContent = "";
  $("master").showModal();
});
$("master-login").addEventListener("submit", async (event) => {
  event.preventDefault();
  const pin = $("master-pin").value;
  teacher = data.pinHash ? await hashPin(pin) === data.pinHash : pin === defaultPin;
  $("master-pin").value = "";
  $("master-status").textContent = teacher ? "" : "PIN errato.";
  refresh();
});
$("master-pin-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!teacher) return;
  data.pinHash = await hashPin($("master-new-pin").value);
  $("master-new-pin").value = "";
  $("master-status").textContent = "PIN aggiornato.";
  save();
});
for (const [id, key] of [["master-all", "all"], ["master-lesson", "lesson"]]) {
  $(id).addEventListener("change", () => { if (teacher) { data[key] = $(id).checked; save(); } });
}
for (const [id, all] of [["master-reset-one", false], ["master-reset-all", true]]) {
  $(id).addEventListener("click", () => {
    if (!teacher || !window.confirm(all ? "Ripristinare la valle e svuotare il Quaderno?" : "Ripristinare questo luogo?")) return;
    if (all) { data.records = {}; data.all = false; data.lesson = false; data.tutorial = false; data.forecastUnlocked = false; }
    else {
      const id = $("master-level").value;
      delete data.records[id];
      if (valley.find((card) => card.id === id)?.teaching.revealModel) data.forecastUnlocked = false;
    }
    $("master-status").textContent = "Ripristino completato.";
    refresh(); save();
  });
}
$("master").addEventListener("close", () => { if (screen === "valley-map") route(); });
$("master-play").addEventListener("click", () => {
  if (!teacher) return;
  $("master").close();
  play(valley.find((card) => card.id === $("master-level").value), true);
});
$("laboratory-button").addEventListener("click", () => {
  if (!teacher) return;
  show("laboratory"); lab.open(); $("laboratory-title").focus();
});
$("tools-menu").addEventListener("click", (event) => {
  if (event.target.closest("button")) $("tools-menu").open = false;
});
