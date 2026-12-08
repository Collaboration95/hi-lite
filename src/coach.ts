import type { BeamZone, CoachResult, MoveId, NodResult, SituationId, Span } from './types.ts';

// Ordered alternatives favour longer matches when they start at the same position.
const heavyPhrases: Array<[RegExp, MoveId]> = [
  [/\b(?:don['’]?t|dont|dun) stress(?: bro| lah| sia)?\b/i, 'name-weight'],
  [/\bsleep early(?: can already| can alr| lah)?\b/i, 'dont-fix-yet'],
  [/\bcan already\b/i, 'dont-fix-yet'],
  [/\bjiayou(?: lah| bro)?\b/i, 'name-weight'],
  [/\bchill(?: lah| bro)?\b/i, 'name-weight'],
  [/\brelax(?: lah| bro)?\b/i, 'name-weight'],
  [/\bat least\b/i, 'drop-the-at-least'],
  [/\bit['’]?s not that bad\b/i, 'name-weight'],
  [/\byou['’]?ll be fine\b/i, 'name-weight'],
  [/\beveryone also like that\b/i, 'say-what-you-hear'],
  [/\bthink positive\b/i, 'drop-the-at-least'],
  [/\bcheer up\b/i, 'name-weight'],
  [/\b(?:don['’]?t|dont|dun) think so much\b/i, 'dont-fix-yet'],
  [/\b(?:don['’]?t|dont|dun) overthink(?: lah)?\b/i, 'dont-fix-yet'],
  [/\bjust ignore\b/i, 'dont-fix-yet'],
  [/\bsame lah\b/i, 'say-what-you-hear'],
  [/\bcould be worse\b/i, 'drop-the-at-least'],
  [/\bothers have it worse\b/i, 'drop-the-at-least'],
  [/\byou got this\b/i, 'name-weight'],
  [/\bjust study\b/i, 'dont-fix-yet'],
  [/\b(?:don['’]?t|dont|dun) worry(?: lah| bro)?\b/i, 'name-weight'],
  [/\b(?:don['’]?t|dont|dun) say that(?: lah)?\b/i, 'name-weight'],
  [/\b(?:don['’]?t|dont|dun) be sad(?: lah)?\b/i, 'name-weight'],
  [/\bsmall matter(?: lah)?\b/i, 'name-weight'],
  [/\bno big deal\b/i, 'name-weight'],
  [/\bnot a big deal\b/i, 'name-weight'],
  [/\b(?:will|confirm) pass(?: one| lah)?\b/i, 'drop-the-at-least'],
  [/\b(?:just )?tahan(?: lah| a bit| abit)?\b/i, 'name-weight'],
  [/\bbo\s?bian(?: lah)?\b/i, 'say-what-you-hear'],
  [/\bcan lah\b/i, 'name-weight'],
  [/\bdrink more water\b/i, 'dont-fix-yet'],
  [/\bjust rest(?: lah| early)?\b/i, 'dont-fix-yet'],
  [/\bgo sleep(?: lah| early)?\b/i, 'dont-fix-yet'],
  [/\boverreacting\b/i, 'say-what-you-hear'],
  [/\bman up\b/i, 'name-weight'],
  [/\bget over it\b/i, 'name-weight'],
  [/\btry harder\b/i, 'dont-fix-yet'],
  [/\bjust push through(?: lah)?\b/i, 'name-weight'],
  [/\balmost over(?: lah)?\b/i, 'drop-the-at-least'],
  [/\bjust memori[sz]e(?: lah)?\b/i, 'dont-fix-yet'],
  [/\bstay strong(?: lah| bro)?\b/i, 'name-weight'],
  [/\bbe strong(?: lah| bro)?\b/i, 'name-weight'],
  [/\b(?:it['’]?ll|it will) pass(?: lah)?\b/i, 'drop-the-at-least'],
  [/\bsuck it up(?: lah)?\b/i, 'name-weight'],
  [/\bno choice(?: lah| la)?\b/i, 'say-what-you-hear'],
  [/\beveryone also stress(?:ed)?(?: lah)?\b/i, 'say-what-you-hear'],
  [/\b(?:just )?sleep it off(?: lah)?\b/i, 'dont-fix-yet'],
];

const sighPatterns: RegExp[] = [
  /\bsleep early can already\b/i,
  /\bsleep early(?: can alr| lah)?\b/i,
  /\bdrink more water\b/i,
  /\bgo sleep(?: early| lah)?\b/i,
  /\bjust sleep it off\b/i,
  /\bjust (?:study|memori[sz]e|sleep|rest|ignore|tahan)\b/i,
  /\byou['’]?ll be fine\b/i,
];

const pityWordPhrases: RegExp[] = [
  /\bpoor thing(?: lah)?\b/i,
  /\bso sad for you\b/i,
  /\bfeel so bad for you\b/i,
  /\b(?:i |we )?pity you\b/i,
  /\bmust be so hard for you\b/i,
  /\bso fragile\b/i,
];

const takeOverPhrases: RegExp[] = [
  /\b(?:don['’]?t|dont|dun) worry(?:,)?\s+(?:we['’]?ll|we will|we|i['’]?ll|i will)\s+(?:cover|handle|do|take)(?:\s+(?:you|it|your\s+\w+))?\b/i,
  /(?<!\b(?:should|shall|do|can|could|would)\s+)\b(?:we['’]?ll|we will|we can|we|i['’]?ll|i will)\s+(?:just\s+)?(?:take|do|handle|cover|present)\s+(?:your\s+(?:slides|part|work|section|half|portion|presentation)|for you|it for you)\b/i,
  /(?<!\b(?:should|shall|do|can|could|would)\s+)\b(?:we['’]?ll|we will|we can|we|i['’]?ll|i will)\s+(?:just\s+)?cover you\b/i,
  /(?<!\b(?:should|shall|do|can|could|would)\s+)\b(?:we['’]?ll|we will|we can|we|i['’]?ll|i will)\s+(?:just\s+)?handle(?:\s+(?:it|this|everything|that|your\s+\w+))?\b/i,
  /\byou just rest(?: lah)?\b/i,
  /\bjust rest(?:,)?\s+(?:we|i)(?:['’]?ll)?\s+(?:handle|got|do|cover|settle)(?:\s+(?:it|this|you))?\b/i,
  /\brest first(?:,)?\s+(?:we|i)(?:['’]?ll)?\s+(?:settle|handle|got|do|cover)(?:\s+(?:it|this|everything))?\b/i,
  /\btake it easy(?:,)?\s+(?:we|i)(?:['’]?ll)?\s+(?:handle|got|do|cover)(?:\s+(?:it|this|you))?\b/i,
  /\bno need to (?:do anything|do your part|do the slides|present|come)\b/i,
  /\b(?:don['’]?t|dont|dun) need to (?:do your part|do anything|do the slides|present|come)\b/i,
  /\bsit (?:this one|this|it) out\b/i,
  /\btake (?:an? )?mc\b/i,
  /\bskip (?:the )?present(?:ation|ing)\b/i,
  /\btake a break from (?:our|the) group\b/i,
  /(?<!\b(?:should|shall|do|can|could|would)\s+)\b(?:we['’]?ll|we will|we can|we|i['’]?ll|i will)\s+(?:just\s+)?take over(?:\s+(?:it|your\s+(?:slides|part|work|section|half|portion|presentation)))?\b/i,
];

const avoidPhrases: RegExp[] = [
  /\bok(?:ay)?\s+noted\b/i,
  /\bnoted(?: with thanks| lah| thx)?\b/i,
  /\banyway\b(?:…|\.\.\.)?/i,
  /\blet['’]?s not talk about (?:that|it|this)\b/i,
  /\bchang(?:ing|e) (?:the )?topic\b/i,
  /\bok(?:ay)?\s+lol\b/i,
  /(?<=^\s*)(?:k+|ok(?:ay)?)(?=\s*[.!]?\s*$)/i,
  /\bmoving on\b/i,
  /\byou seem fine(?: though| tho| lah)?\b/i,
  /\byou look fine(?: though| tho| lah)?\b/i,
  /\b(?:don['’]?t|dont) look (?:depressed|sick|ill)\b/i,
  /\bback to (?:work|slides|the project|fyp|business)\b/i,
  /\bno need to share\b/i,
  /\btoo much info\b/i,
  /\btmi\b/i,
  /\b(?:don['’]?t|dont|dun) tell (?:the )?(?:lecturer|prof(?:essor)?|teacher|tutor)\b/i,
  /(?<!\b(?:you|u)\s+)\b(?:i\s+)?(?:don['’]?t|dont|dun)\s+(?:want to|wanna)\s+deal with (?:all\s+)?(?:this|it|that)\b/i,
  /\bi\s+(?:can['’]?t|cant)\s+deal with (?:all\s+)?(?:this|it|that)\b/i,
  /\bnot my problem\b/i,
  /\bcan we not(?:\s+(?:talk about (?:this|it|that)|do (?:this|that)))?\b/i,
];

const NAME_WEIGHT =
  /\b(?:heavy|tough|hard|rough|painful|lonely|exhausted|overwhelmed|drained|sian|sounds|hear you|sorry to hear)\b/i;

const OFFER_TO_STAY =
  /\b(?:take your time|no rush|grab(?: a)? kopi|(?:i['’]?m|i am) here|here for you|stay (?:with you|on call)|still awake|sit (?:with you|on call)|(?:want to|wanna) (?:talk|call)|call|listen|vent)\b/i;

const OPEN_QUESTION =
  /\b(?:what|how|when|where|why|want to|wanna|would you|do you want|can i)\b[^?]*\?/i;

function detectListeningMove(text: string): MoveId | null {
  if (NAME_WEIGHT.test(text)) return 'name-weight';
  if (OFFER_TO_STAY.test(text)) return 'offer-to-stay';
  if (OPEN_QUESTION.test(text)) return 'ask-one-thing';
  return null;
}

const ADDRESSED_TO_TEAMMATE = /\b(?:you|your|yours|u)\b|\bstill keen\b/i;

const CHOICE_MARKER =
  /\b(?:up to (?:you|u)|your call|(?:you|u) decide|keen|(?<!\bi\s+(?:don['’]?t\s+|dont\s+|dun\s+)?)want (?:me |us )?to|(?<!\bi\s+(?:don['’]?t\s+|dont\s+|dun\s+)?)wanna|do (?:you|u) want|would (?:you|u) (?:want|like|prefer)|prefer|which (?:part|section|slides|one)|what works for (?:you|u)|swap|split)\b/i;

const CHOICE_OR = /\b\w+[^.!?]*\bor\b[^.!?]*\w+\b/i;

function offersChoice(text: string): boolean {
  return ADDRESSED_TO_TEAMMATE.test(text) && (CHOICE_MARKER.test(text) || CHOICE_OR.test(text));
}

function toSpan(text: string, match: RegExpExecArray): Span {
  return {
    start: match.index,
    end: match.index + match[0].length,
    text: text.slice(match.index, match.index + match[0].length),
  };
}

function findFirstMatch(draft: string, patterns: RegExp[]): RegExpExecArray | null {
  let best: RegExpExecArray | null = null;
  for (const pattern of patterns) {
    const match = pattern.exec(draft);
    if (!match) continue;
    if (
      !best ||
      match.index < best.index ||
      (match.index === best.index && match[0].length > best[0].length)
    ) {
      best = match;
    }
  }
  return best;
}

function findOpenedMatch(
  draft: string,
): { span: Span; extra: Span | null; zone: 'pity' | 'avoid'; move: MoveId } | null {
  const pityWord = findFirstMatch(draft, pityWordPhrases);
  const takeOver = findFirstMatch(draft, takeOverPhrases);
  const avoid = findFirstMatch(draft, avoidPhrases);

  let earliestPity: RegExpExecArray | null = null;
  if (pityWord && takeOver) {
    earliestPity =
      pityWord.index < takeOver.index ||
      (pityWord.index === takeOver.index && pityWord[0].length >= takeOver[0].length)
        ? pityWord
        : takeOver;
  } else {
    earliestPity = pityWord ?? takeOver;
  }

  if (!earliestPity && !avoid) return null;

  const avoidWins =
    avoid !== null &&
    (earliestPity === null ||
      avoid.index < earliestPity.index ||
      (avoid.index === earliestPity.index && avoid[0].length > earliestPity[0].length));

  if (avoidWins && avoid) {
    return { span: toSpan(draft, avoid), extra: null, zone: 'avoid', move: 'keep-them-in' };
  }

  if (pityWord) {
    const pityStart = pityWord.index;
    const pityEnd = pityStart + pityWord[0].length;
    const nonOverlappingTakeOver =
      takeOver && (takeOver.index >= pityEnd || takeOver.index + takeOver[0].length <= pityStart)
        ? toSpan(draft, takeOver)
        : null;
    return {
      span: toSpan(draft, pityWord),
      extra: nonOverlappingTakeOver,
      zone: 'pity',
      move: 'offer-choice',
    };
  }

  return {
    span: toSpan(draft, takeOver!),
    extra: null,
    zone: 'pity',
    move: 'offer-choice',
  };
}

export function coachRules(
  situation: SituationId,
  draft: string,
  source: 'rules' | 'demo' = 'rules',
): CoachResult {
  if (situation === 'opened') {
    const hit = findOpenedMatch(draft);
    if (hit) {
      return {
        highlight: hit.span,
        extra: hit.extra,
        sigh: null,
        move: hit.move,
        zone: hit.zone,
        source,
      };
    }
    if (offersChoice(draft)) {
      return {
        highlight: null,
        extra: null,
        sigh: null,
        move: 'offer-choice',
        good: true,
        zone: 'equal',
        source,
      };
    }
    return { highlight: null, extra: null, sigh: null, move: 'offer-choice', zone: null, source };
  }

  const matches = heavyPhrases
    .flatMap(([pattern, move]) => {
      const match = pattern.exec(draft);
      return match ? [{ match, move }] : [];
    })
    .sort((a, b) => a.match.index - b.match.index || b.match[0].length - a.match[0].length);

  const first = matches[0];
  if (!first) {
    const listeningMove = detectListeningMove(draft);
    if (listeningMove) {
      return {
        highlight: null,
        extra: null,
        sigh: null,
        move: listeningMove,
        good: true,
        zone: null,
        source,
      };
    }
  }

  let sigh: Span | null = null;
  if (first) {
    const firstStart = first.match.index;
    const firstEnd = firstStart + first.match[0].length;
    for (const pattern of sighPatterns) {
      const m = pattern.exec(draft);
      if (m && (m.index >= firstEnd || m.index + m[0].length <= firstStart)) {
        sigh = toSpan(draft, m);
        break;
      }
    }
  }

  return {
    highlight: first ? toSpan(draft, first.match) : null,
    extra: null,
    sigh,
    move: first?.move ?? (situation === 'numb' ? 'offer-to-stay' : 'ask-one-thing'),
    zone: null,
    source,
  };
}

export function checkRewriteRules(situation: SituationId, text: string): NodResult {
  if (situation === 'opened') {
    const hit = findOpenedMatch(text);
    if (hit) {
      return { nod: false, zone: hit.zone, source: 'rules' };
    }
    const zone: BeamZone | null = offersChoice(text) ? 'equal' : null;
    return { nod: zone === 'equal', zone, source: 'rules' };
  }

  const hasMinimiser = coachRules(situation, text).highlight !== null;
  const listening = detectListeningMove(text) !== null;
  return { nod: !hasMinimiser && listening, zone: null, source: 'rules' };
}
