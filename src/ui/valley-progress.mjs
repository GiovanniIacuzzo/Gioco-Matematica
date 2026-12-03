import { valley } from "../content/valley.mjs";
const key = "ruscello-valle-v1";
export const defaultPin = "2468";
export function loadValley() {
  const data = { records: {}, all: false, lesson: false, pinHash: null };
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    if (raw?.version === 1) {
      for (const { id } of valley) {
        const r = raw.records?.[id];
        if (Number.isInteger(r?.stars) && r.stars >= 1 && r.stars <= 3) data.records[id] = r;
      }
      data.all = raw.all === true;
      data.lesson = raw.lesson === true;
      data.tutorial = raw.tutorial === true;
      data.forecastUnlocked = raw.forecastUnlocked === true;
      if (/^[a-f0-9]{64}$/.test(raw.pinHash)) data.pinHash = raw.pinHash;
    } else {
      const old = JSON.parse(localStorage.getItem("ruscello-percorso-v1"));
      if (/^[a-f0-9]{64}$/.test(old?.master?.pinHash)) data.pinHash = old.master.pinHash;
    }
  } catch {
    // A missing or unreadable save starts at the mill.
  }
  return data;
}
export function saveValley(data) {
  try { localStorage.setItem(key, JSON.stringify({ ...data, version: 1 })); }
  catch { /* The active session remains playable. */ }
}
export async function hashPin(pin) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ruscello-docente:${pin}`));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
