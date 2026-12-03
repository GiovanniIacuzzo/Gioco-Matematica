const key = "ruscello-percorso-v1";

export function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.levels && typeof saved.levels === "object") {
      if (saved.rules !== 2) {
        for (const record of Object.values(saved.levels)) {
          if (Array.isArray(record?.stars)) record.stars[2] = false;
        }
        saved.rules = 2;
      }
      return saved;
    }
  } catch {
    // Persistence is optional in private sessions or restricted school browsers.
  }
  return { levels: {}, teacher: false, rules: 2 };
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // Keep progress in memory when storage is unavailable.
  }
}
