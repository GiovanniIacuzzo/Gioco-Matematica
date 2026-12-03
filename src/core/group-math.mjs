import { number } from "./learning.mjs";

export function groupProblem(state) {
  const delivered = state.mills.reduce((sum, outlet) => sum + outlet.volume, 0);
  const captured = state.enemies.reduce((sum, outlet) => sum + outlet.volume, 0);
  // Use exactly the rounded inputs shown in the problem.
  const [input, mills, intake, spill] = [state.injected, delivered, captured, state.spilled ?? 0]
    .map((value) => Math.round(value * 10) / 10);
  return {
    text: `Sono entrate ${number(input)} u. I mulini hanno preso ${number(mills)} u, le prese ${number(intake)} u e il campo ${number(spill)} u. Quanta acqua rimane nel letto, usando questi numeri?`,
    answer: input - mills - intake - spill,
    calculation: `${number(input)} − ${number(mills)} − ${number(intake)} − ${number(spill)} = ${number(input - mills - intake - spill)} u`
  };
}
