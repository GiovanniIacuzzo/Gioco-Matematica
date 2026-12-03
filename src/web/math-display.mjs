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

export const journeyEquations = {
  "mod-misura": String.raw`E=|h_{\mathrm{modello}}-h_{\mathrm{misura}}|`,
  "mod-pendenza": String.raw`v_{\mathrm{media}}=\frac{\Delta h}{\Delta t}`,
  "mod-picco": String.raw`h'(t_{\mathrm{max}})=0`,
  "mod-spazio": String.raw`q=-K\,\partial_x\eta`,
  "mod-riflusso": String.raw`V_{\mathrm{netto}}=\int q(t)\,dt`,
  "mod-media": String.raw`\bar q=\frac{V}{T}`,
  "mod-riempi": String.raw`V=\int_0^L A(x)\,dx`,
  "mod-equazione": String.raw`A\,h'=Q_{\mathrm{in}}-Q_{\mathrm{out}}`,

  secant: String.raw`h'(t_0)=\lim_{\Delta t\to 0}\frac{h(t_0+\Delta t)-h(t_0)}{\Delta t}`,
  riemann: String.raw`V=\lim_{n\to\infty}\sum_i q(t_i^*)\,\Delta t`,
  fundamental: String.raw`V(t)=\int_0^t q(s)\,ds,\qquad V'(t)=q(t)`,
  euler: String.raw`h_{n+1}=h_n+\Delta t\,f(t_n,h_n)`,
  stability: String.raw`h_{n+1}=(1-2\Delta t)h_n`,
  cascade: String.raw`A h_1'=Q-kh_1,\qquad A h_2'=kh_1-kh_2`,
  torricelli: String.raw`Q_{\mathrm{uscita}}=c\sqrt{h}`,
  chain: String.raw`\Delta V_i=\Delta t\,(Q_{i-\frac12}-Q_{i+\frac12})`,
  boundary: String.raw`\mathbf u\cdot\mathbf n=0\quad\text{al tronco}`,
  mesh: String.raw`\nabla\cdot(K\nabla\eta)=0,\quad\partial_n\eta=0\quad\text{al tronco}`,
  calibration: String.raw`E(K)=\sum_{i=1}^{2}(h_i(K)-h_i^{\mathrm{osservato}})^2`,
  project: String.raw`V_{\mathrm{villaggio}}=\int_{\Omega_{\mathrm{villaggio}}}h(x,y,t_f)\,dA`
};

export function sampleText({ i, j, h, eta, u, v }) {
  const format = (value) => new Intl.NumberFormat("it-IT", { maximumFractionDigits: 3 }).format(Math.abs(value) < .0005 ? 0 : value);
  return `Cella (${i + 1}; ${j + 1}) · h ${format(h)} m · η ${format(eta)} m · u ${format(u)} m/s · v ${format(v)} m/s`;
}
