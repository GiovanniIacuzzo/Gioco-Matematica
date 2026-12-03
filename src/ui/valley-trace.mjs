const ns = "http://www.w3.org/2000/svg";
export const fmt = (n, digits = 2) => new Intl.NumberFormat("it-IT", { maximumFractionDigits: digits }).format(n);
export function drawTrace(node, level, history, forecast, alternate, options = {}) {
  const count = Math.max(...history.map((p) => p.stakes.length));
  const flow = options.metric === "flow";
  const keys = flow ? ["flow"] : count && level.limit == null ? Array.from({ length: count }, (_, i) => i) : ["height"];
  const value = (p, key) => typeof key === "number" ? p.stakes[key] : p[key];
  const named = flow ? ["Portata misurata"] : typeof keys[0] === "number" ? keys.map((i) => `Asta ${i+1}`) : ["Livello misurato"];
  const end = Math.max(level.duration, forecast?.until ?? 0);
  const max = Math.max(flow ? .001 : .22, level.limit ?? 0, ...history.flatMap((p) => keys.map((k) => value(p,k) ?? 0)),
    Math.min(.8, forecast?.target ?? 0));
  const X = (x) => 33 + 269 * x / end, Y = (y) => 134 - 104 * Math.max(0, Math.min(max, y)) / max;
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 320 160");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Misure nel tempo. ${named.map((n,i)=>`${n} ${fmt(value(history.at(-1), keys[i]) ?? 0, 3)} ${flow ? "m³/s" : "m"}`).join(", ")}`);
  function add(tag, props, text) {
    const item = document.createElementNS(ns, tag);
    for (const [k,v] of Object.entries(props)) item.setAttribute(k, v);
    if (text) item.textContent = text;
    svg.append(item);
  }
  for (let i = 0; i <= 4; i += 1) {
    const y = Y(max * i / 4);
    add("line", { x1: 33, x2: 302, y1: y, y2: y, stroke: "#56787d", opacity: ".4" });
    if (i % 2 === 0) add("text", { x: 28, y: y+4, "text-anchor": "end" }, fmt(max*i/4, flow ? 3 : 2));
  }
  add("text", {x: 5,y: 15}, flow ? "m³/s" : "m");
  add("text", {x: 284,y: 151}, `${fmt(end)} s`);
  function line(points, stroke, dashed = false) {
    add("polyline",{ points: points.map(([t,h])=>`${X(t)},${Y(h)}`).join(" "), fill:"none", stroke,
      "stroke-width": 2.4, "stroke-dasharray": dashed ? "6 5" : "none", "stroke-linecap":"round" });
  }
  if (level.limit) line([[0,level.limit],[end,level.limit]],"#fc9e87",true);
  if (options.annotation != null) {
    const x = X(options.annotation);
    add("line", { x1: x, x2: x, y1: 25, y2: 138, stroke: "#ffc277", "stroke-dasharray": "2 4" });
    add("text", { x: Math.min(x+4, 268), y: 22 }, `${fmt(options.annotation)} s`);
  }
  keys.forEach((key,i) => line(history.map((p)=>[p.time,value(p,key)]).filter(([,h])=>Number.isFinite(h)), ["#a9edde","#ffdb9a"][i]));
  if (alternate) line([[alternate.time,alternate.start],[alternate.until,alternate.target]], "#90bac9",true);
  if (forecast) {
    line([[forecast.time,forecast.start],[forecast.until,forecast.target]],"#fce7a8",true);
    for (const t of [forecast.from, forecast.time]) {
      const reading = history.find((p) => p.time === t);
      if (reading) add("circle",{cx:X(t),cy:Y(reading.height),r:4,fill:"#fce7a8"});
    }
  }
  node.replaceChildren(svg);
}
