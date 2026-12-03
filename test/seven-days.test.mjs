import { test, expect } from "vitest";
import { makeDay, sampleSeconds } from "../src/game/seven-days.mjs";
import { days, riverY } from "../src/content/seven-days.mjs";

test("La valle comune misura 1.600 × 800 m e la piana parte asciutta", () => {
  const { state: a } = makeDay(1).view();
  const { state: b } = makeDay(2).view();
  expect(a.cols).toBe(160);
  expect(a.rows).toBe(80);
  expect(a.bed).toEqual(b.bed);
  for (let i=0;i<a.depth.length;i++) {
    const x=(i%160+.5)*10, y=(Math.floor(i/160)+.5)*10;
    if (y>500 && Math.abs(y-riverY(x))>40) expect(a.depth[i]).toBe(0);
  }
});

test("L’onda arriva a monte, la campana lascia tempo umano e l’acqua torna", () => {
  const game=makeDay(1);
  game.action("stake",[365,riverY(365)]);
  game.action("stake",[1185,riverY(1185)]);
  for(let t=sampleSeconds;t<=days[0].end;t+=sampleSeconds){
    if(t===4820)game.action("alarm");
    game.advance(t);
  }
  const {result,state,series}=game.view();
  const peak=key=>series.reduce((a,b)=>a[key]>b[key]?a:b);
  expect(peak("bridge").t).toBeLessThan(peak("village").t);
  expect(result.won).toBe(true);
  expect(days[0].window/60).toBeGreaterThanOrEqual(15);
  expect(Math.abs(state.massError)).toBeLessThan(1e-6);
},40000);

test.each([[false,2100,3600],[true,3000,4080]])(
  "Il bacino ammette due chiusure distanti almeno 15 secondi reali (accelerazione %s)",
  (storm, early, late) => {
    expect((late-early)/60).toBeGreaterThanOrEqual(15);
    for(const at of [early,late]){
      const game=makeDay(2,storm);
      for(let t=sampleSeconds;t<=days[1].end;t+=sampleSeconds){
        if(t===at+sampleSeconds)game.action("gate");
        game.advance(t);
      }
      expect(game.view().result.won).toBe(true);
    }
  }, 65000
);
