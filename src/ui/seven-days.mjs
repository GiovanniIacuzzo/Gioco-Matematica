import { days, gauges } from "../content/seven-days.mjs";
import { createGrandeValle } from "../render/grande-valle.mjs";
import { estimate, fmt, graph, peak } from "./seven-graph.mjs";

const $=id=>document.getElementById(id);
let day=1, storm=false, worker, frame, running=false, place=false, tangent=false, decision=null;
const saved=()=>{try{return localStorage.getItem("ruscello-sette-giorni")??"";}catch{return "";}};
const save=value=>{try{localStorage.setItem("ruscello-sette-giorni",value);}catch{/* Session progress remains available. */}};
let unlocked=Boolean(saved());
const canvas=$("seven-canvas");
let scene;
try{scene=createGrandeValle(canvas,document.querySelector(".seven-labels"),(x,y)=>{
  if(place&&day===1)action("stake",[x,y]);
});}catch{
  const fallback=document.createElement("p");fallback.className="scale-label";
  fallback.textContent="Il plastico 3D richiede WebGL. I comandi e le misure sono disponibili qui accanto.";
  canvas.after(fallback);
}
const send=(kind,extra={})=>worker?.postMessage({kind,...extra});
function action(name,value){
  if(!frame||frame.result)return;
  if(name==="gate"){decision=estimate(frame.series);}
  send("action",{action:name,value});
}
function finish(result){
  running=false;
  $("seven-result").hidden=false;
  $("seven-result").dataset.won=String(result.won);
  $("seven-result-title").textContent=result.won?"★ Giorno completato":"Riprova la manovra";
  const finalDepth=frame.current.basin;
  $("seven-outcome").textContent=day===2
    ? `${result.note} Profondità finale ${fmt(finalDepth,2)} m su ${fmt(days[1].redDepth,2)} m.`
    : result.note;
  const next=$("seven-next");next.hidden=!result.won || (day===2&&storm);
  let caption;
  if(day===1){
    const bridge=peak(frame.series,"bridge"), village=peak(frame.series,"village");
    const lead=result.crossing!=null&&result.alarmAt!=null?` La campana è suonata ${fmt(Math.abs(result.crossing-result.alarmAt)/60)} min ${result.alarmAt<result.crossing?"prima":"dopo"} la tacca gialla.`:"";
    caption=`Ponte (menta) ${fmt(bridge.t/60)} min, villaggio (oro) ${fmt(village.t/60)} min. I picchi distano ${fmt((village.t-bridge.t)/60)} min.${lead} Una funzione del tempo racconta la storia di un punto.`;
    if(result.won){unlocked=true;save("1");$("day-2").disabled=false;next.textContent="Giorno 2 →";}
  }else{
    const r=decision??estimate(frame.series), remaining=days[1].redDepth-r.depth;
    caption=r.slope>0&&remaining>0
      ? `A ${fmt(r.at/60)} min la profondità saliva di ${fmt(r.slope*100,2)} cm/min. Mancavano ${fmt(remaining*100)} cm. (limite − h) / h′ ≈ ${fmt(remaining/r.slope)} min, da confrontare con i 20 min di chiusura. La pendenza della tangente stima la derivata su un intervallo breve.`
      : `Al momento osservato la pendenza era ${fmt(r.slope*100,2)} cm/min. Una stima del tempo alla tacca richiede una salita positiva e una quota sotto il limite.`;
    if(result.won&&!storm)next.textContent="Prova il temporale che accelera →";
  }
  $("seven-explanation").textContent=caption;
  graph($("seven-result-chart"),frame.series,{day,end:true,limit:day===1?days[0].yellowDepth:days[1].redDepth,projection:day===2?decision:null,mark:result.alarmAt??result.closeAt});
  if(result.won)$("countdown").textContent=`Mancano ${7-day} giorni alla piena`;
  $("seven-result").scrollIntoView({block:"start"});
}
function render(data){
  if(data.error){running=false;$("seven-cue").textContent=data.error;return;}
  frame=data;scene?.sample(data);
  if(day===1 && data.current.bridge>1.3 && data.alarmAt==null) {
    $("seven-cue").textContent="La curva sale al ponte. Al villaggio l’onda arriva dopo.";
  }
  const current=data.current, limit=day===1?days[0].yellowDepth:days[1].redDepth;
  $("seven-time").textContent=`${fmt(current.t/60)} min simulati`;
  $("seven-time").dataset.seconds=current.t;
  $("seven-reading").textContent=day===1
    ? `Villaggio ${fmt(current.village,2)} m · gialla ${fmt(limit,2)} m`
    : `Bacino ${fmt(current.basin,2)} m · riserva 2,18 m · rossa ${fmt(limit,2)} m`;
  $("seven-stake").textContent=`Pianta un’asta · ${3-data.stakes.length}`;
  if(data.stakes.length===3){place=false;canvas.dataset.place="false";$("seven-stake").setAttribute("aria-pressed","false");}
  $("seven-stake").disabled=data.stakes.length===3;
  for(const button of document.querySelectorAll("[data-station]"))button.disabled=data.stakes.length===3;
  $("seven-alarm").disabled=data.alarmAt!=null;
  $("seven-alarm").textContent=data.alarmAt==null?"Suona la campana":`Allarme a ${fmt(data.alarmAt/60)} min`;
  $("seven-gate").disabled=data.closeAt!=null;
  $("seven-gate").textContent=data.closeAt==null?"Chiudi la paratoia":current.t>=data.closeAt+1200?"Paratoia chiusa":`Chiusura · ancora ${fmt((1200+data.closeAt-current.t)/60)} min`;
  const forecast=tangent?estimate(data.series):null;
  scene?.project(forecast?.future??null);
  $("seven-prediction").hidden=!tangent;
  $("seven-prediction").textContent=forecast?`Tra 20 min: ${fmt(forecast.future,2)} m se continua a salire di ${fmt(forecast.slope*100,2)} cm/min.`:"Attendi due letture per misurare la salita.";
  graph($("seven-chart"),data.series,{day,limit,projection:forecast,stakes:data.stakes.length,mark:data.alarmAt??data.closeAt});
  if(data.result){$("seven-run").disabled=true;$("seven-run").textContent="Giorno finito";finish(data.result);}
}
function open(number,accelerating=false){
  worker?.terminate();day=number;storm=accelerating;frame=null;running=place=tangent=false;decision=null;
  canvas.dataset.place="false";scene?.go();scene?.project(null);
  $("seven-result").hidden=true;$("seven-run").disabled=false;$("seven-run").textContent="Avvia";
  $("seven-title").textContent=`Giorno ${day} · ${days[day-1].title}${storm?" · Temporale in accelerazione":""}`;
  $("seven-objective").textContent=days[day-1].objective;
  $("seven-cue").textContent=day===1?"Fra sette giorni arriva la piena. Misura l’onda al ponte e al villaggio.":storm?"Ora la salita accelera. Aggiorna la tangente mentre cambia il livello.":"La paratoia impiega 20 minuti. Fai una previsione prima di manovrarla.";
  for(const id of ["seven-stake","seven-alarm","suggested-stakes"])$(id).hidden=day!==1;
  for(const id of ["seven-gate","seven-tangent"])$(id).hidden=day!==2;
  document.querySelector('[data-place="gate"]').hidden=day===1;
  for(const id of ["seven-stake","seven-tangent"])$(id).setAttribute("aria-pressed","false");
  $("day-1").setAttribute("aria-current",day===1?"step":"false");
  $("day-2").setAttribute("aria-current",day===2?"step":"false");$("day-2").disabled=!unlocked;
  $("countdown").textContent=`Mancano ${8-day} giorni alla piena`;
  worker=new Worker(new URL("../sim/seven-days-worker.mjs",import.meta.url),{type:"module"});
  worker.onmessage=e=>render(e.data);
  send("open",{day,storm});send("rate",{value:Number($("seven-rate").value)});
}
$("day-1").onclick=()=>open(1);
$("day-2").onclick=()=>open(2);
$("seven-run").onclick=()=>{running=!running;send(running?"run":"pause");$("seven-run").textContent=running?"Pausa":"Riprendi";};
$("seven-rate").onchange=()=>send("rate",{value:Number($("seven-rate").value)});
$("seven-stake").onclick=()=>{place=!place;canvas.dataset.place=String(place);$("seven-stake").setAttribute("aria-pressed",String(place));};
$("seven-alarm").onclick=()=>action("alarm");
$("seven-gate").onclick=()=>action("gate");
$("seven-tangent").onclick=()=>{tangent=!tangent;$("seven-tangent").setAttribute("aria-pressed",String(tangent));if(frame)render(frame);};
$("seven-retry").onclick=()=>{open(day,storm);window.scrollTo(0,0);};
$("seven-next").onclick=()=>{if(day===1)open(2);else open(2,true);window.scrollTo(0,0);};
document.querySelectorAll("[data-camera]").forEach(b=>b.onclick=()=>scene?.go(b.dataset.camera));
document.querySelectorAll("[data-station]").forEach(b=>b.onclick=()=>action("stake",gauges[b.dataset.station]));
window.addEventListener("pagehide",()=>{worker?.terminate();scene?.destroy();});
open(1);
