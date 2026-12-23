import {validOfficial,official,advances} from '../../shared/cup.ts';
import {cupReport} from '../../shared/score.ts';
import {report} from '../../shared/score.ts';
import {points as hydroPoints} from '../../games/ruscello/web/hydro/model.ts';
import {levels as hydroLevels} from '../../games/ruscello/web/hydro/levels.ts';
import {createServer} from 'node:http';
import {mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {randomUUID} from 'node:crypto';

const MAX_BODY=2*1024*1024;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedGames=new Set(['ruscello','game-02','game-03','game-04']);
const collectionGames=s=>s.maximum===900?['ruscello','marble-star-challenge','curve-architect']:['ruscello','marble-star-challenge'];
const allowedOrigins=new Set(['http://127.0.0.1:5173','http://127.0.0.1:4173']);

function bad(message,status=400){const e=new Error(message);e.status=status;return e;}
function comparable(value){const {savedAt,saveState,result,...session}=value;return JSON.stringify(session);}
function advancesCollection(current,next){
  if(current.schemaVersion!==next.schemaVersion)return false;
  if(current.schemaVersion===3)return current.teamName===next.teamName&&current.startedAt===next.startedAt&&advances(current.cup,next.cup);
  if(current.schemaVersion!==2)return true;
  if(current.teamName!==next.teamName||current.startedAt!==next.startedAt)return false;
  for(const gameId of collectionGames(current)){const a=current.games[gameId],b=next.games[gameId];if(!a||!b)return false;
    if(a.status==='completed'&&JSON.stringify(a)!==JSON.stringify(b))return false;
    const attempts=new Map(b.attempts.map(x=>[x.attemptId,x]));for(const old of a.attempts)if(JSON.stringify(attempts.get(old.attemptId))!==JSON.stringify(old))return false;
    for(let i=0;i<3;i++)if(a.levelScores[i]!==null&&(b.levelScores[i]===null||b.levelScores[i]<a.levelScores[i]))return false;
  }return true;
}
export function validateSession(s) {
  if(s?.schemaVersion===3){
 if(!validOfficial(s))throw bad('Invalid tournament.');
 return official(s);
 }
 if(s?.schemaVersion===2)return validateCollectionSession(s);
  if (!s || s.schemaVersion!==1 || !allowedGames.has(s.gameId) || !uuid.test(s.sessionId) ||
      typeof s.teamName!=='string' || !s.teamName.trim() || [...s.teamName].length>24 ||
      typeof s.gameVersion!=='string'||typeof s.codeRevision!=='string'||typeof s.scoringVersion!=='string'||
      !Number.isFinite(Date.parse(s.startedAt))||typeof s.currentLevel!=='string'||
      !['active','completed'].includes(s.state) || !Number.isInteger(s.revision) || s.revision<1 ||
      !Array.isArray(s.levelVersions) || s.levelVersions.length!==3 || !Array.isArray(s.attempts) ||
      !Array.isArray(s.selectedAttemptIds) || s.selectedAttemptIds.length!==3 ||
      !Array.isArray(s.levelScores) || s.levelScores.length!==3 || s.maximum!==300 ||
      !Number.isInteger(s.total) || s.total<0 || s.total>300) throw bad('Session structure is invalid.');
  if (s.gameId!=='ruscello') throw bad('This local service only accepts Ruscello results.',422);
  const ids=new Set(), levelIds=s.levelVersions.map(x=>x?.id);
  if (new Set(levelIds).size!==3 || s.levelVersions.some(x=>typeof x.id!=='string'||typeof x.version!=='string') || !levelIds.includes(s.currentLevel)) throw bad('Invalid level versions.');
  for (const a of s.attempts) {
    if (!a || !uuid.test(a.attemptId) || ids.has(a.attemptId) || !levelIds.includes(a.levelId) ||
      !['concluded','abandoned','numeric-error'].includes(a.state) ||
      !['victory','incomplete','abandoned','numeric-error'].includes(a.outcome) || !Number.isInteger(a.score) || a.score<0 || a.score>100 ||
      !Number.isInteger(a.waterPoints) || a.waterPoints<0 || a.waterPoints>70 || !Number.isInteger(a.objectPoints) ||
      a.objectPoints<0 || a.objectPoints>30 || a.score!==a.waterPoints+a.objectPoints ||
      !Array.isArray(a.collected)||a.collected.length!==3||a.collected.some(x=>typeof x!=='boolean') ||
      ![a.initialAreaM2,a.peakPondM2,a.targetAreaM2,a.simulatedSeconds,a.realSeconds].every(x=>Number.isFinite(x)&&x>=0) ||
      a.initialAreaM2<=0 || a.peakPondM2>a.initialAreaM2+1e-8 ||
      !['manual','quiet','abandoned','numeric-error'].includes(a.conclusionReason) ||
      !Number.isFinite(Date.parse(a.startedAt))||!Number.isFinite(Date.parse(a.concludedAt)) ||
      !a.obstacleConfig || typeof a.obstacleConfig.trajectoryVersion!=='string'||!Number.isInteger(a.obstacleConfig.seed) ||
      !Array.isArray(a.obstacleConfig.obstacles) || !Array.isArray(a.digLog) || a.digLog.length>512)
      throw bad('Invalid attempt record.');
    if(a.state==='concluded' && !['manual','quiet'].includes(a.conclusionReason)) throw bad('A concluded attempt needs a normal ending reason.');
    if(a.state!=='concluded' && a.conclusionReason!=='abandoned'&&a.conclusionReason!=='numeric-error') throw bad('Invalid unsuccessful ending reason.');
    if((a.state==='concluded'&&a.outcome!=='victory'&&a.outcome!=='incomplete')||
      (a.state==='abandoned'&&a.outcome!=='abandoned')||(a.state==='numeric-error'&&a.outcome!=='numeric-error'))throw bad('Attempt outcome does not match its state.');
    if (a.state==='concluded') {
      if(a.levelVersion!==s.levelVersions.find(x=>x.id===a.levelId).version || a.scoringVersion!==s.scoringVersion) throw bad('Attempt version does not match the session.');
      const water=Math.floor(70*Math.min(1,a.peakPondM2/a.targetAreaM2));
      const objects=a.collected.filter(Boolean).length*10;
      if (!a.targetAreaM2 || a.waterPoints!==water || a.objectPoints!==objects) throw bad('Attempt score does not match recorded measurements.');
      const victory=a.peakPondM2>=a.targetAreaM2&&a.collected.every(Boolean);
      if((a.outcome==='victory')!==victory)throw bad('Victory outcome does not match measured goal conditions.');
    } else if (a.score!==0) throw bad('Abandoned and failed attempts cannot contribute points.');
    let lastStep=-1,totalDigCells=0;
    for (const e of a.digLog) {
      if (!Number.isInteger(e.step)||e.step<=lastStep||!Array.isArray(e.cells)||e.cells.length>1296||
          e.cells.some((c,i)=>!Number.isInteger(c)||c<0||c>=2304||(i>0&&c<=e.cells[i-1]))) throw bad('Invalid compact excavation log.');
      totalDigCells+=e.cells.length;if(totalDigCells>32000)throw bad('Excavation log is too large.');
      lastStep=e.step;
    }
    ids.add(a.attemptId);
  }
  let sum=0;
  for(let i=0;i<3;i++) {
    const id=s.selectedAttemptIds[i], score=s.levelScores[i];
    if(id===null) {if(score!==null) throw bad('A missing selected attempt has a score.');continue;}
    const a=s.attempts.find(x=>x.attemptId===id);
    if(!a||a.state!=='concluded'||a.levelId!==s.levelVersions[i].id||a.score!==score) throw bad('Selected result does not match attempt history.');
    const best=s.attempts.filter(x=>x.state==='concluded'&&x.levelId===s.levelVersions[i].id)
      .sort((x,y)=>y.score-x.score||Date.parse(x.concludedAt)-Date.parse(y.concludedAt)||x.attemptId.localeCompare(y.attemptId))[0];
    if(best?.attemptId!==id) throw bad('The selected attempt is not the stable best result.');
    sum+=score;
  }
  if(sum!==s.total || (s.state==='completed' && (s.levelScores.some(x=>x===null)||!Number.isFinite(Date.parse(s.finalizedAt)))) ||
    (s.state==='active'&&s.finalizedAt!==null)) throw bad('Session total or finalization is inconsistent.');
  return s;
}

export function validateCollectionSession(s){
  if(!s||s.schemaVersion!==2||s.gameId!=='collection'||!uuid.test(s.sessionId)||typeof s.teamName!=='string'||!s.teamName.trim()||[...s.teamName].length>24||typeof s.codeRevision!=='string'||
    !['active','completed'].includes(s.state)||!Number.isSafeInteger(s.revision)||s.revision<1||!Number.isFinite(Date.parse(s.startedAt))||
    s.maximum!==(s.games?.['curve-architect']?900:600)||!Number.isInteger(s.total)||s.total<0||s.total>s.maximum||!s.games||typeof s.games!=='object')throw bad('Collection session structure is invalid.');
  let total=0;const globalAttemptIds=new Set();
  const hydro=s.games.ruscello?.scoringVersion==='hydro-v2';
  const expectedLevels={'curve-architect':['curve-01','curve-02','curve-03'],ruscello:hydro?['hydro-01','hydro-02','hydro-03']:['first-stream','stone-switchback','sliding-screen'],'marble-star-challenge':['marble-01','marble-02','marble-03']};
  for(const gameId of collectionGames(s)){
    const g=s.games[gameId];if(!g||!['not-started','in-progress','completed'].includes(g.status)||typeof g.gameVersion!=='string'||typeof g.scoringVersion!=='string'||
      !Array.isArray(g.levelVersions)||g.levelVersions.length!==3||g.levelVersions.some(x=>typeof x!=='string')||!Array.isArray(g.attempts)||!Array.isArray(g.selectedAttemptIds)||g.selectedAttemptIds.length!==3||!Array.isArray(g.levelScores)||g.levelScores.length!==3||
      !Number.isInteger(g.total)||g.total<0||g.total>300||!('finalizedAt'in g))throw bad(`Invalid ${gameId} participation.`);
    const ids=new Set();for(const a of g.attempts){if(!a||!uuid.test(a.attemptId)||ids.has(a.attemptId)||typeof a.levelId!=='string'||typeof a.levelVersion!=='string'||
        !Number.isInteger(a.score)||a.score<0||a.score>100||a.maximum!==100||!['concluded','abandoned','numeric-error'].includes(a.state)||
        !Number.isFinite(Date.parse(a.startedAt))||!Number.isFinite(Date.parse(a.concludedAt))||!a.details||typeof a.details!=='object'||Array.isArray(a.details)||globalAttemptIds.has(a.attemptId)||(a.state!=='concluded'&&a.score!==0))throw bad('Invalid game attempt.');
      const versionIndex=expectedLevels[gameId].indexOf(a.levelId);if(versionIndex<0||g.levelVersions[versionIndex]!==a.levelVersion)throw bad('Attempt level version does not match the game catalog.');
      if(a.state==='concluded'){
        if(gameId==='curve-architect'){
          const {collectedStars:got,maximumStars:max,goal,used}=a.details;
          const par=[1,1,2][versionIndex];
          if(max!==[2,2,3][versionIndex]||!Number.isInteger(got)||got<0||got>max||typeof goal!=='boolean'||!Number.isInteger(used)||used<0)throw bad('Invalid interpolation measurements.');
          const bonus=goal&&got===max?25/(1+.25*Math.max(0,used-par)):0;
          if(a.score!==Math.round(Math.round((60*got/max+(goal?15:0)+bonus)*100)/100))throw bad('Curve Architect score mismatch.');
        }else if(gameId==='marble-star-challenge'){
          const got=a.details.collectedStars,max=a.details.maximumStars;if(!Number.isInteger(got)||!Number.isInteger(max)||max!==3||got<0||got>max||a.score!==Math.floor(100*got/max))throw bad('Marble score does not match collected stars.');
        }else if(hydro){
          const l=hydroLevels[versionIndex], d=a.details;
          if(!Array.isArray(d.litres)||d.litres.length!==l.targets.length||
             ![...d.litres,d.lost,d.channels,d.tank].every(v=>Number.isInteger(v*4)&&typeof v==='number'&&v>=0&&v<=100)||
             d.litres.reduce((a,b)=>a+b,0)+d.lost+d.channels+d.tank!==100||
             !Array.isArray(d.stars)||d.stars.length!==l.stars.length||!Array.isArray(d.wet)||d.wet.length!==l.red.length||
             ![...d.stars,...d.wet].every(v=>typeof v==='boolean')||!Number.isInteger(d.used)||d.used<0||d.used>1292||
             a.levelVersion!=='2.0.0'||a.score!==hydroPoints(l,d,d.used).total)throw bad('Hydro Challenge measurements or score are invalid.');
        }else{
          const peak=a.details.peakPondM2,target=a.details.targetAreaM2,collected=a.details.collected;if(!Number.isFinite(peak)||!Number.isFinite(target)||target<=0||peak<0||!Array.isArray(collected)||collected.length!==3||collected.some(x=>typeof x!=='boolean'))throw bad('Ruscello measurements are invalid.');
          const expected=Math.floor(70*Math.min(1,peak/target))+collected.filter(Boolean).length*10;if(a.score!==expected)throw bad('Ruscello score does not match measured water and objects.');
        }
      }
      ids.add(a.attemptId);globalAttemptIds.add(a.attemptId);}
    let gameTotal=0;for(let i=0;i<3;i++){const selected=g.selectedAttemptIds[i],score=g.levelScores[i],levelId=expectedLevels[gameId][i];if(selected===null){if(score!==null)throw bad('Unplayed level has a score.');continue;}const a=g.attempts.find(x=>x.attemptId===selected);if(!a||a.state!=='concluded'||a.levelId!==levelId||a.score!==score)throw bad('Selected level score does not match an attempt.');const same=g.attempts.filter(x=>x.state==='concluded'&&x.levelId===a.levelId).sort((x,y)=>y.score-x.score||Date.parse(x.concludedAt)-Date.parse(y.concludedAt)||x.attemptId.localeCompare(y.attemptId));if(same[0]?.attemptId!==selected)throw bad('Selected attempt is not the best valid result.');gameTotal+=score;}
    if(g.scoringVersion!==(gameId==='ruscello'?(hydro?'hydro-v2':'peak-retention-v1'):gameId==='curve-architect'?'nodes-v1':'stars-proportional-v1')||g.attempts.some(a=>!expectedLevels[gameId].includes(a.levelId))||gameTotal!==g.total||(g.status==='completed'&&(g.levelScores.some(x=>x===null)||!Number.isFinite(Date.parse(g.finalizedAt))))||(g.status!=='completed'&&g.finalizedAt!==null)||(g.status==='not-started'&&g.attempts.length>0)||(g.status==='in-progress'&&g.levelScores.every(x=>x!==null)))throw bad('Game participation totals or state are inconsistent.');total+=gameTotal;
  }
  if(total!==s.total||(s.state==='active'&&s.finalizedAt!==null)||(s.state==='completed'&&!Number.isFinite(Date.parse(s.finalizedAt))))throw bad('Collection total or finalization is inconsistent.');return s;
}

export async function writeSessionAtomically(directory,id,value) {
  const temp=join(directory,`.${randomUUID()}.tmp`), target=join(directory,`${id}.json`);
  try { await writeFile(temp,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600,flush:true}); await rename(temp,target); }
  catch(e) { await rm(temp,{force:true}).catch(()=>{}); throw e; }
}

export function createResultsServer({resultsDirectory,write=writeSessionAtomically}={}) {
  const directory=resolve(resultsDirectory ?? new URL('../../results/',import.meta.url).pathname);
  const locks=new Map();
  return createServer(async(req,res)=>{
    const origin=req.headers.origin;
    res.setHeader('Cache-Control','no-store');
    if(req.url==='/health'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/json'});res.end('{"ok":true}');return;}
    if(req.url!=='/api/results'||req.method!=='POST'){res.writeHead(404);res.end();return;}
    if(!origin||!allowedOrigins.has(origin)){res.writeHead(403);res.end('Origin not allowed');return;}
    if(req.headers['content-type']?.split(';')[0]!=='application/json'){res.writeHead(415);res.end('JSON required');return;}
    let raw='',size=0;
    req.setEncoding('utf8');
    try {
      for await(const chunk of req){raw+=chunk;size+=Buffer.byteLength(chunk);if(size>MAX_BODY)throw bad('Request too large.',413);}
      let payload;
      try{payload=JSON.parse(raw)}catch{throw bad('Invalid JSON.')}
      const session=validateSession(payload);
      if(session.schemaVersion===2)delete session.result;
      await mkdir(directory,{recursive:true});
      const key=session.sessionId;
      const prior=locks.get(key)??Promise.resolve();
      const operation=prior.then(async()=>{
        const path=join(directory,`${key}.json`);
        let current;
        try{current=JSON.parse(await readFile(path,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
        if(current) {
          if(current.state==='completed') {
            if(comparable(current)===comparable(session)) return;
            throw bad('Finalized session is immutable.',409);
          }
          if(session.revision<current.revision) throw bad('Session revision is stale.',409);
          if(session.revision===current.revision) {
            if(comparable(current)===comparable(session)) return;
            throw bad('Conflicting session revision.',409);
          }
          if(!advancesCollection(current,session))throw bad('Session update removes or changes saved results.',409);
        }
        const value={...session,saveState:'saved',savedAt:new Date().toISOString()};
        if(session.schemaVersion>=2){
          value.result=session.schemaVersion===3?cupReport(session.cup):report(session,process.env.VITE_MARBLE_ONLY==='1');
          if(current){
            const backup=join(directory,'.previous');
            await mkdir(backup,{recursive:true});
            await writeSessionAtomically(backup,key,current);
          }
        }
        await write(directory,key,value);
      });
      locks.set(key,operation);
      try{await operation;}finally{if(locks.get(key)===operation)locks.delete(key);}
      res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({saved:true,sessionId:key,revision:session.revision}));
    } catch(e) {
      const status=e.status??500;res.writeHead(status,{'Content-Type':'application/json'});
      res.end(JSON.stringify({saved:false,error:status===500?'Local save failed.':e.message}));
    }
  });
}

if(import.meta.url===`file://${process.argv[1]}`){
  const server=createResultsServer({resultsDirectory:process.env.RUSCELLO_RESULTS_DIR ?? new URL('../../results/',import.meta.url).pathname});
  server.listen(4174,'127.0.0.1',()=>console.log(`Results service: http://127.0.0.1:4174 → ${process.env.RUSCELLO_RESULTS_DIR ?? resolve('results')}`));
}
