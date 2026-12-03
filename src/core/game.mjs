import { placementError } from "./geometry.mjs";
import { createSimulation, runSimulation } from "./simulation.mjs";

export function createGame(level) {
  let placement = [];
  let round = null;
  let phase = "planning";

  function changePlacement(candidate) {
    if (phase === "running") return "La prova è in corso.";
    if (candidate.length > level.maxLogs) return "Hai già usato tutti i tronchi. Rimuovine uno.";
    const error = placementError(level, candidate);
    if (error) return error;
    placement = candidate;
    reset();
    return "";
  }

  function updateLog(index, pose) {
    if (!Number.isInteger(index) || index < 0 || index >= placement.length) return "Tronco sconosciuto.";
    const { x, y, angle } = { ...placement[index], ...pose };
    return changePlacement(placement.map((log, i) => i === index ? { ...log, x, y, angle } : log));
  }

  function removeLog(index) {
    if (!Number.isInteger(index) || index < 0 || index >= placement.length) return "Tronco sconosciuto.";
    return changePlacement(placement.filter((_, i) => i !== index));
  }

  function start() {
    if (phase === "running") return;
    round = createSimulation(level, placement);
    phase = "running";
  }

  function advance() {
    if (phase !== "running") return;
    if (!round.advance() || round.done()) phase = "finished";
  }

  function reset() {
    round = null;
    phase = "planning";
  }

  return {
    addLog: (x, y, angle = level.log.angle) => changePlacement([...placement, { ...level.log, x, y, angle }]),
    moveLog: (index, x, y) => updateLog(index, { x, y }),
    rotateLog: (index, angle) => updateLog(index, { angle }),
    updateLog, removeLog, start, advance, reset,
    restorePlacement: (logs) => changePlacement(logs.map((log) => ({ ...log }))),
    preview: () => runSimulation(level, placement),
    result: () => round?.snapshot() ?? null,
    placement: () => placement.map((log) => ({ ...log })),
    phase: () => phase
  };
}
