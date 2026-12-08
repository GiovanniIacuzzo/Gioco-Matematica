import {createServer} from 'node:http';
import {mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {randomUUID} from 'node:crypto';

const MAX_BODY=262144;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedGames=new Set(['ruscello','game-02','game-03','game-04']);
const allowedOrigins=new Set(['http://127.0.0.1:5173','http://127.0.0.1:4173']);

function bad(message,status=400){const e=new Error(message);e.status=status;return e;}
function comparable(value){const {savedAt,saveState,...session}=value;return JSON.stringify(session);}
export function validateSession(s) {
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

export async function writeSessionAtomically(directory,id,value) {
  const temp=join(directory,`.${randomUUID()}.tmp`), target=join(directory,`${id}.json`);
  try { await writeFile(temp,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600}); await rename(temp,target); }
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
    let raw='';
    try {
      for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>MAX_BODY)throw bad('Request too large.',413);}
      const session=validateSession(JSON.parse(raw));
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
        }
        const value={...session,saveState:'saved',savedAt:new Date().toISOString()};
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
