import type {TeamSession} from '../game/team-session';
import {parseTeamSession} from '../game/team-session.ts';

const activeKey='ruscello:team:active:v1';
const key=(id:string)=>`ruscello:team:${id}:v1`;
const outbox=(id:string)=>`ruscello:outbox:${id}:v1`;

export class TeamStore {
  private storage?:Storage;
  constructor(storage?:Storage) {this.storage=storage;}
  loadActive() {
    try {const id=this.storage?.getItem(activeKey);return id?parseTeamSession(this.storage?.getItem(key(id))??null):undefined;}
    catch{return undefined;}
  }
  load(sessionId:string) {try{return parseTeamSession(this.storage?.getItem(key(sessionId))??null);}catch{return undefined;}}
  save(session:TeamSession) {
    try {
      if(!this.storage)return false;
      const body=JSON.stringify(session);
      this.storage.setItem(key(session.sessionId),body);
      this.storage.setItem(outbox(session.sessionId),body);
      this.storage.setItem(activeKey,session.sessionId);
      return true;
    }catch{return false;}
  }
  async sync(session:TeamSession) {
    try {
      if(!this.storage||!navigator.onLine)return false;
      const pending=this.storage.getItem(outbox(session.sessionId));
      if(!pending)return session.saveState==='saved';
      const response=await fetch('/api/results',{method:'POST',headers:{'Content-Type':'application/json'},body:pending});
      if(!response.ok)return false;
      const reply=await response.json() as {saved?:boolean;sessionId?:string;revision?:number};
      if(reply.saved!==true||reply.sessionId!==session.sessionId||reply.revision!==session.revision)return false;
      this.storage.removeItem(outbox(session.sessionId));
      session.saveState='saved';
      this.storage.setItem(key(session.sessionId),JSON.stringify(session));
      return true;
    }catch{return false;}
  }
  async retry(session:TeamSession) {return this.sync(session);}
  clearActive(){try{this.storage?.removeItem(activeKey);}catch{}}
  clearAll(){
    try {if(!this.storage)return false;const keys:string[]=[];for(let i=0;i<this.storage.length;i++){const k=this.storage.key(i);if(k?.startsWith('ruscello:team:')||k?.startsWith('ruscello:outbox:'))keys.push(k);}for(const k of keys)this.storage.removeItem(k);return true;}catch{return false;}
  }
}
