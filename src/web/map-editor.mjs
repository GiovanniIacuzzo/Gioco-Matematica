import { customCard, moveFixture } from "../core/master.mjs";

export function createEditor({ $, save }) {
  const canvas = $("editor-map");
  let draft;
  let fromId;
  let moved;
  let original;
  const current = () => draft && ($("editor-fixture").value === "source" ? draft.source :
    draft.outlets.find(({ id }) => id === $("editor-fixture").value));

  function paint() {
    if (!draft) return;
    const context = canvas.getContext("2d");
    const scale = canvas.width / draft.width;
    const vertical = canvas.height / draft.height;
    context.setTransform(scale, 0, 0, vertical, 0, 0);
    context.fillStyle = "#132b26";
    context.fillRect(0, 0, draft.width, draft.height);
    context.lineCap = "round";
    for (const [i, { from, to, radius }] of draft.terrain.entries()) {
      context.strokeStyle = i === Number($("editor-reach").value) ? "#51999b" : "#347f80";
      context.lineWidth = radius * 2;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.stroke();
    }
    const selected = current();
    for (const node of [draft.source, ...draft.outlets]) {
      context.fillStyle = node.id === selected?.id ? "#f7c875" : "#c2efdf";
      context.beginPath();
      context.arc(node.x, node.y, 13, 0, Math.PI * 2);
      context.fill();
    }
  }

  function synchronize() {
    const node = current();
    if (!node) return;
    $("editor-x").value = node.x;
    $("editor-y").value = node.y;
    paint();
  }

  function place(x, y) {
    if (!draft) return;
    const key = $("editor-fixture").value;
    draft = moveFixture(draft, key, Math.round(Math.max(1, Math.min(draft.width - 1, x))),
      Math.round(Math.max(1, Math.min(draft.height - 1, y))));
    synchronize();
  }

  function fromPointer(event) {
    const bounds = canvas.getBoundingClientRect();
    place((event.clientX - bounds.left) * draft.width / bounds.width,
      (event.clientY - bounds.top) * draft.height / bounds.height);
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!draft || event.button !== 0 || moved !== undefined) return;
    original = draft;
    moved = event.pointerId;
    canvas.setPointerCapture(moved);
    fromPointer(event);
  });
  canvas.addEventListener("pointermove", (event) => { if (moved === event.pointerId) fromPointer(event); });
  canvas.addEventListener("pointerup", (event) => {
    if (moved !== event.pointerId) return;
    fromPointer(event);
    moved = undefined;
    original = null;
  });
  canvas.addEventListener("pointercancel", () => {
    if (original) draft = original;
    moved = undefined;
    original = null;
    synchronize();
  });
  $("editor-fixture").addEventListener("change", synchronize);
  $("editor-place").addEventListener("click", () => {
    const x = $("editor-x").valueAsNumber;
    const y = $("editor-y").valueAsNumber;
    if (Number.isFinite(x) && Number.isFinite(y)) place(x, y);
  });
  function reach() {
    return draft?.terrain[Number($("editor-reach").value)];
  }
  $("editor-reach").addEventListener("change", () => {
    $("editor-radius").value = reach()?.radius ?? "";
    paint();
  });
  $("editor-resize").addEventListener("click", () => {
    const radius = $("editor-radius").valueAsNumber;
    if (!reach() || !Number.isFinite(radius) || radius < 5 || radius > 90) {
      $("master-status").textContent = "Il raggio deve essere compreso tra 5 e 90.";
      return;
    }
    reach().radius = radius;
    paint();
  });
  $("editor-form").addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      if (!draft) return;
      const card = customCard({ id: fromId ?? `custom-${crypto.randomUUID()}`, name: $("editor-name").value,
        target: $("editor-target").valueAsNumber, definition: draft });
      save(card);
      fromId = card.id;
      $("master-status").textContent = "Mappa salvata.";
    } catch (error) {
      $("master-status").textContent = error.message;
    }
  });

  return {
    open(card) {
      draft = structuredClone(card.definition);
      fromId = card.custom ? card.id : null;
      $("editor-name").value = card.custom ? card.name : `${card.name} · copia`;
      $("editor-target").value = card.target;
      $("editor-fixture").replaceChildren(new Option("Sorgente", "source"),
        ...draft.outlets.map(({ id, label }) => new Option(label, id)));
      $("editor-reach").replaceChildren(...draft.terrain.map((_, i) => new Option(`Tratto ${i + 1}`, String(i))));
      $("editor-radius").value = draft.terrain[0].radius;
      $("editor-box").hidden = false;
      synchronize();
    }
  };
}
