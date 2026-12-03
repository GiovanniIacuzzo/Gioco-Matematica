import { challengeCode, readChallengeCode, standings, teamsFrom } from "../core/classroom.mjs";
import { number } from "../core/learning.mjs";

export function createClassroom({ $, progress, save, play }) {
  function prepare(code, names) {
    const config = readChallengeCode(code);
    if (!config) throw new RangeError("Codice non valido. Usa il formato R1-M-CODICE o R1-A-CODICE.");
    const teams = teamsFrom(names);
    progress.classroom = { code: challengeCode(config.seed, config.difficulty), config, teams };
    save();
    render();
  }

  function render() {
    const classroom = progress.classroom;
    const element = $("class-scores");
    $("class-current-code").textContent = classroom ? `Codice sfida ${classroom.code}` : "";
    if (!classroom) {
      element.replaceChildren();
      return;
    }
    element.replaceChildren(...standings(classroom.teams).map((team) => {
      const row = document.createElement("article");
      row.className = "team-row";
      const title = document.createElement("h3");
      title.textContent = team.name;
      const score = document.createElement("p");
      score.textContent = !team.best ? "In attesa" : `${team.best.won ? "Obiettivo raggiunto" : "Obiettivo mancato"} · ${number(team.best.score)} pt · ${team.done ? "Turno concluso" : "Turno in corso"}`;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Inizia turno";
      button.disabled = team.done;
      button.addEventListener("click", () => play(classroom.config, classroom.teams[team.index]));
      const bars = document.createElement("ul");
      bars.className = "team-bars";
      bars.setAttribute("aria-label", `Tentativi di ${team.name}`);
      const scale = Math.max(1, classroom.teams.flatMap(({ trials }) => trials)
        .reduce((max, trial) => Math.max(max, Math.abs(trial.score)), 0));
      for (const [index, trial] of team.trials.entries()) {
        const bar = document.createElement("li");
        const fill = document.createElement("span");
        const value = document.createElement("span");
        fill.style.width = `${Math.abs(trial.score) / scale * 100}%`;
        fill.className = trial.score < 0 ? "negative" : "";
        value.textContent = `Giornata ${index + 1} · ${number(trial.score)} pt · previsione ${number(trial.predicted)} / ${number(trial.actual)} · errore ${number(trial.error)}`;
        const compare = document.createElement("span");
        compare.className = "team-forecast";
        compare.setAttribute("aria-hidden", "true");
        const denominator = Math.max(1, Math.abs(trial.predicted ?? 0), Math.abs(trial.actual ?? 0));
        for (const [label, measurement] of [["Previsto", trial.predicted], ["Misurato", trial.actual]]) {
          const line = document.createElement("span");
          line.className = label === "Previsto" ? "predicted" : "actual";
          line.style.width = `${100 * Math.abs(measurement ?? 0) / denominator}%`;
          compare.append(line);
        }
        bar.append(fill, value, compare);
        bars.append(bar);
      }
      row.append(title, score, bars, button);
      return row;
    }));
  }

  function adoptedSeed(seed, difficulty) {
    const classroom = progress.classroom;
    if (!classroom || classroom.config.seed === seed && classroom.config.difficulty === difficulty) return;
    classroom.config = { seed, difficulty };
    classroom.code = challengeCode(seed, difficulty);
    save();
  }

  $("class-form").addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      prepare($("class-code").value, $("class-names").value);
      $("class-status").textContent = "Classe pronta. Scegli la prima squadra.";
    } catch (error) {
      $("class-status").textContent = error.message;
    }
  });
  $("class-new").addEventListener("click", () => {
    const seed = crypto.getRandomValues(new Uint32Array(2)).join("-");
    $("class-code").value = challengeCode(seed, $("class-difficulty").value);
    $("class-status").textContent = "Codice pronto da condividere. Inserisci i nomi e prepara la classe.";
  });

  return { render, adoptedSeed };
}
