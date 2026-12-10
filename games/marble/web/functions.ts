export type Expr = { kind:'num'; value:number } | {kind:'x'} | {kind:'parameter';name:string} | {kind:'unary';op:'+'|'-';value:Expr} |
  {kind:'binary';op:'+'|'-'|'*'|'/';left:Expr;right:Expr} | {kind:'power';left:Expr;right:Expr} |
  {kind:'call';name:'sin'|'cos'|'sqrt'|'abs';value:Expr};
export interface Curve {id:string; expression:string; from:number; to:number; segments:[number,number,number,number][];}
export const curveJoinTolerance=.16;
/** Join curve ends that are already within one ball radius. The shared point
 * is used by both rendering and the native/Wasm collision geometry. */
export function joinNearbyCurveEndpoints(curves:Curve[],tolerance=curveJoinTolerance):Curve[]{
  const joined=curves.map(curve=>({...curve,segments:curve.segments.map(segment=>[...segment] as [number,number,number,number])}));
  const endpoints=(curve:Curve)=>[
    {point:[curve.segments[0]![0],curve.segments[0]![1]] as [number,number],set:(x:number,y:number)=>{curve.segments[0]![0]=x;curve.segments[0]![1]=y;}},
    {point:[curve.segments.at(-1)![2],curve.segments.at(-1)![3]] as [number,number],set:(x:number,y:number)=>{curve.segments.at(-1)![2]=x;curve.segments.at(-1)![3]=y;}}
  ];
  for(let i=0;i<joined.length;i++)for(let j=i+1;j<joined.length;j++){
    const left=endpoints(joined[i]!),right=endpoints(joined[j]!);
    for(const a of left)for(const b of right){
      const distance=Math.hypot(a.point[0]-b.point[0],a.point[1]-b.point[1]);
      if(distance>1e-9&&distance<=tolerance){const x=(a.point[0]+b.point[0])/2,y=(a.point[1]+b.point[1])/2;a.set(x,y);b.set(x,y);}
    }
  }
  return joined;
}
const allowedVars=new Set(['x','m','q','a','h','k','A','w','p']);
function tokenize(source:string){
  if(source.length>160)throw new Error('Formula troppo lunga (massimo 160 caratteri).');
  const tokens=source.match(/\s*(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]+|[()+\-*/^])/g)??[];
  if(tokens.join('').trim()!==source.trim())throw new Error('Usa numeri, x, parametri, parentesi e + − × ÷ ^.');
  return tokens.map(x=>x.trim()).filter(Boolean);
}
export function parseExpression(source:string):Expr{
  const ts=tokenize(source);let i=0,depth=0,nodes=0;
  const primary=():Expr=>{if(++nodes>96)throw new Error('La formula è troppo complessa.');const t=ts[i++];if(!t)throw new Error('Formula incompleta.');
    if(t==='+'||t==='-')return {kind:'unary',op:t,value:primary()};
    if(t==='('){if(++depth>12)throw new Error('Troppe parentesi annidate.');const e=expr();if(ts[i++]!==')')throw new Error('Manca una parentesi di chiusura.');depth--;return e;}
    if(/^(?:\d|\.)/.test(t)){const value=Number(t);if(!Number.isFinite(value))throw new Error('Numero non valido.');return {kind:'num',value};}
    if(allowedVars.has(t))return t==='x'?{kind:'x'}:{kind:'parameter',name:t};
    if(['sin','cos','sqrt','abs'].includes(t)){if(ts[i++]!=='(')throw new Error(`Dopo ${t} serve una parentesi.`);const value=expr();if(ts[i++]!==')')throw new Error('Manca una parentesi di chiusura.');return {kind:'call',name:t as 'sin'|'cos'|'sqrt'|'abs',value};}
    throw new Error(`Simbolo non consentito: ${t}.`);
  };
  const power=():Expr=>{let left=primary();if(ts[i]==='^'){i++;const right=primary();if(right.kind!=='num'||!Number.isInteger(right.value)||Math.abs(right.value)>8)throw new Error('L’esponente deve essere un intero fra −8 e 8.');left={kind:'power',left,right};}return left;};
  const product=():Expr=>{let left=power();while(ts[i]==='*'||ts[i]==='/'){const op=ts[i++] as '*'|'/';left={kind:'binary',op,left,right:power()};}return left;};
  const expr=():Expr=>{let left=product();while(ts[i]==='+'||ts[i]==='-'){const op=ts[i++] as '+'|'-';left={kind:'binary',op,left,right:product()};}return left;};
  if(!ts.length)throw new Error('Scrivi una funzione.');const result=expr();if(i!==ts.length)throw new Error(`Token inatteso: ${ts[i]}.`);return result;
}
export type Parsed = {ast:Expr; source:string; parameters:Record<string,number>};
export function compileFormula(source:string,parameters:Record<string,number>={}):Parsed {
  const ast=parseExpression(source);
  for(const name of source.match(/\b(?:m|q|a|h|k|A|w|p)\b/g)??[])if(!Number.isFinite(parameters[name]))throw new Error(`Parametro ${name} non definito.`);
  return {ast,source,parameters:{...parameters}};
}
export function evaluate(e:Expr,x:number,parameters:Record<string,number>={}):number{
  switch(e.kind){case'num':return e.value;case'x':return x;case'parameter':return parameters[e.name]??NaN;case'unary':return e.op==='-'?-evaluate(e.value,x,parameters):evaluate(e.value,x,parameters);
    case'binary':{const a=evaluate(e.left,x,parameters),b=evaluate(e.right,x,parameters);return e.op==='+'?a+b:e.op==='-'?a-b:e.op==='*'?a*b:a/b;}
    case'power':return evaluate(e.left,x,parameters)**evaluate(e.right,x,parameters);case'call':{const a=evaluate(e.value,x,parameters);return e.name==='sin'?Math.sin(a):e.name==='cos'?Math.cos(a):e.name==='sqrt'?Math.sqrt(a):Math.abs(a);}}
}
export function sampleCurve(id:string,formula:Parsed,from:number,to:number):Curve{
  if(!Number.isFinite(from)||!Number.isFinite(to)||from>=to)throw new Error('Intervallo non valido: il primo estremo deve essere minore del secondo.');
  const segments:[number,number,number,number][]=[];const value=(x:number)=>evaluate(formula.ast,x,formula.parameters);
  const append=(a:number,ya:number,b:number,yb:number,depth:number)=>{
    const mid=(a+b)/2,ym=value(mid),finiteEnds=Number.isFinite(ya)&&Number.isFinite(yb)&&Math.abs(ya)<100&&Math.abs(yb)<100;
    if(!finiteEnds||!Number.isFinite(ym)||Math.abs(ym)>=100){if(depth<14){append(a,ya,mid,ym,depth+1);append(mid,ym,b,yb,depth+1);}return;}
    const chordError=Math.abs(ym-(ya+yb)/2),jump=Math.abs(yb-ya);
    if(depth<14&&(chordError>.002||b-a>.04||jump>(to-from)*.12)){append(a,ya,mid,ym,depth+1);append(mid,ym,b,yb,depth+1);return;}
    segments.push([a,ya,b,yb]);if(segments.length>4096)throw new Error('Curva troppo complessa: riduci frequenza o intervallo.');
  };
  const initial=64;for(let i=0;i<initial;i++){const a=from+(to-from)*i/initial,b=from+(to-from)*(i+1)/initial;append(a,value(a),b,value(b),0);}
  if(!segments.length)throw new Error('La formula non produce un tratto finito nell’intervallo.');return {id,expression:formula.source,from,to,segments};
}
