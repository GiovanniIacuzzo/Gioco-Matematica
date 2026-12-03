import { shallowWater } from "../core/saint-venant.mjs";
import { basinDistance, cellAt, days, gauges, riverY, terrainAt, valleySize } from "../content/seven-days.mjs";

export const sampleSeconds = 20;
const clamp = (x) => Math.max(0, Math.min(1,x));

export function makeDay(number, storm = false) {
  const config = days[number-1], { cols, rows, cell } = valleySize;
  const bed = new Float64Array(cols*rows), depth = bed.slice(), momentumX = bed.slice();
  const inlet = new Uint8Array(bed.length), exit = inlet.slice(), catchment = inlet.slice();
  let inletCount=0, catchmentCount=0;
  for(let i=0;i<bed.length;i++){
    const x=(i%cols+.5)*cell, y=(Math.floor(i/cols)+.5)*cell;
    const d=Math.abs(y-riverY(x));
    bed[i]=terrainAt(x,y);
    depth[i]=Math.max(0,8-.0009*x-2.85-bed[i]);
    if (basinDistance(x,y)<1.02) depth[i]=Math.max(0,5.18-bed[i]);
    if(d<11 && x<40){inlet[i]=1;inletCount++;}
    if(d<18 && x>1550)exit[i]=1;
    if(basinDistance(x,y)<.85){catchment[i]=1;catchmentCount++;}
    if(d<14) momentumX[i]=.32*depth[i];
  }
  let alarmAt=null, closeAt=null, crossing=null, overflow=null, result=null;
  let stakes=[];
  const series=[];
  const model=shallowWater({cols,rows,dx:cell,bed,depth,momentumX,manning:.028,
    source(i,t,h){
      if(inlet[i]){
        const pulse=number===1 && t>3900 && t<6900 ? 105*Math.sin(Math.PI*(t-3900)/3000)**2 : 0;
        return (10+pulse)/(inletCount*100);
      }
      if(exit[i])return -.045*h;
      if(catchment[i] && number===2){
        const ramp=clamp((t-1500)/4200);
        const rainfall=storm ? 4.7+12*ramp*ramp : 8.7;
        const open=closeAt===null?1:1-clamp((t-closeAt)/config.gateDelay);
        return (t>1050 ? rainfall*open : 0)/(catchmentCount*100);
      }
      return 0;
    }
  });
  let state=model.snapshot(true);
  const indexes=Object.fromEntries(Object.entries(gauges).map(([k,p])=>[k,cellAt(...p)]));
  const measure=()=>({ t:state.time, bridge:state.depth[indexes.bridge], village:state.depth[indexes.village],
    basin:state.depth[indexes.basin], stakes:stakes.map(([x,y])=>state.depth[cellAt(x,y)]) });
  series.push(measure());
  function advance(target){
    if (result) return;
    state=model.until(Math.min(config.end,target),{borrowed:true});
    const row=measure();
    series.push(row);
    if(number===1 && crossing===null && row.village>=config.yellowDepth)crossing=row.t;
    if(number===2 && overflow===null && row.basin>=config.redDepth)overflow=row.t;
    if(row.t>=config.end){
      const won=number===1 ? alarmAt!==null && crossing!==null && alarmAt<crossing && crossing-alarmAt<=config.window
        : closeAt!==null && overflow===null && row.basin>=config.reserveDepth;
      const note=number===1 ? (alarmAt===null?"La campana è rimasta in silenzio.":crossing===null?"L’onda non ha raggiunto la tacca.":alarmAt>=crossing?"La tacca gialla era già stata raggiunta.":won?"Il villaggio ha ricevuto l’avviso in tempo.":"L’avviso è arrivato con più di un’ora di anticipo.")
        : overflow!==null?"L’acqua ha superato la tacca rossa.":won?"Il bacino ha conservato la riserva.":"Nel bacino è rimasta poca acqua.";
      result={won,note,alarmAt,closeAt,crossing,overflow};
    }
  }
  function action(kind,value){
    if(result)return;
    if(kind==="stake" && stakes.length<3 && value.every(Number.isFinite)){
      stakes=[...stakes,value];
      series[series.length-1]=measure();
    }
    if(kind==="alarm" && number===1 && alarmAt===null)alarmAt=state.time;
    if(kind==="gate" && number===2 && closeAt===null)closeAt=state.time;
  }
  return {advance,action,view:()=>({state,series,stakes,alarmAt,closeAt,result})};
}
