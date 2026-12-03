const namespace = "http://www.w3.org/2000/svg";

export function trailArt(chapter) {
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("class", "trail-art");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "0 0 640 215");
  svg.setAttribute("preserveAspectRatio", "none");
  const route = "M 16,0 H 73 V 46 H 177 V 62 H 300 V 82 H 501 V 112 H 562 V 144 H 401 V 162 H 211 V 185 H 79 V 215";
  for (const [width, color, dash] of [[48, "#17362f"], [40, "#37654f"], [28, ["#316b6c", "#43807b", "#435d76"][chapter]],
    [2, "#c8dfb5", "4 9"]]) {
    const path = document.createElementNS(namespace, "path");
    path.setAttribute("d", route);
    path.setAttribute("stroke-width", width);
    path.setAttribute("stroke", color);
    path.setAttribute("stroke-linejoin", "bevel");
    path.setAttribute("fill", "none");
    if (dash) path.setAttribute("stroke-dasharray", dash);
    svg.append(path);
  }
  for (let i = 0; i < 50; i += 1) {
    const grass = document.createElementNS(namespace, "rect");
    const x = (97 * i + 72) % 640;
    const y = (73 * i + 27) % 215;
    grass.setAttribute("x", x);
    grass.setAttribute("y", y);
    grass.setAttribute("width", i % 4 === 0 ? 9 : 4);
    grass.setAttribute("height", i % 4 === 0 ? 5 : 2);
    grass.setAttribute("fill", i % 4 === 0 ? "#659168" : "#457156");
    svg.append(grass);
  }
  return svg;
}
