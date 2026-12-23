import {randomUuid} from './ids.ts';

export const gameIds = ['ruscello', 'game-02', 'game-03', 'game-04'] as const;
export type GameId = typeof gameIds[number];
export type AttemptState = 'concluded' | 'abandoned' | 'numeric-error';
export interface LevelAttempt {
  attemptId: string; levelId: string; levelVersion: string; scoringVersion: string;
  state: AttemptState; outcome:'victory'|'incomplete'|'abandoned'|'numeric-error'; score: number; waterPoints: number; objectPoints: number;
  collected: boolean[]; initialAreaM2: number; peakPondM2: number; targetAreaM2: number;
  conclusionReason: 'manual' | 'quiet' | 'abandoned' | 'numeric-error';
  startedAt: string; concludedAt: string; simulatedSeconds: number; realSeconds: number;
  digLog: {step: number; cells: number[]}[];
  obstacleConfig: {trajectoryVersion: string; seed: number; obstacles: {id: number; row: number; left: number; width: number; travel: number; interval: number; phaseSteps: number}[]};
}
export interface TeamSession {
  schemaVersion: 1; gameId: 'ruscello'; gameVersion: string; codeRevision: string;
  scoringVersion: string; sessionId: string; teamName: string;
  state: 'active' | 'completed'; startedAt: string; finalizedAt: string | null;
  revision: number; currentLevel: string; levelVersions: {id:string;version:string}[];
  attempts: LevelAttempt[]; selectedAttemptIds: (string | null)[]; levelScores: (number | null)[];
  activeAttempt?: {attemptId:string;levelId:string;levelVersion:string;startedAt:string;initialAreaM2:number};
  total: number; maximum: 300; saveState: 'pending' | 'saved';
}

export function newTeamSession(teamName: string, levelVersions: {id:string;version:string}[], sessionId = randomUuid()): TeamSession {
  const now = new Date().toISOString();
  return {schemaVersion:1,gameId:'ruscello',gameVersion:'0.4.0',codeRevision:import.meta.env?.VITE_RUSCELLO_REVISION ?? 'working',
    scoringVersion:'peak-retention-v1',sessionId,teamName,state:'active',startedAt:now,finalizedAt:null,revision:1,
    currentLevel:levelVersions[0]!.id,levelVersions:levelVersions.map(x=>({...x})),attempts:[],
    selectedAttemptIds:levelVersions.map(()=>null),levelScores:levelVersions.map(()=>null),total:0,maximum:300,saveState:'pending'};
}

export function parseTeamSession(value: string | null): TeamSession | undefined {
  try {
    const s = JSON.parse(value ?? 'null') as TeamSession;
    if (!s || s.schemaVersion!==1 || s.gameId!=='ruscello' || typeof s.sessionId!=='string' ||
      typeof s.teamName!=='string' || !Array.isArray(s.levelVersions) || s.levelVersions.length!==3 ||
      !Array.isArray(s.attempts) || !Array.isArray(s.selectedAttemptIds) || !Array.isArray(s.levelScores) ||
      s.selectedAttemptIds.length!==3 || s.levelScores.length!==3 || !Number.isInteger(s.revision) ||
      !Number.isInteger(s.total) || s.total<0 || s.total>300 || s.maximum!==300 ||
      !['active','completed'].includes(s.state) || !['pending','saved'].includes(s.saveState)) return undefined;
    if (new Set(s.attempts.map(a=>a.attemptId)).size!==s.attempts.length) return undefined;
    const sum = s.levelScores.reduce<number>((total,score)=>total+(score ?? 0),0);
    if (sum!==s.total || (s.state==='completed' && (!s.finalizedAt || s.levelScores.some(x=>x===null)))) return undefined;
    for (let i=0;i<3;i++) {
      const id=s.selectedAttemptIds[i];
      if (id===null) { if (s.levelScores[i]!==null) return undefined; continue; }
      const attempt=s.attempts.find(a=>a.attemptId===id);
      if (!attempt || attempt.state!=='concluded' || attempt.levelId!==s.levelVersions[i]!.id || attempt.score!==s.levelScores[i]) return undefined;
    }
    return s;
  } catch { return undefined; }
}

export function addAttempt(session: TeamSession, attempt: LevelAttempt): boolean {
  if (session.state!=='active' || session.attempts.some(a=>a.attemptId===attempt.attemptId)) return false;
  const index=session.levelVersions.findIndex(v=>v.id===attempt.levelId && v.version===attempt.levelVersion);
  if (index<0 || attempt.score<0 || attempt.score>100 || !Number.isInteger(attempt.score)) return false;
  if(attempt.state==='concluded' && (attempt.waterPoints!==Math.floor(70*Math.min(1,attempt.peakPondM2/attempt.targetAreaM2)) ||
      attempt.objectPoints!==attempt.collected.filter(Boolean).length*10 || attempt.score!==attempt.waterPoints+attempt.objectPoints)) return false;
  if((attempt.state==='concluded'&&(attempt.outcome!=='victory'&&attempt.outcome!=='incomplete'))||
     (attempt.state==='abandoned'&&attempt.outcome!=='abandoned')||(attempt.state==='numeric-error'&&attempt.outcome!=='numeric-error'))return false;
  session.attempts.push(structuredClone(attempt));
  if(session.activeAttempt?.attemptId===attempt.attemptId)session.activeAttempt=undefined;
  session.saveState='pending';
  if (attempt.state==='concluded') {
    const oldId=session.selectedAttemptIds[index];
    const old=session.attempts.find(a=>a.attemptId===oldId);
    const better=!old || attempt.score>old.score || (attempt.score===old.score &&
      (Date.parse(attempt.concludedAt)<Date.parse(old.concludedAt) ||
       (attempt.concludedAt===old.concludedAt && attempt.attemptId<old.attemptId)));
    if (better) { session.selectedAttemptIds[index]=attempt.attemptId; session.levelScores[index]=attempt.score; }
  }
  recalculate(session); return true;
}

export function finalizeSession(session: TeamSession): boolean {
  if (session.state==='completed') return true;
  if (session.levelScores.some(x=>x===null)) return false;
  session.state='completed'; session.finalizedAt=new Date().toISOString(); session.revision++;
  return true;
}

export function checkpointSession(session: TeamSession, levelId: string) {
  if (session.state!=='active' || !session.levelVersions.some(x=>x.id===levelId)) return false;
  session.currentLevel=levelId; session.revision++; session.saveState='pending'; return true;
}

function recalculate(session: TeamSession) {
  session.total=session.levelScores.reduce<number>((n,x)=>n+(x??0),0);
  session.revision++;
}
