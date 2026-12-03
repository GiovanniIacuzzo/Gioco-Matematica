const ns="http://www.w3.org/2000/svg";
export const fmt=(n,d=1)=>new Intl.NumberFormat("it-IT",{maximumFractionDigits:d}).format(n);
export const palette=["#72eee0","#ffdb77","#ea9ffc"];
export function estimate(series){
  const last=series.at(-1),first=series[Math.max(0,series.length-7)];
  if(last.t<=first.t)return null;
  const slope=(last.basin-first.basin)/((last.t-first.t)/60);
  return {at:last.t, depth:last.basin, slope, future:last.basin+20*slope};
}
export function peak(series,key){
  return series.reduce((a,b)=>a[key]>=b[key]?a:b);
}
export function graph(target, series, options){
  const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 360 176");
  svg.setAttribute("role","img");svg.setAttribute("aria-label","Grafico della profondità in metri e del tempo in minuti");
  function add(tag,attrs,text){
    const node=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    if(text)node.textContent=text;svg.append(node);
  }
  const last=series.at(-1);
  const data=options.end && options.day===1
    ? [{key:"bridge",color:palette[0]},{key:"village",color:palette[1]}]
    : options.day===2 ? [{key:"basin",color:palette[0]}]
      : Array.from({length:options.stakes},(_,i)=>({key:i,color:palette[i]}));
  const read=(row,key)=>typeof key==="number"?row.stakes[key]:row[key];
  const upper=Math.ceil(Math.max(4,options.projection?.future??0,...series.flatMap(r=>data.map(({key})=>read(r,key)??0))));
  const end=Math.max(3600,last.t,options.projection?last.t+1200:0);
  const X=t=>41+t/end*299,Y=h=>141-h/upper*110;
  for(let i=0;i<=4;i++){
    const height=upper*i/4,y=Y(height);
    add("line",{x1:41,x2:340,y1:y,y2:y,stroke:"#466574"});
    add("text",{x:34,y:y+4,"text-anchor":"end"},fmt(height,2));
    add("text",{x:41+i*74.75,y:160,"text-anchor":"middle"},fmt(end/240*i,0));
  }
  add("text",{x:12,y:18},"m");add("text",{x:322,y:173},"min");
  const line=(coords,color,dashed=false)=>add("polyline",{points:coords.map(([t,h])=>`${X(t)},${Y(h)}`).join(" "),
    fill:"none",stroke:color,"stroke-width":2.5,"stroke-dasharray":dashed?"6 4":"none"});
  for(const {key,color} of data)line(series.filter(row=>Number.isFinite(read(row,key))).map(row=>[row.t,read(row,key)]),color);
  if(options.limit)line([[0,options.limit],[end,options.limit]],options.day===1?"#ffdb77":"#ef8276",true);
  if(options.projection){
    const r=options.projection;
    line([[r.at,r.depth],[r.at+1200,r.future]],"#eeaefd",true);
  }
  if(options.end&&options.day===1){
    for(const {key,color} of data){const p=peak(series,key);add("circle",{cx:X(p.t),cy:Y(p[key]),r:4,fill:color});}
  }
  if(options.mark!=null)add("line",{x1:X(options.mark),x2:X(options.mark),y1:27,y2:142,stroke:"#e7e5cd","stroke-dasharray":"3 4"});
  if(!data.length)add("text",{x:61,y:59},"Pianta un’asta per tracciare una misura.");
  target.replaceChildren(svg);
}
