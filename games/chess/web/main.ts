import './style.css';
import { mount } from './ui.mjs';
import { readSharedSession } from '../../../shared/session.ts';
import { beginRace, submitScore, deliver } from '../../../shared/round.ts';
import { deadlineOf, stages } from '../../../shared/cup.ts';
import { deliveryPrompt } from '../../../shared/sprint.ts';

const session = readSharedSession()!;
const cup = session.cup!;
const home = () => location.replace(new URL('./', document.baseURI));
const heat = () => cup.rounds.chess;
mount({
  home,
  team: session.teamName,
  minutes: cup.minutes,
  mode: new URLSearchParams(location.search).get('mode') ?? 'classic',
  race: stages(cup.code, 'chess', cup.minutes),
  heat,
  start: () => !!beginRace(session, 'chess'),
  deadline: () => deadlineOf(cup, heat()!),
  submit: (index, points) => submitScore(session, 'chess', index, points),
  finish: (expired) => {
    if (expired || confirm(deliveryPrompt(heat()!.best))) {
      deliver(session, 'chess');
      home();
    }
  },
});
