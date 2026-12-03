import { defaultPin, hashPin, levelSettings, masterSettings, resetMaster } from "../core/master.mjs";
import { createEditor } from "./map-editor.mjs";
import { migrateProgress } from "./progress.mjs";

export function createMaster({ $, progress, campaign, save, change, play }) {
  let authenticated = false;
  let pending;
  const dialog = $("master");
  const status = (message) => { $("master-status").textContent = message; };
  const cards = () => [...campaign, ...progress.master.custom];
  const selected = () => cards().find(({ id }) => id === $("master-level").value) ?? campaign[0];
  const recordFor = (id) => id.startsWith("mod-") ? ((progress.journey ??= {}).records ??= {})[id] ??= {} : progress.levels[id] ??= {};
  const editor = createEditor({ $, save(card) {
    const index = progress.master.custom.findIndex(({ id }) => id === card.id);
    if (index >= 0) progress.master.custom[index] = card;
    else progress.master.custom.push(card);
    save();
    refresh(card.id);
  } });

  function refresh(id = selected().id) {
    if (!authenticated) return;
    $("master-level").replaceChildren(...cards().map((card) => new Option(card.name, card.id)));
    $("master-level").value = id;
    const card = selected();
    const settings = levelSettings(progress.master.levels[card.id]);
    const record = card.modelling ? progress.journey?.records?.[card.id] : progress.levels[card.id];
    $("editor-open").disabled = card.modelling;
    $("master-all").checked = progress.master.all;
    for (const key of ["days", "seconds", "tolerance", "depth", "question", "answer"]) {
      $(`master-${key}`).value = settings[key] ?? "";
    }
    $("master-timer").checked = settings.timer;
    $("master-aids").checked = settings.aids;
    for (let i = 0; i < 3; i += 1) {
      $(`master-star-${i}`).checked = Boolean(card.modelling && i === 0 ? record?.won : record?.stars?.[i]);
      $(`master-star-${i}`).disabled = card.modelling && i > 0;
    }
    $("master-book-formula").value = record?.sheet?.formula ?? "";
    $("master-book-text").value = record?.sheet?.text ?? "";
  }

  function confirm(message, callback) {
    pending = callback;
    $("master-confirm-text").textContent = message;
    $("master-confirm").showModal();
  }

  $("master-confirm-no").addEventListener("click", () => $("master-confirm").close());
  $("master-confirm").addEventListener("close", () => { pending = null; });
  $("master-confirm-yes").addEventListener("click", () => {
    const action = pending;
    pending = null;
    $("master-confirm").close();
    action?.();
  });

  $("master-button").addEventListener("click", () => {
    $("master-login").hidden = authenticated;
    $("master-body").hidden = !authenticated;
    $("master-pin").value = "";
    status("");
    refresh();
    dialog.showModal();
  });
  $("master-close").addEventListener("click", () => dialog.close());
  $("master-login").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const pin = $("master-pin").value;
      authenticated = progress.master.pinHash ? await hashPin(pin) === progress.master.pinHash : pin === defaultPin;
      if (!authenticated) { status("PIN errato."); return; }
      $("master-login").hidden = true;
      $("master-body").hidden = false;
      status("");
      refresh();
      $("master-level").focus();
    } catch (error) { status(error.message); }
  });

  for (const section of ["rules", "data", "map"]) {
    $(`master-tab-${section}`).addEventListener("click", () => {
      for (const tab of ["rules", "data", "map"]) {
        $(`master-${tab}-pane`).hidden = tab !== section;
        $(`master-tab-${tab}`).setAttribute("aria-pressed", String(tab === section));
      }
    });
  }

  $("master-level").addEventListener("change", () => refresh());
  $("master-all").addEventListener("change", () => {
    if (!authenticated) return;
    progress.master.all = $("master-all").checked;
    save();
  });
  $("master-pin-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!authenticated) return;
    try {
      progress.master.pinHash = await hashPin($("master-new-pin").value);
      $("master-new-pin").value = "";
      save();
      status("PIN aggiornato.");
    } catch (error) { status(error.message); }
  });
  $("master-play").addEventListener("click", () => {
    if (!authenticated) return;
    const card = selected();
    dialog.close();
    play(card);
  });
  $("master-rules").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!authenticated) return;
    progress.master.levels[selected().id] = levelSettings({
      days: $("master-days").valueAsNumber, seconds: $("master-seconds").valueAsNumber,
      depth: Number($("master-depth").value), timer: $("master-timer").checked, aids: $("master-aids").checked,
      tolerance: $("master-tolerance").valueAsNumber, question: $("master-question").value,
      answer: $("master-answer").valueAsNumber
    });
    save();
    status("Regole salvate.");
  });
  $("master-stars-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!authenticated) return;
    const card = selected();
    const record = recordFor(card.id);
    if (card.modelling) {
      record.won = $("master-star-0").checked;
      record.used ??= 0;
      record.variant ??= 0;
    } else record.stars = [0, 1, 2].map((i) => $(`master-star-${i}`).checked);
    save();
    status("Stelle aggiornate.");
  });
  $("master-book-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!authenticated) return;
    const record = recordFor(selected().id);
    record.used ??= 0;
    record.variant ??= 0;
    record.sheet = { formula: $("master-book-formula").value, text: $("master-book-text").value };
    record.values ??= [0, 0, 0, 0];
    record.graph ??= [];
    save();
    status("Scheda aggiornata.");
  });
  $("master-reset").addEventListener("click", () => {
    if (!authenticated) return;
    const scope = $("master-reset-kind").value;
    const card = selected();
    const label = $("master-reset-kind").selectedOptions[0].textContent;
    confirm(`Ripristinare ${label.toLowerCase()}${scope === "level" ? ` (${card.name})` : ""}?`, () => {
      resetMaster(progress, scope, card.id);
      if (scope === "all") {
        authenticated = false;
        $("master-body").hidden = true;
        $("master-login").hidden = false;
      } else refresh();
      save();
      status("Ripristino completato.");
    });
  });
  $("master-export").addEventListener("click", () => {
    if (!authenticated) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "ruscello-classe.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("master-import").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!authenticated || !file) return;
    try {
      if (file.size > 2_000_000) throw new RangeError("File troppo grande.");
      const raw = JSON.parse(await file.text());
      if (!raw?.levels || Array.isArray(raw.levels)) throw new RangeError("Il file non è un salvataggio di Ruscello.");
      const imported = migrateProgress(raw);
      imported.master = masterSettings(imported.master);
      confirm("Sostituire configurazione, Quaderno e progressi con questo file?", () => {
        for (const key of Object.keys(progress)) delete progress[key];
        Object.assign(progress, imported);
        save();
        authenticated = false;
        $("master-body").hidden = true;
        $("master-login").hidden = false;
        status("Importazione completata. Accedi con il PIN del file importato.");
      });
    } catch (error) { status(error.message); }
  });
  $("editor-open").addEventListener("click", () => { if (authenticated && selected().definition) editor.open(selected()); });
  dialog.addEventListener("close", () => change());
}
