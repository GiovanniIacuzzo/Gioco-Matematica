export function challengeCode(seed, difficulty) {
  if (!/^[a-z0-9-]{1,48}$/i.test(seed)) throw new RangeError("Il seed del codice usa lettere, cifre o trattini.");
  return `R1-${difficulty === "alta" ? "A" : "M"}-${seed.toUpperCase()}`;
}

export function readChallengeCode(value) {
  const match = /^R1-([AM])-([A-Z0-9-]{1,48})$/i.exec(value.trim());
  if (!match) return null;
  return { difficulty: match[1].toUpperCase() === "A" ? "alta" : "media", seed: match[2].toLowerCase() };
}

export function teamsFrom(text) {
  const names = [...new Set(text.split(/\r?\n/).map((value) => value.trim()).filter(Boolean))];
  if (!names.length || names.length > 12 || names.some((name) => name.length > 28)) {
    throw new RangeError("Scrivi da 1 a 12 nomi diversi, uno per riga e di massimo 28 caratteri.");
  }
  return names.map((name) => ({ name, record: {}, trials: [], done: false }));
}

export function standings(teams) {
  return teams.map((team, index) => {
    const best = team.trials.reduce((winner, trial) => !winner || Number(trial.won) > Number(winner.won) ||
      (trial.won === winner.won && (trial.score > winner.score ||
      (trial.score === winner.score && (trial.error ?? Infinity) < (winner.error ?? Infinity)))) ? trial : winner, null);
    return { ...team, index, best };
  }).sort((a, b) => Number(Boolean(b.best?.won)) - Number(Boolean(a.best?.won)) ||
    (b.best?.score ?? -Infinity) - (a.best?.score ?? -Infinity) ||
    (a.best?.error ?? Infinity) - (b.best?.error ?? Infinity) || a.index - b.index);
}
