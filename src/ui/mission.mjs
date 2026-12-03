import { fmt } from "./valley-trace.mjs";

export function renderMission($, level) {
  $("mission-brief").open = true;
  const conditions = [];
  if (level.limit != null) conditions.push(`Resta sotto ${fmt(level.limit,3)} m per tutti i ${fmt(level.duration)} s.`);
  if (level.target) conditions.push(`Raccogli almeno ${fmt(level.target * 1000,1)} L in ${fmt(level.duration)} s.`);
  if (level.reserve) conditions.push(`Trattieni almeno ${fmt(level.reserve * 1000)} L di riserva.`);
  if (level.flour) conditions.push(`Porta ${fmt(level.flour * 1000)} L al mulino.`);
  $("mission-condition").textContent = conditions.join(" ");
  const { structures } = level;
  const tools = [];
  if (structures.log) tools.push("▰ Tronco: gira, devia");
  if (structures.stakes) tools.push("◫ Asta: misura, confronta");
  if (structures.inletGate) tools.push(`▥ Paratoia: ${fmt(structures.inletGate.delayS)} s`);
  if (structures.drain?.openPerS) tools.push(`⇣ Scarico: ${fmt(structures.drain.delayS)} s`);
  if (structures.fields) {
    tools.push(`♧ Presa: ${fmt(structures.fields.maxOpenS)} s`);
    $("mission-condition").textContent += ` Puoi aprire la presa entro ${fmt(structures.fields.acceptUntilS)} s.`;
  }
  if (level.chapter === 2) tools.push("◈ Lente: prova, anticipa");
  $("mission-tools").replaceChildren(...tools.map((label) => {
    const item = document.createElement("li"); item.textContent = label;
    return item;
  }));
  $("mission-threat").dataset.threat = level.limit != null ? "onda" : structures.mill ? "ruota" : "rami";
  $("mission-threat").textContent = level.limit != null ? "≈" : structures.mill ? "⚙" : "⋔";
}
