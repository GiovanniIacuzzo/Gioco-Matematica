const ns = "http://www.w3.org/2000/svg";
const designs = [
  ["#d9ece3", "#367e79", "M17 60V31l23-14 23 14v29zM24 50h32M40 23v35", "M67 31h30l12 28h-42z"],
  ["#e6e1f4", "#7767a0", "M11 61h103M17 63V14M23 56c26-20 51-38 89-25", "M26 61l69-48M54 38v23"],
  ["#f5e5ce", "#a06a46", "M12 61h104M18 61V51h20v10m0 0V42h20v19m0 0V32h20v29m0 0V22h20v39", "M18 51l20-9 20-10 20-10 20-9"],
  ["#e0e8f4", "#55799f", "M13 57h103M18 62V13M22 18c22 8 33 32 91 33", "M22 18l21 20 24 8 22 5 23 1"],
  ["#dbeee9", "#3c8176", "M18 61h91V15H18zM18 15l45 46 46-46M48 15l31 46M18 41l91-15", "M50 28l36 21"],
  ["#f1e2d9", "#a86758", "M12 54c21-25 43 20 62 0l38-8M78 40V24l13-10 14 10v17M82 34h17", "M34 39l26 11M22 31h14"]
];

export function chapterArt(chapter) {
  const [background, stroke, primary, accent] = designs[chapter];
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "journey-chapter-art");
  svg.setAttribute("viewBox", "0 0 124 72");
  svg.setAttribute("aria-hidden", "true");
  const rect = document.createElementNS(ns, "rect");
  for (const [k,v] of Object.entries({ width: 124, height: 72, fill: background, rx: 5 })) rect.setAttribute(k, v);
  svg.append(rect);
  for (const [i, d] of [primary, accent].entries()) {
    const path = document.createElementNS(ns, "path");
    for (const [k,v] of Object.entries({ d, fill: "none", stroke, "stroke-width": i ? 2 : 2.8,
      "stroke-linecap": "round", "stroke-linejoin": "round", opacity: i ? 0.62 : 1 })) path.setAttribute(k, v);
    svg.append(path);
  }
  return svg;
}
