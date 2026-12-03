const key = "ruscello-percorso-v1";

export function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.levels && typeof saved.levels === "object") return saved;
  } catch {
    // Persistence is optional in private sessions or restricted school browsers.
  }
  return { levels: {}, teacher: false, sound: false };
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // Keep progress in memory when storage is unavailable.
  }
}
