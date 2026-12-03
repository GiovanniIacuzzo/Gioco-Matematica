import { chapters, campaign } from "../levels/campaign.mjs";
import { trailArt } from "./trail-art.mjs";

export function renderTrail({ $, progress, play, winOf, unlocked, freeUnlocked, starText, starCount }) {
  $("trail-summary").textContent = `${campaign.filter(({ id }) => winOf(id)).length} di ${campaign.length} livelli conclusi · ${campaign.reduce((sum, { id }) => sum + starCount(progress.levels[id]?.stars), 0)} stelle`;
  $("chapters").replaceChildren(...chapters.map((name, chapter) => {
    const section = document.createElement("section");
    section.className = "chapter";
    const title = document.createElement("h2");
    title.textContent = name;
    const list = document.createElement("ol");
    section.append(trailArt(chapter), title, list);
    for (const [index, item] of campaign.entries()) {
      if (item.chapter !== chapter) continue;
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.className = "level-node";
      const indexLabel = document.createElement("span");
      indexLabel.className = "level-index";
      indexLabel.textContent = String(index + 1).padStart(2, "0");
      const label = document.createElement("span");
      label.textContent = item.name;
      const detail = document.createElement("small");
      detail.textContent = progress.teacher ? item.programme : item.concept;
      label.append(detail);
      const stars = document.createElement("span");
      stars.className = "stars";
      const earned = progress.levels[item.id]?.stars;
      stars.textContent = unlocked(index) ? starText(earned) : "Bloccato";
      if (unlocked(index)) stars.setAttribute("aria-label", `${starCount(earned)} stelle su 3`);
      button.append(indexLabel, label, stars);
      button.disabled = !unlocked(index);
      button.addEventListener("click", () => play(item));
      li.append(button);
      list.append(li);
    }
    return section;
  }));
  $("free-button").disabled = !freeUnlocked();
  $("free-note").textContent = freeUnlocked() ? "Un ruscello diverso ogni volta." : "Si apre completando il secondo capitolo.";
}
