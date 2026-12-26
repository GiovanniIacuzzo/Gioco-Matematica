import './style.css';
import { mount, type Result } from './ui.ts';
import { readSharedSession, backupData, parseSession, storageKey } from '../../../shared/session.ts';
import { beginRace, submitScore, deliver } from '../../../shared/round.ts';
import { stages, deadlineOf } from '../../../shared/cup.ts';
import { slot } from '../../../shared/chessSlots.ts';
const session = readSharedSession()!;
const cup = session.cup!;
const params = new URLSearchParams(location.search);
const heat = () => cup.rounds.chess;
mount({
  mode: params.get('mode') ?? 'classic',
  team: session.teamName,
  key: session.sessionId,
  minutes: cup.minutes,
  code: cup.code,
  race: stages(cup.code, 'chess', cup.minutes).map(slot),
  home: () => location.replace(new URL('./', document.baseURI)),
  switchMode: (mode) => location.assign('?game=chess&mode=' + mode),
  heat,
  start: () => !!beginRace(session, 'chess'),
  deadline: () => deadlineOf(cup, heat()!),
  submit: (i, v) => submitScore(session, 'chess', i, v),
  finish: () => deliver(session, 'chess'),
  results: () => {
    const map = new Map<string, Result>();
    for (const store of backupData())
      for (const [k, v] of Object.entries(store)) {
        if (k !== storageKey && !k.startsWith(storageKey + ':archive:')) continue;
        const s = parseSession(v);
        const h = s?.cup?.rounds.chess;
        if (s && h?.end && s.cup?.code === cup.code && s.cup.minutes === cup.minutes)
          map.set(s.sessionId, { name: s.teamName, best: h.best, elapsed: h.end - h.start });
      }
    return [...map.values()];
  },
});
