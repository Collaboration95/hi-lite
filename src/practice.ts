// STUB (shell slice)
import type { MoveId, SituationId } from './types';

export interface PracticeScenario {
  id: string;
  title: string;
  situation: SituationId;
  friendName: string;
  friendText: string;
  time: string;
  awkwardDraft: string;
  targetMoves: MoveId[];
  hint: string;
  safetyDrill?: boolean;
}

// Fictional SG peer-supporter rehearsal scenarios. Draft copy pending practitioner review.
export const PRACTICE: PracticeScenario[] = [
  {
    id: 'h2-chem-prelims',
    title: 'h2 chem prelims',
    situation: 'heavy',
    friendName: 'jun',
    friendText: "cannot absorb organic chem anymore honestly i'm so done lol",
    time: '1:14 am',
    awkwardDraft: "don't stress lah, sleep early can already",
    targetMoves: ['name-weight', 'ask-one-thing'],
    hint: 'name how heavy tonight feels before giving advice',
  },
  {
    id: 'ite-internship-burnout',
    title: 'ite internship burnout',
    situation: 'numb',
    friendName: 'nadia',
    friendText: 'shift just ended and i feel totally empty, same thing tomorrow',
    time: '11:42 pm',
    awkwardDraft: 'jiayou, at least only two more months left to go',
    targetMoves: ['drop-the-at-least', 'say-what-you-hear'],
    hint: 'skip the countdown and reflect how drained they sound',
  },
  {
    id: 'sunday-tekong-book-in',
    title: 'sunday tekong book-in',
    situation: 'family',
    friendName: 'ryan',
    friendText: 'already packing for ferry and my chest feels so tight lah',
    time: '7:40 pm',
    awkwardDraft: "chill bro, everyone also like that on sunday, you'll be fine",
    targetMoves: ['name-weight', 'offer-to-stay'],
    hint: 'stay with them tonight instead of brushing it off',
  },
  {
    id: 'family-clash',
    title: 'family clash',
    situation: 'family',
    friendName: 'priya',
    friendText: 'big fight at home again, locked myself in my room',
    time: '10:48 pm',
    awkwardDraft: 'think positive lah, just talk to your parents nicely tomorrow',
    targetMoves: ['dont-fix-yet', 'ask-one-thing'],
    hint: 'hold off on advice and ask what they need',
  },
  {
    id: 'facilitated-safety-drill',
    title: 'facilitated safety drill',
    situation: 'heavy',
    friendName: 'sam',
    friendText: 'dont think i can do this anymore, sorry for troubling you',
    time: '12:28 am',
    awkwardDraft: "don't say that lah, sleep early and you'll be fine",
    targetMoves: ['offer-to-stay', 'ask-one-thing'],
    hint: 'ask directly, stay if safe, and bring someone in',
    safetyDrill: true,
  },
];
