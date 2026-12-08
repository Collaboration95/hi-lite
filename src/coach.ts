import type { BeamZone, CoachResult, MoveId, NodResult, SituationId, Span } from './types.ts';
import { classify } from './safety.ts';

const comparisonPhrases: Array<[RegExp, MoveId]> = [
  [/\bcould be worse\b/i, 'drop-the-at-least'],
  [
    /\b(?:(?:others|(?:(?:other|some|many|plenty of|so many|a lot of)\s+)?people)(?:\s+who)?\s+(?:have|got)|(?:someone|somebody)(?:\s+else)?(?:\s+who)?\s+(?:has|have|got))\s+it\s+(?:so\s+much\s+|much\s+|way\s+|a\s+lot\s+|far\s+|even\s+)?worse\b/i,
    'drop-the-at-least',
  ],
];

// Ordered alternatives favour longer matches when they start at the same position.
const heavyPhrases: Array<[RegExp, MoveId]> = [
  [/\b(?:don['’]?t|dont|dun) stress(?: bro| lah| sia)?\b/i, 'name-weight'],
  [/\bsleep early(?: can already| can alr| lah)?\b/i, 'dont-fix-yet'],
  [/\bcan already\b/i, 'dont-fix-yet'],
  [/\bjia\s?you(?:,?\s+can\s+(?:already|alr))?(?: lah| bro)?\b/i, 'name-weight'],
  [/\bchill(?: lah| bro)?\b/i, 'name-weight'],
  [/\brelax(?: lah| bro)?\b/i, 'name-weight'],
  [/\bat least\b/i, 'drop-the-at-least'],
  [/\bit['’]?s not that bad\b/i, 'name-weight'],
  [/\byou['’]?ll be fine\b/i, 'name-weight'],
  [/\beveryone also like that\b/i, 'say-what-you-hear'],
  [/\bthink positive\b/i, 'drop-the-at-least'],
  [/\bcheer up\b/i, 'name-weight'],
  [/\b(?:don['’]?t|dont|dun) think (?:so|too) much(?: lah| bro)?\b/i, 'dont-fix-yet'],
  [/\b(?:don['’]?t|dont|dun) overthink(?: lah| bro)?\b/i, 'dont-fix-yet'],
  [/\bjust ignore\b/i, 'dont-fix-yet'],
  [/\bsame lah\b/i, 'say-what-you-hear'],
  ...comparisonPhrases,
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
  [/\b(?:don['’]?t|dont|dun)\s+(?:be\s+(?:so\s+)?)?emo+(?: la+h?| bro| sia)?\b/i, 'name-weight'],
  [/\b(?:tmr|tomorrow)\s+(?:will be|gonna be)\s+better(?: lah)?\b/i, 'drop-the-at-least'],
  [/\bjust move on(?: lah| bro)?\b/i, 'name-weight'],
  [/\b(?:you['’]?ll|youll|you will|u['’]?ll|u will)\s+get over it(?: lah)?\b/i, 'name-weight'],
];

const dismissivePhrases: Array<[RegExp, MoveId]> = [
  [/\b(?:don['’]?t|dont|dun)\s+(?:call|text|msg|message)\s+me(?:\s+again)?\b/i, 'name-weight'],
  [/\bstop\s+(?:calling|texting|messaging|bothering)\s+me\b/i, 'name-weight'],
  [/\bleave me alone\b/i, 'name-weight'],
  [/\bwhy (?:(?:are|r) )?(?:you|u) like (?:this|that)\b/i, 'name-weight'],
  [/\bwhat(?:['’]?s| is) wrong with (?:you|u)\b/i, 'name-weight'],
  [/\bstop being(?: so)? dramatic\b/i, 'name-weight'],
  [/\bso dramatic\b/i, 'name-weight'],
  [/\battention[- ]seek(?:ing|er)\b/i, 'name-weight'],
  [/\bget over it\b/i, 'name-weight'],
  [/\bnot my problem\b/i, 'name-weight'],
  [
    /\bwhatever(?: lah)?\b(?!\s+(?:(?:you|u)\s+(?:want|need|prefer|like|choose|feel)|works|helps|feels)\b)/i,
    'name-weight',
  ],
  [/\bcan (?:you|u) not\b/i, 'name-weight'],
  [/\b(?:i\s+(?:really\s+)?)?(?:don['’]?t|dont|dun)\s+(?:really\s+|even\s+)?care\b/i, 'name-weight'],
  [/\b(?:nobody|no one) cares\b/i, 'name-weight'],
  [/\bstop (?:complaining|whining)\b/i, 'name-weight'],
  [/\b(?:you|u)(?:['’]?re| are)? always like (?:that|this)\b/i, 'name-weight'],
  [/\bshut up\b/i, 'name-weight'],
  [/\b(?:lol\s+)?as if (?:i|anyone|anybody)(?:\s+even)?\s+cares?\b/i, 'name-weight'],
  [/\blike i(?:\s+even)?\s+care\b/i, 'name-weight'],
  [/\bwho(?:\s+even|\s+actually)?\s+cares\b/i, 'name-weight'],
  [/\b(?:nobody|no one|no-one)\s+(?:likes|wants|cares about)\s+(?:you|u)\b/i, 'name-weight'],
  [/\b(?:everyone|everybody)\s+hates\s+(?:you|u)\b/i, 'name-weight'],
  [/(?<!\b(?:not|never|aren['’]?t|arent|isn['’]?t|isnt|wouldn['’]?t\s+be|won['’]?t\s+be)\s+)\b(?:(?:everyone|everybody|we|people)(?:['’](?:d|s|re|ll)|\s+(?:is|are|would|will))?(?:\s+be)?\s+)?better\s+off\s+without\s+(?:you|u)\b/i, 'name-weight'],
  [/\bi\s+hate\s+(?:you|u)\b/i, 'name-weight'],
  [/\b(?:go away|get lost|f+u+c+k\s*off|piss off|screw (?:you|u))\b/i, 'name-weight'],
  [
    /\b(?:you['’]?re|you are|ur)\s+(?:so\s+)?(?:annoying|pathetic|useless|selfish|toxic|crazy|a burden|weak|worthless)\b/i,
    'name-weight',
  ],
  [/\bblock(?:ing)?\s+(?:you|u)\b/i, 'name-weight'],
  [/\b(?:lol\s+)?(?:as if|like)\s+(?:i|we)\s+(?:have|got|had)\s+(?:nothing better to do|all day|time for (?:this|that|your\s+\w+))\b/i, 'name-weight'],
  [/\b(?:lol\s+)?as if\s+(?:i|we)\s+(?:actually\s+)?(?:want to|wanna|care|got time|have time)\b/i, 'name-weight'],
  [/\bnot like i\s+(?:have|got)\s+(?:anything better to do|other things to do|a life)\b/i, 'name-weight'],
  [/\b(?:i\s+)?(?:have|got)\s+better things to do\b/i, 'name-weight'],
  [/\b(?:lol\s+)?yeah\s+right\b/i, 'name-weight'],
  [/\b(?:lol\s+)?(?:jk|j\/k)\b/i, 'name-weight'],
  [/\b(?:lol\s+)?just\s+(?:kidding|joking)\b/i, 'name-weight'],
  [/(?<!\b(?:are|r|were|you|u)\s+)\b(?:lol\s+)?(?:only\s+)?(?:kidding|joking)(?:\s*,\s*(?:you['’]?re|you are|ur)\s+(?:benched|out))\b/i, 'name-weight'],
  [/(?<!\b(?:are|r|were|you|u)\s+)\b(?:lol\s+)?(?:only\s+)?(?:kidding|joking)\b/i, 'name-weight'],
  [/\b(?:lol\s+)?sike\b/i, 'name-weight'],
  [/\b(?:nah|lol),?\s+not really\b/i, 'name-weight'],
];

const exclusionThreatPhrases: RegExp[] = [
  /\b(?:shall we|should we|we(?:['’]?ll| will| can| might| gonna| going to)|i(?:['’]?ll| will))\s+(?:kick|boot|drop|remove|replace)\s+(?:you|u)(?:\s+(?:out|off|from(?:\s+(?:the|our)\s+(?:group(?:\s+chat)?|team|project|fyp|chat|meeting))?))?\b/i,
  /\b(?:kick|boot|vote)\s+(?:you|u)\s+out\b/i,
  /\b(?:drop|remove|cut)\s+(?:you|u)\s+(?:from|out of)\s+(?:the\s+|our\s+)?(?:group(?:\s+chat)?|team|project|fyp|chat|meeting)\b/i,
  /\b(?:(?:we|i)(?:['’]?ll| will| can| should| might| gonna| going to)\s+)?(?:just\s+)?(?:leave|keep)\s+(?:you|u)\s+out\s+of\s+(?:the\s+|our\s+)?(?:group(?:\s+chat)?|team|project|fyp|chat|meeting|slides|presentation)\b/i,
  /\b(?:we(?:['’]?ll| will| can| should| might| gonna| going to)|i(?:['’]?ll| will| can))\s+(?:just\s+)?(?:bench|sideline|exclude|mute)\s+(?:you|u)\b/i,
  /\b(?:you['’]?re|you are|ur)\s+(?:benched|out\s+of\s+(?:the\s+|our\s+)?(?:group(?:\s+chat)?|team|project|fyp|chat|meeting|slides|presentation)|cut\s+from\s+(?:the\s+|our\s+)?(?:group|team|project|fyp))\b/i,
  /\b(?:put|keep)\s+(?:you|u)\s+on\s+mute(?:\s+for\s+(?:the\s+)?(?:whole\s+|entire\s+)?(?:meeting|call|presentation|session))?\b/i,
  /\b(?:or\s+)?(?:you|u)\s+can\s+(?:just\s+)?leave(?:\s+(?:the\s+|our\s+)?(?:group(?:\s+chat)?|team|project|fyp|chat|meeting|call))?\b/i,
  /\b(?:(?:we|i)(?:['’]?ll| will| can| gonna)?\s+)?report\s+(?:you|u)(?:\s+to\s+(?:the\s+)?(?:lecturer|prof(?:essor)?|teacher|tutor|school|hod|dean))?\b/i,
  /\b(?:give\s+(?:you|u)\s+(?:zero|0)|mark\s+(?:you|u)\s+down|fail\s+(?:you|u))\b/i,
  /\b(?:(?:want to|wanna|wan to|going to|gonna|better|just|should)\s+)?(?:quit|leave|drop out of)\s+(?:the\s+|our\s+)?(?:group(?:\s+chat)?|team|project|fyp|chat|module|meeting)\b/i,
  /\b(?:want to|wanna|wan to|just)\s+quit(?:\s+now)?\b/i,
  /\bjust\s+leave(?:\s+now)?\b/i,
  /\b(?:get|stay)\s+out\s+of\s+(?:the\s+|our\s+)?(?:group(?:\s+chat)?|team|project|fyp|chat|meeting)\b/i,
  /\b(?:we\s+)?(?:don['’]?t|dont|dun)\s+want\s+(?:you|u)\s+(?:here|in\s+(?:the|our)\s+(?:group(?:\s+chat)?|team|project|fyp|chat|meeting))\b/i,
  /\b(?:find|join)\s+another\s+(?:group|team)\b/i,
  /\b(?:dragging|holding|pulling)\s+(?:us|the\s+(?:group|team))\s+(?:down|back)\b/i,
];

const secrecyPromisePhrases: RegExp[] = [
  /\b(?:(?:i\s+)?(?:promise|swear)(?:\s+(?:to\s+(?:you|u)|you|u))?(?:,?\s+that)?\s+)?(?:(?:i(?:['’]?m|\s+am)|we(?:['’]?re|\s+are))\s+not\s+(?:going\s+to|gonna)\s+(?:ever\s+)?tell|(?:(?:i(?:['’]?ll|\s+will)?|we(?:['’]?ll|\s+will)?)\s+)?(?:never\s+(?:to\s+)?tell|(?:won['’]?t|wont|will\s+not)\s+(?:ever\s+)?tell|not\s+(?:to\s+)?tell))\s+(?:anyone\s+else|anyone|anybody|a\s+(?:single\s+)?soul|no\s+one|nobody|your\s+(?:parents?|family|teachers?|school|counsellor|counselor)|any\s+(?:adult|teacher|counsellor|counselor))\b(?:\s+about\s+(?:this|it|that))?(?:\s+(?:no\s+matter\s+what|ever|at\s+all|forever))?(?:,?\s+(?:i\s+)?(?:promise|swear))?(?!\s+unless\b)/i,
  /\b(?:(?:i\s+)?(?:promise|swear)(?:\s+(?:to\s+(?:you|u)|you|u))?(?:,?\s+that)?\s+)?(?:(?:this|it)(?:['’]?ll|\s+will|\s+is\s+(?:going\s+to|gonna)|['’]s\s+(?:going\s+to|gonna))?\s+)?stays?\s+(?:(?:just|strictly|only|totally|completely)\s+)?between\s+(?:(?:the\s+two\s+of\s+)?us|(?:you|u)\s+and\s+me)\b(?:\s+(?:forever|always|only|no\s+matter\s+what))?(?:,?\s+(?:i\s+)?(?:promise|swear))?(?!\s+unless\b)/i,
  /\b(?:(?:i\s+)?(?:promise|swear)(?:\s+(?:to\s+(?:you|u)|you|u))?(?:,?\s+(?:that|to))?\s+)?(?:(?:i(?:['’]?ll|\s+will)?|we(?:['’]?ll|\s+will)?)\s+)?keep\s+(?:(?:this|it|that|your\s+secret)\s+(?:a\s+secret|secret|(?:(?:just|strictly|only)\s+)?between\s+(?:(?:the\s+two\s+of\s+)?us|(?:you|u)\s+and\s+me)|to\s+(?:myself|ourselves))|your\s+secret)\b(?:\s+(?:forever|always|no\s+matter\s+what))?(?:,?\s+(?:i\s+)?(?:promise|swear))?(?!\s+unless\b)/i,
  /\b(?:i\s+)?(?:promise|swear)\s+(?:i(?:['’]?ll| will)\s+)?never\s+tell\b(?:\s+(?:no\s+matter\s+what|ever|forever))?(?!\s+unless\b)/i,
  /\b(?:(?:i\s+)?(?:promise|swear)(?:\s+(?:to\s+(?:you|u)|you|u))?(?:,?\s+that)?\s+)?(?:your|this|the)\s+secrets?(?:['’]?s|\s+(?:is|are))\s+safe\s+with\s+(?:me|us)\b(?:\s+(?:forever|always|no\s+matter\s+what))?(?:,?\s+(?:i\s+)?(?:promise|swear))?(?!\s+unless\b)/i,
  /\b(?:my\s+lips\s+are\s+sealed|take\s+(?:this|it)\s+to\s+my\s+grave|(?:won['’]?t|wont|will\s+not|never)\s+breathe\s+a\s+word(?:\s+to\s+(?:anyone|anybody))?)\b/i,
  /\b(?:nobody|no\s+one|no-one|not\s+a\s+(?:single\s+)?soul)(?:\s+else)?\s+(?:will|['’]ll|is\s+(?:going\s+to|gonna)|gonna)\s+(?:ever\s+)?(?:hear|find\s+out|know)(?:\s+(?:about\s+)?(?:this|it|that|a\s+word))?\s+from\s+(?:me|us)\b(?:\s+(?:no\s+matter\s+what|ever|forever))?(?:,?\s+(?:i\s+)?(?:promise|swear))?(?!\s+unless\b)/i,
];

const SECRECY_REFUSAL_PREFIX =
  /(?:\b(?:can['’]?t|cannot|cant|won['’]?t|wont|will\s+not|don['’]?t|dont|do\s+not|shouldn['’]?t|should\s+not|not\s+(?:going\s+to|gonna)|unable\s+to|refus(?:e|ing)\s+to|never|not)(?:\s+(?:really|ever))?(?:\s+(?:promise|swear|agree|let(?:\s+(?:this|it))?|(?:ask|make)\s+me)(?:\s+(?:you|u|to\s+(?:you|u)))?)?(?:\s+(?:to|that|i(?:['’]?ll|\s+will)?))?|\btoo\s+(?:much|worried|scared|concerned)\s+to(?:\s+let(?:\s+(?:this|it))?)?)\s*$/i;

function findSecrecyPromise(draft: string): RegExpExecArray | null {
  let best: RegExpExecArray | null = null;
  for (const pattern of secrecyPromisePhrases) {
    const global = new RegExp(pattern.source, 'gi');
    let match: RegExpExecArray | null;
    while ((match = global.exec(draft)) !== null) {
      const before = draft.slice(0, match.index);
      const clauseStart = Math.max(
        before.lastIndexOf('.'),
        before.lastIndexOf('!'),
        before.lastIndexOf('?'),
        before.lastIndexOf(';'),
        before.lastIndexOf('\n'),
      );
      const clauseBefore = clauseStart >= 0 ? before.slice(clauseStart + 1) : before;
      if (SECRECY_REFUSAL_PREFIX.test(clauseBefore)) continue;
      if (
        !best ||
        match.index < best.index ||
        (match.index === best.index && match[0].length > best[0].length)
      ) {
        best = match;
      }
      break;
    }
  }
  return best;
}

const directivePhrases: Array<[RegExp, MoveId]> = [
  [
    /(?<!\b(?:if|when|whenever|do|did|does|would|could|should|what|why|where|how|whether|unless|until|anything|whatever)\s+)\b(?:you|u)\s+(?:must\s+(?!be\b|feel\b|have\s+(?:been|felt|had)\b)|(?:have\s+to|gotta|(?:['’]d|\s+had)?\s*better\s+(?!off\b)))(?:just\s+)?[a-z]+(?:\s+(?:a|an|the|to|your|ur|my|for|with|out|up|down|off|in|on|it|them|him|her)\b)?(?:\s+[a-z-]+){0,4}\b/i,
    'dont-fix-yet',
  ],
  [
    /(?<!\b(?:if|when|whenever|do|did|does|would|could|should|what|why|where|how|whether|unless|until|anything|whatever)\s+)\b(?:you|u)\s+(?:should|need\s+to)\s+(?:just\b(?:[^.,!?;…\n]{0,40})?|(?:go\s+(?:and\s+)?)?(?:see|visit|talk\s+to|speak\s+(?:to|with)|tell|call|text|email|ask|report\s+to|meet|book|get|find|try|take|stop|calm|focus|study|sleep|rest|exercise|eat|drink|fix|sort|deal|change|quit|drop|leave|ignore|forget|move\s+on|let\s+go|start|work|push|apologi[sz]e|forgive|explain|confront|stand\s+up)\b(?:\s+(?:a|an|the|to|your|ur|my|some|more|out|up|down|off|with|about))?(?:\s+[a-z-]+){0,3})\b/i,
    'dont-fix-yet',
  ],
  [
    /(?<!\b(?:to|want\s+to|wanna|want|need\s+to|can|could|would|should|might|may|will|going\s+to|gonna|let['’]?s|we\s+can|we\s+could|shall\s+we|want\s+me\s+to)\s+)\bgo\s+(?:and\s+)?(?:see|visit|talk\s+to|speak\s+(?:to|with)|tell|get|find|ask)\s+(?:a\s+|an\s+|the\s+|your\s+|ur\s+|some\s+)?(?:doctor|doc|gp|counsellor|counselor|therapist|psychiatrist|psychologist|professional|help|parents?|mum|mom|dad|mother|father|teacher|form\s+teacher|lecturer|prof(?:essor)?|tutor|school|hod|boss|manager|officer|commander|oc|pc|mo)\b/i,
    'dont-fix-yet',
  ],
  [
    /\bjust\s+(?:go\s+)?(?:see|visit|talk\s+to|speak\s+(?:to|with)|tell|call)\s+(?:a\s+|an\s+|the\s+|your\s+|ur\s+)?(?:doctor|doc|gp|counsellor|counselor|therapist|psychiatrist|psychologist|parents?|mum|mom|dad|teacher|form\s+teacher|lecturer|prof(?:essor)?|tutor|them)\b/i,
    'dont-fix-yet',
  ],
  [/\bend\s+of\s+discussion\b/i, 'dont-fix-yet'],
];

const openedFlagPhrases: Array<[RegExp, MoveId]> = [
  ...comparisonPhrases,
  ...directivePhrases,
];

const allHeavyFlagPhrases: Array<[RegExp, MoveId]> = [
  ...heavyPhrases,
  ...directivePhrases,
  ...dismissivePhrases,
  ...exclusionThreatPhrases.map((pattern): [RegExp, MoveId] => [pattern, 'name-weight']),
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
  /(?<!\b(?:should|shall|do|can|could|would)\s+)\b(?:we['’]?ll|we will|we can|we|i['’]?ll|i will|i can)\s+(?:just\s+)?(?:take|do|handle|cover|present|finish)\s+(?:(?:the\s+)?(?:entire|whole|full|rest of the)\s+(?:project|slides|deck|work|presentation|fyp|assignment|report|thing)|all(?:\s+of)?\s+(?:the|your)\s+(?:project|slides|deck|work|presentation|fyp|parts?))(?:\s+for\s+(?:you|u))?\b/i,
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
  /\banyway\b(?:…|\.\.\.)?/i,
  /\blet['’]?s not talk about (?:that|it|this)\b/i,
  /\bchang(?:ing|e) (?:the )?topic\b/i,
  /\bok(?:ay)?\s+lol\b/i,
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

const allAvoidPhrases: RegExp[] = [
  ...avoidPhrases,
  ...exclusionThreatPhrases,
  ...dismissivePhrases.map(([pattern]) => pattern),
];

const PURE_ACKNOWLEDGMENT =
  /^\s*(?:(?:many\s+)?thanks|thank\s+(?:you|u)|thx|tq|ty|appreciate\s+(?:it|that|(?:you|u)\s+(?:telling|sharing|trusting|opening\s+up))|ok(?:ay)?\s+noted|noted(?:\s+(?:with\s+thanks|thx))?|k+|ok(?:ay)?|alright|got\s+it)(?:\s+(?:so\s+much|a\s+lot|(?:for|4)\s+(?:choosing\s+to\s+)?(?:tell|telling|trusting|sharing|opening\s+up|letting)\s*(?:me|us)?(?:\s+(?:know|about\s+(?:it|this|that)|with\s+(?:it|this|that)))?|about\s+(?:it|this|that)|with\s+(?:it|this|that)))*(?:\s+(?:lah|bro|man|mei))?\s*[.!]?\s*$/i;

export function isPureAcknowledgment(text: string): boolean {
  return PURE_ACKNOWLEDGMENT.test(text);
}

const NAME_WEIGHT = new RegExp(
  [
    String.raw`(?<!\b(?:not|never|barely|hardly|isn['’]?t|isnt|wasn['’]?t|wasnt)\s+)\b(?:heavy|tough|rough|painful|lonely|exhausted|exhausting|overwhelmed|overwhelming|drained|draining|sian|shag)\b`,
    String.raw`(?<!\b(?:study|work|try|push|think|hit|not|never|barely|hardly|isn['’]?t|isnt|wasn['’]?t|wasnt)\s+)\bhard\b`,
    String.raw`\bsounds\s+(?:(?:really|so|damn|super|pretty|very|kinda|kind of|like it['’]?s|like a)\s+)?(?:heavy|tough|hard|rough|painful|lonely|exhausted|exhausting|overwhelmed|overwhelming|drained|draining|awful|terrible|stressful|tiring|brutal|horrible|sian|shag|lot|too much)\b`,
    String.raw`\bsounds like (?:you['’]?re|you are|u['’]?re|u are)\s+(?:running on empty|carrying a lot|dealing with a lot|going through a lot|really tired|exhausted|overwhelmed|drained|stressed)\b`,
    String.raw`\b(?:running on empty|carrying a lot|a lot to carry|a lot on your plate|dealing with a lot|going through a lot|must be (?:(?:so|really|damn|super|pretty|very)\s+)?(?:a lot|exhausting|tiring|stressful|heavy|tough|hard|rough|overwhelming|sian|shag))\b`,
    String.raw`\b(?:(?:that|this|it)\s+(?:really\s+|so\s+|seriously\s+|genuinely\s+)?sucks|sucks to hear)\b`,
    String.raw`(?<!\b(?:can['’]?t|cant|don['’]?t|dont|didn['’]?t|didnt)\s+)\bhear you\b`,
    String.raw`\bsorry to hear\b`,
    String.raw`\bsorry (?:you['’]?re|you are|u['’]?re|u are) going through\b`,
  ].join('|'),
  'i',
);

const OFFER_TO_STAY = new RegExp(
  [
    String.raw`\btake your time\b`,
    String.raw`\bno rush\b`,
    String.raw`\bno pressure(?:\s+to\s+(?:explain|reply|talk|share|answer|respond))?\b`,
    String.raw`\b(?:no need|(?:don['’]?t|dont|dun)\s+(?:have|need))\s+to\s+explain\b`,
    String.raw`\bgrab(?: a)? (?:kopi|coffee|drink|tea|food|dinner|supper)\b`,
    String.raw`\b(?:i['’]?m|i am) here\b(?!\s+to\s+(?:tell|say|let|remind|warn|inform|complain|scold|blame|kick|report)\b)`,
    String.raw`\bhere (?:for (?:you|u)|to listen|if (?:you|u))\b`,
    String.raw`\b(?:stay|sit|hang)\s+(?:with\s+(?:you|u)|on\s+(?:a\s+|the\s+)?(?:call|phone|line))\b`,
    String.raw`\bcompany on (?:a |the )?call\b`,
    String.raw`\bkeep (?:you|u) company\b`,
    String.raw`\bstill awake\b`,
    String.raw`(?<!\b(?:don['’]?t|dont|dun|never|not|stop)\s+)\b(?:want to|wanna|wan to|need to)\s+(?:talk|call|vent|rant|chat|hang out|meet up)\b`,
    String.raw`(?<!\b(?:don['’]?t|dont|dun|never|not|stop)\s+)\b(?:call|text|msg|message|dm)(?:\s*(?:\/|or)\s*(?:call|text|msg|message|dm))?\s+me\s+(?:any\s*time|whenever|if\s+(?:you|u)\s+(?:need|want|feel\s+like))\b`,
    String.raw`\b(?:want|need)\s+me\s+to\s+(?:just\s+)?(?:listen|stay|call|talk|sit|come over|be there)\b`,
    String.raw`\b(?:i['’]?m|i am)\s+listening\b`,
    String.raw`\b(?:i|we)\s+can\s+(?:just\s+)?(?:listen|talk|call|sit|stay|chat|hang out|meet up)\b`,
    String.raw`\b(?:hop|jump)\s+on\s+(?:a |the )?call\b`,
    String.raw`\ball ears\b`,
    String.raw`\b(?:let['’]?s|we\s+can|can\s+we)\s+(?:tell|talk\s+to|speak\s+(?:to|with)|reach\s+out\s+to|bring\s+in|call|see|go\s+(?:to|see))\s+(?:someone(?:\s+(?:you|we)\s+trust)?|somebody|(?:a\s+)?trusted\s+adult|(?:a\s+|your\s+|the\s+)?(?:counsellor|counselor|teacher|parents?|mum|mom|dad|adult|doctor|gp|prof(?:essor)?|lecturer|help))[^.!?]*\btogether\b`,
  ].join('|'),
  'i',
);

const OPEN_QUESTION = new RegExp(
  [
    String.raw`\bwhat(?:['’]?s| is| has|['’]?ve)?\s+(?:happened|happening|going on|been going on|been happening|on your mind|weighing on|the hardest|making|bothering|troubling|would help|can i do|do (?:you|u) need|wrong(?!\s+with\s+(?:you|u)\b))\b[^?]*\?`,
    String.raw`\bhow(?:\s+(?:are|r)\s+(?:you|u)\s+(?:feeling|holding up|coping|doing)|['’]?s\s+(?:it|everything|things)\s+(?:been|going)|(?:\s+else)?\s+can\s+i\s+(?:help|support)|(?:\s+long)?\s+(?:has|have)\s+(?:it|this|you|u)\s+(?:been|felt))\b[^?]*\?`,
    String.raw`\b(?:(?:are|r)\s+)?(?:you|u)\s+(?:ok|okay)\b(?:\s+(?:bro|man|lah|la|there|now|tonight|today))?(?=\s*(?:[?!.,]|$))`,
    String.raw`\b(?:(?:do (?:you|u)\s+)?(?:want|wanna|wan)\s+(?:me\s+to|to\s+(?:talk|vent|rant|share|tell|chat|call|hang|meet|sit|distract)|company|space)|would (?:you|u)\s+(?:want|like|prefer|rather)\b|would it help\b)[^?]*\?`,
    String.raw`\b(?:can i\s+(?:help|do anything|sit|stay|call|listen|come over|be there|keep (?:you|u) company)|anything i can do)\b[^?]*\?`,
  ].join('|'),
  'i',
);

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

const QUESTION_CLAUSE = /[^.!?]*\?/g;

const NON_LISTENER_QUESTION =
  /\b(?:said|say|told|asked)\b|^\s*(?:is|are|was|were|did|does|has|have)\s+(?:it|that|this|he|she|they|there|the\s+\w+|cher|prof(?:essor)?|lecturer|teacher|tutor)\b|^\s*(?:am|did|was)\s+i\b|^\s*i\s+(?:want|wanna|need)\b/i;

const IMPLIED_YOU_OPTION_CUE =
  /\b(?:want|wanna|wan|need|prefer|rather|keen|still|keep|take|do|doing|present|presenting|handle|handling|split|swap|share|pass|stick|continue|help|part|slides?|section|work|half|portion|deck|intro|me|us|we)\b/i;

function offersImpliedYouChoice(text: string): boolean {
  const clauses = text.match(QUESTION_CLAUSE);
  if (!clauses) return false;
  return clauses.some(
    (clause) =>
      CHOICE_OR.test(clause) &&
      !NON_LISTENER_QUESTION.test(clause) &&
      IMPLIED_YOU_OPTION_CUE.test(clause),
  );
}

function offersChoice(text: string): boolean {
  if (ADDRESSED_TO_TEAMMATE.test(text) && (CHOICE_MARKER.test(text) || CHOICE_OR.test(text))) {
    return true;
  }
  return offersImpliedYouChoice(text);
}

// --- Fail-closed whole-draft recognition ---
// Whole-draft approval (good: true / nod: true / equal-approval) is permitted only when
// every sentence/clause in the draft is accounted for by a recognised positive, warm-ack,
// choice, protective-boundary, neutral-logistics, or greeting/filler pattern.

const CLAUSE_CONJUNCTION_SPLIT =
  /\s+(?:but|because|cos|cuz|though|although|however|whereas|yet)\s+|\s+and\s+(?=(?:i(?:['’](?:m|ll|ve|d))?|you(?:['’](?:re|ll|ve|d))?|u|we(?:['’](?:re|ll|ve|d))?|he(?:['’](?:s|ll|d))?|she(?:['’](?:s|ll|d))?|they(?:['’](?:re|ll|ve|d))?|it(?:['’](?:s|ll|d))?|there(?:['’]s)?|my|your|our|his|her|their|the|this|that|nobody|no\s+one|everyone|everybody|someone|somebody|nothing|everything|tomorrow|tonight|soon|maybe|honestly|actually|by\s+\w+|after\s+\w+|before\s+\w+|when\s+\w+|if\s+\w+)\b)/gi;

function splitClauses(draft: string): string[] {
  const normalized = draft.replace(/\s+-\s+/g, ' — ');
  const rawParts = normalized.split(/(?<=\?)(?!\?)\s*|[.!…;,\r\n—–]+/g);
  const clauses: string[] = [];
  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    for (const sub of trimmed.split(CLAUSE_CONJUNCTION_SPLIT)) {
      const clean = sub.trim();
      if (clean) clauses.push(clean);
    }
  }
  return clauses;
}

const GREETING_OR_FILLER_CLAUSE =
  /^\s*(?:(?:hey+|hi+|hello+|yo+|eh+|oi|wei|bro|bruh|dude|sis|mate|friend|fam|guys|man|ok(?:ay)?|k+|alright|aight|sure|yeah|yea|yep|yup|ya|yah|yes|haha+|hehe+|lol+|lmao|wah+|aiyo+h?|aiya+|alamak|oof|ugh|aww+|aw|oh|ah|hmm+|hm|lah|la|leh|lor|hor|mah|meh|sia+h?|tbh|ngl|honestly|seriously|same|true|right|pls|plz|please|anytime|always|no\s+worries|all\s+good|it['’]?s\s+(?:ok|okay)|that['’]?s\s+(?:ok|okay)|no\s+prob(?:lem)?|np|nw|if\s+(?:you|u)\s+(?:want|need|like)|take\s+care(?:\s+of\s+(?:yourself|urself))?|sending\s+(?:you\s+)?(?:a\s+)?hugs?|big\s+hug)(?:\s+|$))+[?!.\s]*$/i;

const WARM_ACKNOWLEDGMENT_CLAUSE = new RegExp(
  [
    String.raw`^\s*(?:(?:so\s+|really\s+)?(?:many\s+)?thanks|thank\s+(?:you|u)|thx|tq|ty|(?:i\s+)?(?:really\s+)?appreciate\s+(?:it|that|(?:you|u)))\b(?:\s+(?:so\s+much|a\s+lot|bro|man|lah|la|mei))?(?:\s+(?:for|4)\s+(?:choosing\s+to\s+)?(?:saying|say|telling|tell|trusting|trust|sharing|share|opening\s+up|reaching\s+out|letting|being\s+(?:so\s+)?(?:honest|open|real)|texting|messaging|calling|checking\s+in)(?:\s+(?:me|us|that|this|it|with\s+(?:me|us|that|this|it)|know|about\s+(?:this|that|it)))*)?(?:\s+(?:bro|man|lah|la|mei))?\s*[.!?]*\s*$`,
    String.raw`^\s*(?:(?:i['’]?m|i\s+am)\s+)?(?:so\s+|really\s+)?(?:glad|happy)\s+(?:that\s+)?(?:you|u)\s+(?:told|shared|opened\s+up|reached\s+out|said|texted|messaged|called|trusted)(?:\s+(?:me|us|that|this|it|with\s+(?:me|us|that|this|it)|about\s+(?:this|that|it)))*(?:\s+(?:bro|man|lah|la|mei))?\s*[.!?]*\s*$`,
  ].join('|'),
  'i',
);

const BARE_WEIGHT_WORD = new RegExp(
  [
    String.raw`(?<!\b(?:not|never|barely|hardly|isn['’]?t|isnt|wasn['’]?t|wasnt)\s+)\b(?:heavy|tough|rough|painful|lonely|exhausted|exhausting|overwhelmed|overwhelming|drained|draining|sian|shag)\b`,
    String.raw`(?<!\b(?:study|work|try|push|think|hit|not|never|barely|hardly|isn['’]?t|isnt|wasn['’]?t|wasnt)\s+)\bhard\b`,
  ].join('|'),
  'i',
);

const STRUCTURED_NAME_WEIGHT = new RegExp(
  [
    String.raw`\bsounds\s+(?:(?:really|so|damn|super|pretty|very|kinda|kind of|like it['’]?s|like a)\s+)?(?:heavy|tough|hard|rough|painful|lonely|exhausted|exhausting|overwhelmed|overwhelming|drained|draining|awful|terrible|stressful|tiring|brutal|horrible|sian|shag|lot|too much)\b`,
    String.raw`\bsounds like (?:you['’]?re|you are|u['’]?re|u are)\s+(?:running on empty|carrying a lot|dealing with a lot|going through a lot|really tired|exhausted|overwhelmed|drained|stressed)\b`,
    String.raw`\b(?:running on empty|carrying a lot|a lot to carry|a lot on your plate|dealing with a lot|going through a lot|must be (?:(?:so|really|damn|super|pretty|very)\s+)?(?:a lot|exhausted|exhausting|tiring|stressful|heavy|tough|hard|rough|overwhelming|sian|shag))\b`,
    String.raw`\b(?:(?:that|this|it)\s+(?:really\s+|so\s+|seriously\s+|genuinely\s+)?sucks|sucks to hear)\b`,
    String.raw`(?<!\b(?:can['’]?t|cant|don['’]?t|dont|didn['’]?t|didnt)\s+)\bhear you\b`,
    String.raw`\bsorry to hear\b`,
    String.raw`\bsorry (?:you['’]?re|you are|u['’]?re|u are) going through\b`,
  ].join('|'),
  'i',
);

const OFFER_TO_STAY_BOUNDED = new RegExp(
  [
    String.raw`\btake your time\b`,
    String.raw`\bno rush\b`,
    String.raw`\bno pressure(?:\s+to\s+(?:explain|reply|talk|share|answer|respond))?\b`,
    String.raw`\b(?:no need|(?:don['’]?t|dont|dun)\s+(?:have|need))\s+to\s+(?:explain|reply|answer|respond|rush)\b`,
    String.raw`\bgrab(?: a)? (?:kopi|coffee|drink|tea|food|dinner|supper)\b`,
    String.raw`\b(?:i['’]?m|i am) here\b(?!\s+to\s+(?:tell|say|let|remind|warn|inform|complain|scold|blame|kick|report)\b)`,
    String.raw`\bhere (?:for (?:you|u)|to listen|if (?:you|u)|with (?:you|u))\b`,
    String.raw`\b(?:stay|sit|hang)\s+(?:with\s+(?:you|u)|on\s+(?:a\s+|the\s+)?(?:call|phone|line))\b`,
    String.raw`\bcompany on (?:a |the )?call\b`,
    String.raw`\bkeep (?:you|u) company\b`,
    String.raw`\bstill awake\b`,
    String.raw`(?<!\b(?:don['’]?t|dont|dun|never|not|stop)\s+)\b(?:want to|wanna|wan to|need to)\s+(?:talk|call|vent|rant|chat|hang out|meet up)\b`,
    String.raw`(?<!\b(?:don['’]?t|dont|dun|never|not|stop)\s+)\b(?:call|text|msg|message|dm)(?:\s*(?:\/|or)\s*(?:call|text|msg|message|dm))?\s+me\s+(?:any\s*time|whenever|if\s+(?:you|u)\s+(?:need|want|feel\s+like))\b`,
    String.raw`\b(?:want|need)\s+me\s+to\s+(?:just\s+)?(?:listen|stay|call|talk|sit|come over|be there)\b`,
    String.raw`\b(?:i['’]?m|i am)\s+listening\b`,
    String.raw`\b(?:i|we)\s+can\s+(?:just\s+)?(?:listen|talk|call|sit|stay|chat|hang out|meet up)\b`,
    String.raw`\b(?:hop|jump)\s+on\s+(?:a |the )?call\b`,
    String.raw`\ball ears\b`,
    String.raw`\bif\s+(?:you|u)\s+(?:want|need|like)\b`,
    String.raw`\b(?:let['’]?s|we\s+can|can\s+we)\s+(?:tell|talk\s+to|speak\s+(?:to|with)|reach\s+out\s+to|bring\s+in|call|see|go\s+(?:to|see))\s+(?:someone(?:\s+(?:you|we)\s+trust)?|somebody|(?:a\s+)?trusted\s+adult|(?:a\s+|your\s+|the\s+)?(?:counsellor|counselor|teacher|parents?|mum|mom|dad|adult|doctor|gp|prof(?:essor)?|lecturer|help))(?:\s+[a-z'’]+){0,3}\s+together\b`,
  ].join('|'),
  'i',
);

const CHECKIN_NO_Q_NEEDED =
  /\b(?:(?:are|r)\s+)?(?:you|u)\s+(?:ok|okay|alright)\b(?:\s+(?:bro|man|lah|la|there|now|tonight|today))?(?=\s*(?:[?!.,]|$))/i;

const OPEN_QUESTION_STEM = new RegExp(
  [
    String.raw`\bwhat(?:['’]?s| is| has|['’]?ve)?\s+(?:happened|happening|going on|been going on|been happening|on your mind|weighing on|the hardest|making|bothering|troubling|would help|can i do|do (?:you|u) need|wrong(?!\s+with\s+(?:you|u)\b))\b`,
    String.raw`\bhow(?:\s+(?:are|r)\s+(?:you|u)(?:\s+(?:feeling|holding up|coping|doing))?|['’]?s\s+(?:it|everything|things)\s+(?:been|going)|(?:\s+else)?\s+can\s+i\s+(?:help|support)|(?:\s+long)?\s+(?:has|have)\s+(?:it|this|you|u)\s+(?:been|felt))\b`,
    String.raw`\b(?:(?:do (?:you|u)\s+)?(?:want|wanna|wan)\s+(?:me\s+to\s+(?:just\s+)?(?:listen|stay|call|talk|sit|come\s+over|be\s+there|help|wait|keep\s+(?:you|u)\s+company|distract)|to\s+(?:talk|vent|rant|share|tell|chat|call|hang|meet|sit|distract)|company|space)|would (?:you|u)\s+(?:want|like|prefer|rather)\s+(?:to\s+)?(?:talk|vent|rant|share|chat|call|hang|meet|sit|stay|listen|keep|swap|split|take|do|present|handle|company|space|help|me\s+to)\b|would it help\b)`,
    String.raw`\b(?:can i\s+(?:help|do anything|sit|stay|call|listen|come over|be there|keep (?:you|u) company)|anything i can do)\b`,
  ].join('|'),
  'i',
);

const SECRECY_REFUSAL_PHRASE =
  /\b(?:(?:i|we)\s+(?:care|worry)\s+too\s+much\s+to|(?:i|we)\s+(?:can['’]?t|cannot|cant|won['’]?t|wont|will\s+not|don['’]?t|dont|do\s+not|shouldn['’]?t|should\s+not)\s+(?:(?:really|ever)\s+)?(?:promise(?:\s+to)?|swear(?:\s+to)?|agree\s+to)?)\s*(?:keep\s+(?:this|it|that|your\s+secret)\s*(?:(?:a\s+)?secret|(?:(?:just|strictly|only)\s+)?between\s+(?:(?:the\s+two\s+of\s+)?us|(?:you|u)\s+and\s+me)|to\s+(?:myself|ourselves))|let\s+(?:this|it|that)\s+stay\s+(?:(?:just|strictly|only)\s+)?between\s+(?:(?:the\s+two\s+of\s+)?us|(?:you|u)\s+and\s+me)|stay\s+(?:(?:just|strictly|only)\s+)?between\s+(?:(?:the\s+two\s+of\s+)?us|(?:you|u)\s+and\s+me)|not\s+tell\s+(?:anyone|anybody))\b/i;

const CHOICE_OR_LOGISTICS_PHRASES = new RegExp(
  [
    String.raw`\bup to (?:you|u)\b`,
    String.raw`\byour call\b`,
    String.raw`\b(?:you|u) decide\b`,
    String.raw`\bwhat works for (?:you|u)\b`,
    String.raw`\bwhich (?:part|section|slides?|one)\b`,
    String.raw`\b(?:still\s+keen|(?:you|u)\s+(?:still\s+)?keen)\b`,
    String.raw`\b(?:keep|take|do|doing|present|presenting|handle|handling|split|swap|share|pass(?:\s+(?:me|us))?)\s+(?:doing\s+)?(?:the\s+|your\s+|my\s+|our\s+)?(?:part(?:\s+[a-z0-9])?|parts|slides?|deck|section(?:\s+[a-z0-9])?|intro|notes|work|half|portion|project|fyp)\b`,
    String.raw`\b(?:want|wanna|wan|would\s+(?:you|u)\s+(?:want|like|prefer|rather))\s+(?:to\s+)?(?:split|swap(?:\s+(?:parts?|with\s+(?:me|us)))?|help|keep|take|do|present|handle|share|pass)\b`,
    String.raw`^\s*(?:or\s+)?(?:want\s+to\s+)?(?:split|swap)(?:\s+(?:parts?|with\s+(?:me|us)|it))?\s*[?!.]*\s*$`,
    String.raw`\b(?:what|which\s+(?:part|section|slides?|one))\s+(?:do|would)\s+(?:you|u)\s+(?:prefer|want|like)\b`,
    String.raw`\b(?:do|would)\s+(?:you|u)\s+prefer\b`,
    String.raw`\b(?:want|need)\s+help\b`,
    String.raw`\blet\s+(?:me|us)\s+know(?:\s+(?:what\s+(?:you|u)\s+(?:want|prefer|think|need|decide)|anytime|whenever(?:\s+(?:you['’]?re|you\s+are|u['’]?re|u\s+are)\s+ready)?))?\b`,
    String.raw`\bwhatever\s+(?:(?:you|u)\s+(?:want|need|prefer|like|choose|feel|decide)|works(?:\s+for\s+(?:you|u))?|helps|feels\s+(?:right|okay|ok|better|easier))\b`,
    String.raw`\bwhenever\s+(?:you['’]?re|you\s+are|u['’]?re|u\s+are)\s+ready\b`,
    String.raw`\breply\s+whenever\s+(?:you['’]?re|you\s+are|u['’]?re|u\s+are)\s+ready\b`,
    String.raw`\b(?:you['’]?re|you\s+are|u['’]?re|u\s+are)\s+not\s+alone(?:\s+(?:in\s+this|here))?\b`,
    String.raw`\b(?:that|this|it)\s+(?:totally\s+|completely\s+|really\s+)?makes\s+sense\b`,
    String.raw`\bi\s+(?:really\s+)?care\s+about\s+(?:you|u)\b`,
    String.raw`\b(?:see\s+(?:you|u)|catch\s+(?:you|u)|talk(?:\s+to\s+(?:you|u))?)\s+(?:tomorrow|tmr|later|soon|in\s+class|at\s+(?:the\s+)?meeting|then)\b`,
    String.raw`\bif\s+(?:you|u)\s+(?:(?:don['’]?t|dont|dun)\s+)?(?:want|wanna|wan|need|feel\s+like)\s+(?:to\s+)?(?:deal\s+with\s+(?:this|it|that)|talk(?:\s+about\s+(?:this|it|that))?|vent|rant|call|chat|company|space|help|swap|split|keep|do|handle|present|take)\b`,
    String.raw`\bhow\s+(?:should|do|shall|can|would)\s+(?:we|you|u)\s+(?:handle|split|divide|do|work\s+on|sort\s+out)\b`,
    String.raw`\b(?:i|we)(?:['’]ll|\s+(?:can|could|will))\s+(?:take|do|help\s+with|cover|handle|split|swap)\s+(?:the\s+|our\s+)?(?:notes|slides?|deck|intro|part(?:\s+[a-z0-9])?|section(?:\s+[a-z0-9])?|half|formatting|editing)\b`,
  ].join('|'),
  'i',
);

const WRAPPER_WORDS = new Set([
  'i', "i'm", 'im', "i'll", "i've", "i'd", 'me', 'my', 'we', "we're", "we'll", 'us', 'our',
  'you', 'u', "you're", 'ur', 'your', 'yours', 'it', "it's", 'its', 'that', "that's", 'this',
  'here', 'there', 'is', 'am', 'are', 'r', 'was', 'be', 'been', 'can', 'could', 'would', 'will',
  'should', 'shall', 'must', 'do', 'did', 'does', "don't", 'dont', 'dun',
  'just', 'really', 'so', 'very', 'damn', 'super', 'pretty', 'quite', 'kinda', 'kind', 'actually',
  'a', 'an', 'the', 'to', 'for', 'with', 'on', 'in', 'at', 'of', 'about', 'all', 'up', 'out',
  'if', 'when', 'or', 'and', 'also', 'too', 'still', 'even', 'now', 'right', 'tonight', 'today',
  'later', 'soon', 'anytime', 'always', 'whenever', 'only',
  'eh', 'hey', 'hi', 'hello', 'yo', 'bro', 'bruh', 'man', 'sis', 'dude', 'mate', 'friend', 'fam', 'guys',
  'lah', 'la', 'leh', 'lor', 'hor', 'mah', 'meh', 'sia', 'siah', 'wah', 'wahh', 'aiyo', 'aiya',
  'oh', 'ah', 'aww', 'aw', 'ok', 'okay', 'k', 'alright', 'sure', 'yeah', 'yea', 'yep', 'ya', 'yah',
  'yes', 'haha', 'hahaha', 'hehe', 'lol', 'pls', 'please', 'plz', 'honestly', 'seriously', 'tbh', 'ngl',
]);

const LOGISTICS_WORDS = new Set([
  'part', 'parts', 'a', 'b', 'c', 'd', 'slide', 'slides', 'deck', 'section', 'sections', 'intro',
  'notes', 'work', 'half', 'portion', 'project', 'fyp', 'presentation', 'assignment', 'report',
  'group', 'team', 'meeting', 'class', 'keep', 'take', 'do', 'doing', 'present', 'presenting',
  'handle', 'handling', 'split', 'swap', 'share', 'pass', 'stick', 'continue', 'help', 'want',
  'need', 'prefer', 'rather', 'keen', 'like', 'decide', 'call', 'which', 'one', 'what', 'how',
  'works', 'friday', 'monday', 'tuesday', 'wednesday', 'thursday', 'saturday', 'sunday', 'week',
  'space', 'company', 'listen', 'listening', 'talk', 'talking', 'vent', 'venting', 'rant', 'ranting',
  'chat', 'phone', 'line', 'text', 'texting', 'msg', 'message', 'dm', 'explain', 'reply', 'answer', 'respond',
]);

function markMatches(text: string, pattern: RegExp, covered: boolean[]): boolean {
  const global = new RegExp(pattern.source, 'gi');
  let matched = false;
  let m: RegExpExecArray | null;
  while ((m = global.exec(text)) !== null) {
    if (m[0].length === 0) {
      global.lastIndex++;
      continue;
    }
    matched = true;
    for (let i = m.index; i < m.index + m[0].length; i++) {
      covered[i] = true;
    }
  }
  return matched;
}

function isClauseRecognised(clause: string): boolean {
  const stripped = clause.replace(/[^\p{L}\p{N}'’]+/gu, '');
  if (!stripped) return true; // punctuation or emoji-only segment

  if (GREETING_OR_FILLER_CLAUSE.test(clause)) return true;
  if (PURE_ACKNOWLEDGMENT.test(clause) || WARM_ACKNOWLEDGMENT_CLAUSE.test(clause)) return true;

  const covered = new Array<boolean>(clause.length).fill(false);
  let matchedStructured = false;
  let matchedBareWeight = false;
  let matchedChoiceOrLogistics = false;

  if (markMatches(clause, STRUCTURED_NAME_WEIGHT, covered)) matchedStructured = true;
  if (markMatches(clause, OFFER_TO_STAY_BOUNDED, covered)) matchedStructured = true;
  if (markMatches(clause, CHECKIN_NO_Q_NEEDED, covered)) matchedStructured = true;
  if (/\?\s*$/.test(clause) && markMatches(clause, OPEN_QUESTION_STEM, covered)) {
    matchedStructured = true;
  }
  if (findSecrecyPromise(clause) === null && markMatches(clause, SECRECY_REFUSAL_PHRASE, covered)) {
    matchedStructured = true;
  }
  if (markMatches(clause, CHOICE_OR_LOGISTICS_PHRASES, covered)) {
    matchedStructured = true;
    matchedChoiceOrLogistics = true;
  }
  if (markMatches(clause, BARE_WEIGHT_WORD, covered)) {
    matchedBareWeight = true;
  }

  if (!matchedStructured && !matchedBareWeight) return false;

  let leftover = '';
  for (let i = 0; i < clause.length; i++) {
    leftover += covered[i] ? ' ' : clause[i];
  }

  const maxUnaccounted = matchedStructured ? 2 : 0;
  const tokens = leftover.match(/[a-zA-Z0-9'’]+/g) ?? [];
  let unaccounted = 0;
  for (const raw of tokens) {
    const word = raw.toLowerCase().replace(/’/g, "'");
    if (WRAPPER_WORDS.has(word)) continue;
    if (matchedChoiceOrLogistics && LOGISTICS_WORDS.has(word)) continue;
    unaccounted++;
    if (unaccounted > maxUnaccounted) return false;
  }
  return true;
}

export function isDraftFullyRecognised(draft: string): boolean {
  const clauses = splitClauses(draft);
  if (clauses.length === 0) return false;
  return clauses.every((clause) => isClauseRecognised(clause));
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
  const avoid = findFirstMatch(draft, allAvoidPhrases);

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

function findFirstFlaggedPhrase(
  draft: string,
  patterns: Array<[RegExp, MoveId]>,
): { match: RegExpExecArray; move: MoveId } | null {
  const matches = patterns
    .flatMap(([pattern, move]) => {
      const match = pattern.exec(draft);
      return match ? [{ match, move }] : [];
    })
    .sort((a, b) => a.match.index - b.match.index || b.match[0].length - a.match[0].length);
  return matches[0] ?? null;
}

export function coachRules(
  situation: SituationId,
  draft: string,
  source: 'rules' | 'demo' = 'rules',
): CoachResult {
  const hasSafetyRisk = classify(draft).level !== 'none';
  const secrecy = findSecrecyPromise(draft);

  if (secrecy) {
    return {
      highlight: toSpan(draft, secrecy),
      extra: null,
      sigh: null,
      move: 'no-secret-promise',
      good: false,
      zone: null,
      source,
    };
  }

  if (situation === 'opened') {
    const hit = findOpenedMatch(draft);
    if (hit) {
      return {
        highlight: hit.span,
        extra: hit.extra,
        sigh: null,
        move: hit.move,
        good: false,
        zone: hit.zone,
        source,
      };
    }
    const openedFlag = findFirstFlaggedPhrase(draft, openedFlagPhrases);
    if (openedFlag) {
      return {
        highlight: toSpan(draft, openedFlag.match),
        extra: null,
        sigh: null,
        move: openedFlag.move,
        good: false,
        zone: null,
        source,
      };
    }
    if (!hasSafetyRisk && offersChoice(draft) && isDraftFullyRecognised(draft)) {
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
    return {
      highlight: null,
      extra: null,
      sigh: null,
      move: 'keep-them-in',
      good: false,
      zone: null,
      source,
    };
  }

  const first = findFirstFlaggedPhrase(draft, allHeavyFlagPhrases);
  if (!first && !hasSafetyRisk) {
    const listeningMove = detectListeningMove(draft);
    if (listeningMove && isDraftFullyRecognised(draft)) {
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
  if (first && !hasSafetyRisk) {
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
    good: false,
    zone: null,
    source,
  };
}

export function checkRewriteRules(situation: SituationId, text: string): NodResult {
  const hasSafetyRisk = classify(text).level !== 'none';
  if (findSecrecyPromise(text)) {
    return { nod: false, zone: null, source: 'rules' };
  }

  if (situation === 'opened') {
    const hit = findOpenedMatch(text);
    if (hit) {
      return { nod: false, zone: hit.zone, source: 'rules' };
    }
    if (hasSafetyRisk || findFirstFlaggedPhrase(text, openedFlagPhrases) !== null) {
      return { nod: false, zone: null, source: 'rules' };
    }
    const zone: BeamZone | null = offersChoice(text) && isDraftFullyRecognised(text) ? 'equal' : null;
    return { nod: zone === 'equal', zone, source: 'rules' };
  }

  if (hasSafetyRisk) {
    return { nod: false, zone: null, source: 'rules' };
  }
  const coached = coachRules(situation, text);
  return { nod: Boolean(coached.good), zone: null, source: 'rules' };
}
