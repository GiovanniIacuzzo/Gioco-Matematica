import katex from "./vendor/katex.mjs";

const previous = new WeakMap();
export function math(element, expression) {
  if (previous.get(element) === expression) return;
  previous.set(element, expression);
  katex.render(expression, element, { throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
}

export const labEquations = {
  tank: String.raw`A\frac{dh}{dt}=Q-kh`,
  diffusion: String.raw`\partial_t h+\partial_x q=0,\qquad q=-K\partial_x h`,
  dam: String.raw`\partial_t h+\nabla\cdot(h\mathbf u)=0`,
  lake: String.raw`\eta=h+z=\mathrm{cost.},\qquad\mathbf u=0`,
  wall: String.raw`\partial_t h+\nabla\cdot(h\mathbf u)=S`,
  fem: String.raw`\nabla\cdot(K\nabla\eta)=0`,
  verification: String.raw`p=\frac{\log(E_{\mathrm{grosso}}/E_{\mathrm{fine}})}{\log 2}`
};

export function sampleText({ i, j, h, eta, u, v }) {
  const format = (value) => new Intl.NumberFormat("it-IT", { maximumFractionDigits: 3 }).format(Math.abs(value) < .0005 ? 0 : value);
  return `Cella (${i + 1}; ${j + 1}) · h ${format(h)} m · η ${format(eta)} m · u ${format(u)} m/s · v ${format(v)} m/s`;
}
