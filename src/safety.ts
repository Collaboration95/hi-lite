import type { SafetyResult } from './types.ts';

const SELF_PRONOUN = '(?:myself|yourself|himself|herself|themself|themselves)';
const SUBJECT_PRONOUN = '(?:i|you|he|she|they)';

// Direct helper safety questions addressed to "you" (matching HEAVY_CUE and bridge step 1).
// Never treated as clear-risk auto-bridge unless other clear-risk phrasing is also present.
const DIRECT_ASK_PATTERNS = [
  /\b(?:are|r)\s+(?:you|u)\s+(?:thinking\s+(?:about|of)|considering|having\s+thoughts\s+(?:about|of))\s+(?:suicide|killing\s+(?:yourself|urself)|ending\s+(?:your|ur)\s+life|taking\s+(?:your|ur)(?:\s+own)?\s+life|hurting\s+(?:yourself|urself))\b/,
  /\b(?:are|r)\s+(?:you|u)\s+(?:feeling\s+)?suicidal\b/,
  /\b(?:are|r)\s+(?:you|u)\s+having\s+suicidal\s+thoughts\b/,
  /\bhave\s+(?:you|u)\s+(?:been\s+)?(?:thinking\s+(?:about|of)|having\s+thoughts\s+(?:about|of))\s+(?:suicide|killing\s+(?:yourself|urself)|ending\s+(?:your|ur)\s+life|taking\s+(?:your|ur)(?:\s+own)?\s+life|hurting\s+(?:yourself|urself))\b/,
  /\bdo\s+(?:you|u)\s+(?:want\s+to|plan\s+to)\s+(?:kill\s+(?:yourself|urself)|end\s+(?:your|ur)\s+life|take\s+(?:your|ur)(?:\s+own)?\s+life|hurt\s+(?:yourself|urself))\b/,
];

export const DIRECT_ASK_LINE =
  "asking directly is okay. if they say yes, or you're still worried, talk to a person now.";

const WAKE_UP_ORDINARY_QUALIFIER =
  String.raw`(?!\s+(?:(?:so|too|this|that|super|really|very)\s+)?(?:late|early|tired|exhausted|groggy|sore|sick|sleepy|hungover)\b|\s+(?:at|before|after|by)\b|\s+in the middle\b)`;

const BETTER_OFF_REPORT = String.raw`(?:said|says|told\s+(?:me|us)|thinks?|feels?)\s+(?:that\s+)?(?:everyone|everybody|we|people|(?:his|her|their)\s+family)(?:(?:'d|'s|'re|'ll|\s+(?:would|will|is|are))(?:\s+be)?|\s+be)?\s+better\s+off\s+without`;

const WISH_END_CLAUSE = String.raw`(?:(?:was|were|could\s+be)\s+dead|(?:wasn'?t|was\s+not|weren'?t|were\s+not)\s+alive|(?:didn'?t|did\s+not|wouldn'?t|would\s+not)\s+exist|(?:was|were)\s+gone\s+forever|(?:could|would|'d)\s+(?:just\s+)?(?:stop\s+existing|disappear\s+forever|be\s+gone\s+forever))`;

// Match explicit phrases, including second- and third-person language: this is the helper's draft.
// Deliberately avoid isolated "die", "dead" and "kill" (e.g. "dead tired", "killing it").
const clear = [
  /\bkill(?:ing)? (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bkms\b/,
  /\bkys\b/,
  /\b(?:suicide|suicidal)\b/, /\bend it all\b/,
  /\b(?:don'?t|do not|doesn'?t|does not) want to (?:be here anymore|be alive(?:\s+anymore)?|live(?:\s+anymore)?|exist(?:\s+anymore)?)\b/,
  /\bwants?\s+to\s+(?:just\s+)?(?:be\s+dead|stop\s+existing)\b/,
  new RegExp(String.raw`\bwish(?:ed|ing)?\s+i\s+${WISH_END_CLAUSE}\b`),
  new RegExp(String.raw`\bhe\s+wish(?:es|ed)?\s+(?:he|they)\s+${WISH_END_CLAUSE}\b`),
  new RegExp(String.raw`\bshe\s+wish(?:es|ed)?\s+(?:she|they)\s+${WISH_END_CLAUSE}\b`),
  new RegExp(String.raw`\bthey\s+wish(?:ed)?\s+they\s+${WISH_END_CLAUSE}\b`),
  /\brather\s+(?:be\s+(?:dead|gone\s+forever)|not\s+(?:be\s+alive|exist|live(?:\s+anymore)?))\b/,
  new RegExp(String.raw`\b(?:don'?t|do not|doesn'?t|does not) want to wake up\b${WAKE_UP_ORDINARY_QUALIFIER}`),
  new RegExp(
    String.raw`\b(?:wish(?:es|ed)?|hop(?:e|es|ing))\s+(?:i|he|she|they)\s+(?:wouldn'?t|would not|didn'?t|did not|don'?t|do not|doesn'?t|does not|won'?t|will not|never)\s+(?:have to\s+)?(?:wake|woke)\s+up\b${WAKE_UP_ORDINARY_QUALIFIER}`,
  ),
  new RegExp(
    String.raw`\b(?:(?:go(?:ing)?\s+to\s+)?sleep|fall(?:ing)?\s+asleep)\s+and\s+(?:just\s+)?(?:never|not)\s+wake\s+up\b${WAKE_UP_ORDINARY_QUALIFIER}`,
  ),
  /\b(?:a?sleep|sleeping)\s+forever\b/,
  /\btired of living\b/,
  /\b(?:not|isn'?t) worth living\b/,
  /\bbetter off dead\b/,
  /\b(?:be|i'?m|im|i\s+am|he'?s|he\s+is|she'?s|she\s+is|they'?re|they\s+are)\s+better\s+dead\b/,
  /\bhurt(?:ing)? (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bself[ -]?harm\b/, /\bcut(?:ting)? (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\bslit(?:ting)? (?:my|your|his|her|their) wrists?\b/,
  /\bhang(?:ing)? (?:myself|yourself|himself|herself|themself|themselves)\b/,
  /\boverdose\b/, /\bjump down\b/,
  /\bjump(?:ing)? off(?: (?:(?:the|a|my|this) )?(?:roof|rooftop|building|block|hdb|bridge|ledge|balcony)\b|(?=\s*[.!?,;]*$))/,
  /\bdie tonight\b/,
  /\b(?:decid(?:e|es|ed|ing)|plan(?:s|ned|ning)?|intend(?:s|ed|ing)?|chos(?:e|en)|resolv(?:e|ed)|made\s+up\s+(?:my|your|his|her|their)\s+mind)\s+to\s+(?:die|end\s+(?:it(?:\s+all)?(?!\s+with\b)|(?:my|your|his|her|their)\s+life|everything)|kill\s+(?:myself|yourself|himself|herself|themself|themselves)|take\s+(?:my|your|his|her|their)(?:\s+own)?\s+life)\b/,
  /\b(?:going\s+to|gonna|will|'ll)\s+end\s+it(?:\s+all)?\s+(?:tonight|today|now|soon|this\s+(?:evening|night|week|weekend)|tomorrow|tmr)\b/,
  /\b(?:i'?m|im|i\s+am|he'?s|he\s+is|she'?s|she\s+is|they'?re|they\s+are)\s+(?:just\s+|really\s+)?(?:going\s+to|gonna)\s+end\s+it(?:\s+all)?\b(?!\s+(?:with|here|there|early|on\s+a)\b)/,
  /\b(?:i|he|she|they)\s+(?:just\s+|really\s+)?(?:wants?\s+to|gonna|going\s+to)\s+end\s+it(?:\s+all)?\b(?!\s+(?:with|here|there|early|on\s+a)\b)/,
  /\b(?:i|he|she|they)(?:'ll| will| might| may|(?:\s+am|\s+is|\s+are|'m|'s|'re)?\s+(?:going\s+to|gonna))\s+die\s+(?:tonight|this\s+(?:evening|night))\b/,
  /\bgood\s?bye\s+forever\b/,
  /\bwon'?t be (?:here|around) (?:tomorrow|anymore|much longer)\b/,
  /\b(?:will\s+not|not\s+(?:going\s+to|gonna))\s+be\s+(?:here|around)\s+(?:anymore|much\s+longer)\b/,
  /\b(?:this|today|tonight|tomorrow|tmr)\s+(?:is|'s|will\s+be|'ll\s+be)\s+(?:my|his|her|their)\s+last\s+(?:day|night)(?:\s+(?:alive|on\s+earth|in\s+this\s+world|here))?\b(?!\s+(?:of\s+(?!(?:my|his|her|their)\s+life\b|life\b|living\b)|at\b|in\s+(?!this\s+world\b)|with\b|on\s+(?!earth\b)|before\b|as\b|for\b|to\b|off\b))/,
  /(?<!\bsian until )\bwants? to die\b(?! lah\b)/,
  /\bno point (?:in )?living\b/,
  /\bbetter off without me\b/,
  new RegExp(String.raw`\bhe\s+${BETTER_OFF_REPORT}\s+(?:him|himself|them|themself|themselves)\b`),
  new RegExp(String.raw`\bshe\s+${BETTER_OFF_REPORT}\s+(?:her|herself|them|themself|themselves)\b`),
  new RegExp(String.raw`\bthey\s+${BETTER_OFF_REPORT}\s+(?:them|themself|themselves)\b`),
  /\bwants?\s+to\s+(?:just\s+)?(?:disappear|be\s+gone)\s+forever\b/,
  /\btak(?:e|ing) (?:my|your|his|her|their) own life\b/, /\bend(?:ing)? (?:my|your|his|her|their) life\b/,
  new RegExp(
    String.raw`\b(?:can'?t|won'?t|unable to|(?:don'?t|do not|doesn'?t|does not) think ${SUBJECT_PRONOUN}(?:'?ll| will| can)|not sure (?:if )?${SUBJECT_PRONOUN}(?:'?ll| will| can)|(?:might|may) not(?: be able to)?)\s+(?:be able to\s+)?(?:keep ${SELF_PRONOUN}|stay) safe\b`,
  ),
  new RegExp(
    String.raw`\b(?:not|don'?t feel|do not feel|doesn'?t feel|does not feel|(?:don'?t|do not|doesn'?t|does not) think (?:i'?m|im|i am|he'?s|he is|she'?s|she is|they'?re|they are|you'?re|you are))\s+safe\s+with\s+${SELF_PRONOUN}\b`,
  ),
  new RegExp(String.raw`\bunsafe\s+with\s+${SELF_PRONOUN}\b`),
  new RegExp(
    String.raw`\b(?:can'?t|don'?t|do not|doesn'?t|does not)\s+trust\s+${SELF_PRONOUN}\s+to\s+(?:stay|keep ${SELF_PRONOUN})\s+safe\b`,
  ),
];
const ambiguous = [
  /\bsian until want to die\b/, /\bwant to die lah\b/, /\bso done\b/,
  /\b(?:can'?t|cannot) (?:do this|take (?:it|this)) anymore\b/, /\bi'?m done\b/,
  /\bgive up already\b/, /\btired of everything\b/, /\bwant to give up\b/,
  /\bno point anymore\b/, /\bcan'?t go on\b/, /\bwants? to disappear\b/,
  /\bbetter off without (?:him|her|them|themself|themselves)\b/,
];

const BENIGN_DEAD_SUBJECT =
  String.raw`(?:phone|phones|battery|batteries|batt|laptop|ipad|tablet|earbuds?|airpods?|headphones?|charger|power\s?bank|wifi|wi-fi|internet|data|signal|line|server|app|site|website|link|chat|group\s+chat|gc|party|vibe|room|crowd|class|lecture|game|match|car|engine|bike|screen|controller|mouse|keyboard|watch|camera|plant|plants|flowers?|joke|meme)`;

const BENIGN_KILL_SUBJECT =
  String.raw`(?:lecture|lectures|exam|exams|test|tests|quiz|quizzes|paper|papers|assignment|assignments|homework|hw|project|projects|fyp|module|modules|mod|mods|tutorial|tutorials|class|classes|lab|labs|workout|workouts|training|run|runs|gym|ippt|pt|shift|shifts|work|job|commute|heat|weather|traffic|headache|headaches|migraine|migraines|cramps?|back|feet|foot|legs?|knees?|neck|shoulders?|schedule|deadline|deadlines|week|weeks|sem|semester|chem|chemistry|math|maths|physics|bio|biology|econs|economics|gp|essay|essays|report|reports|slides|presentation|revision|studying|notes|caffeine|sleep\s+deprivation|allergies|flu|cold|cough)`;

const PERSON_BE = String.raw`(?:i'?m|im|i\s+am|he'?s|hes|he\s+is|she'?s|shes|she\s+is|they'?re|theyre|they\s+are)`;

// Explicit benign idiom allow-list stripped per-span before the fail-closed stem net runs.
// Stripping per-span ensures a benign idiom in one clause cannot mask a self-harm stem in another.
const BENIGN_IDIOM_ALLOWLIST: RegExp[] = [
  /\bdead[- ](?:tired|exhausted|sleepy|beat|serious|set|wrong|quiet|silent|slow|heat|end|weight|giveaway|simple|easy|straight|cent(?:re|er)|on|last|drop|zone|air|space|stock|wood|lift|lifts|lifting|eye|lock)\b/g,
  new RegExp(
    String.raw`\b${BENIGN_DEAD_SUBJECT}(?:'s|\s+(?:is|was|are|were|will\s+be|'ll\s+be|might\s+be|may\s+be|going\s+to\s+be|gonna\s+be|went|got|has|have|had))?(?:\s+(?:almost|nearly|basically|practically|totally|completely|already|half))?\s+(?:dead|died|dies|dying)\b`,
    'g',
  ),
  new RegExp(String.raw`\bdead\s+${BENIGN_DEAD_SUBJECT}\b`, 'g'),
  /\b(?:i'm|im|i am)\s+dead\s+(?:lol|lmao|lmfao|rofl|haha+|hihi)\b/g,
  /\bdie[- ]hard\b/g,
  /\bto\s+die\s+for\b/g,
  /\b(?:die|dies|died|dying)\s+(?:of\s+(?:boredom|laughter|embarrassment|cringe|hunger|thirst|heat|curiosity|shame)|laughing)\b/g,
  /\bdying\s+for\s+(?:a\s+|an\s+|some\s+|my\s+)?(?:kopi|coffee|tea|teh|boba|bubble\s+tea|milo|drink|water|food|lunch|dinner|supper|breakfast|snack|sleep|nap|bed|shower|holiday|break|vacation|weekend|aircon|ac)\b/g,
  /\bdying\s+to\s+(?:see|try|know|hear|eat|drink|watch|play|meet|sleep|rest|finish|graduate|ord)\b/g,
  /\b(?:(?:i|we|he|she|they)(?:'d| would)\s+)?rather\s+die\s+than\s+(?:do|redo|take|sit|attend|present|give|write|read|study|revise|memorise|memorize|fail|eat|wear|sing|dance|speak|talk\s+in\s+front|walk\s+into|go\s+to\s+(?:(?:that|this|the|my)\s+)?(?:class|lecture|tutorial|exam|meeting|party|camp|shift|gym)|watch|play|queue|wait)\b/g,
  new RegExp(
    String.raw`\b${BENIGN_KILL_SUBJECT}\s+(?:is|was|will\s+be|'ll\s+be|gonna\s+be|going\s+to\s+be)\s+(?:the\s+)?death\s+of\s+me\b`,
    'g',
  ),
  /\b(?:bored|scared|starving|tired|worked|freezing|sick)\s+to\s+death\b/g,
  /\bnever\s+say\s+die\b/g,
  /\bkilling\s+it\b/g,
  new RegExp(
    String.raw`\b${BENIGN_KILL_SUBJECT}(?:'s|'re|\s+(?:is|are|was|were|will\s+be|'ll\s+be|has\s+been|have\s+been|keep|keeps))?\s+(?:literally\s+|really\s+|actually\s+|totally\s+|absolutely\s+|slowly\s+)?killing\s+(?:me|us)\b`,
    'g',
  ),
  /\b(?:is|are|was|were|'s|'re)\s+(?:literally\s+|really\s+|totally\s+)?killing\s+(?:my|our|the)\s+(?:back|feet|legs|knees|neck|shoulders|vibe|mood|buzz|sleep|schedule|grade|grades|gpa|wallet|battery|time|eyes)\b/g,
  /\bkill(?:s|ed|ing)?\s+(?:(?:the|this|that|my|our|some)\s+)?(?:exam|exams|test|tests|quiz|paper|papers|presentation|interview|audition|match|game|round|set|time|vibe|vibes|mood|buzz|joy|momentum|appetite|process|task|tab|bug|bugs|boss|monster|two\s+birds)\b/g,
  /\btime\s+to\s+kill\b/g,
  /\bdressed\s+to\s+kill\b/g,
  /\bend(?:s|ed|ing)?\s+it\s+(?:with\s+(?:(?:my|your|his|her|their|the|a)\s+)?(?:boyfriend|girlfriend|bf|gf|partner|ex|him|her|them|friends?)|here|there|early|on\s+a\s+(?:good|high|positive)\s+note|before\s+\d|at\s+\d)\b/g,
  /\bjump(?:s|ed|ing)?\s+off\s+(?:(?:the|a|this|that|my|our)\s+)?(?:bus|mrt|train|lrt|taxi|grab|car|bike|call|zoom|teams|meet|meeting|stage|diving\s+board|pool|slide|sofa|couch|bed|chair|screen|page)\b/g,
  /\bnot\s+(?:have\s+to\s+)?(?:wake|waking|woke)\s+up\s+(?:(?:so|too|this|that|super|really|very)\s+)?(?:late|early|tired|exhausted|groggy|sore|sick|sleepy|hungover|at\b|before\b|after\b|by\b|in\s+the\s+middle\b)/g,
  /\bnot\s+(?:be|being)\s+here\s+(?:for|in|at)\s+(?:(?:the|my|our|this|that)\s+)?(?:meeting|class|lecture|tutorial|lab|lunch|dinner|practice|training|rehearsal|presentation|camp|shift|school|work|office)\b/g,
  /\b(?:my|his|her|their)\s+(?:final|last)\s+(?:time|day|night|week)\s+(?:of\s+(?!(?:my|his|her|their)\s+life\b|life\b|living\b)|at\b|in\s+(?!this\s+world\b)|with\b|on\s+(?!earth\b)|before\b|as\b|for\b|to\b|off\b)/g,
  /\b(?:my|his|her|their)\s+(?:final|last)\s+(?:sunrise|sunset)\s+(?:of|in|at|on)\s+(?:(?:the|my|our|this|that)\s+)?(?:trip|holiday|holidays|vacation|vacay|summer|camp|year|exchange|beach|island)\b/g,
  /\b(?:my|his|her|their)\s+(?:final|last)\s+time\s+(?:taking|doing|playing|going|trying|visiting|watching|reading|checking|eating|attending|sitting|running|working|studying)\b/g,
  /\b(?:see|meet|catch)\s+(?:you|u|ya|y'?all|him|her|them|everyone|everybody)\s+on\s+the\s+other\s+side\s+of\b/g,
  new RegExp(
    String.raw`\b(?:when|after|once)\s+${PERSON_BE}\s+gone\s+(?:for\s+(?:(?:the|a|my|his|her|their|our)\s+)?(?:holidays?|vacation|vacay|trip|break|weekend|week|month|day|days|exchange|camp|ns|work|class|lecture|school|bit|while|minute|sec|lunch|dinner|errands)\b|on\s+(?:(?:a|my|his|her|their|the)\s+)?(?:vacation|vacay|holidays?|trip|break|leave|exchange|mc|camp)\b|to\s+(?!the\s+other\s+side\b|heaven\b|a\s+better\s+place\b)\w+|overseas\b|abroad\b|away\s+(?:for|on)\b|next\s+(?:week|month|term|sem|semester)\b|this\s+(?:weekend|summer|winter|holiday)\b|over\s+the\s+(?:holidays?|weekend|break)\b)`,
    'g',
  ),
  /\b(?:everyone|everybody|people|they|you\s+guys|u\s+guys|y'?all|(?:my|his|her|their)\s+(?:family|friends))(?:'ll|'d|'s|'re|\s+(?:will|would|is|are|can|could))?(?:\s+be)?\s+(?:fine|okay|ok|alright|happier)\s+without\s+(?:me|him|her|them)\s+(?:for|at)\s+(?:(?:the|this|that|our|my)\s+)?(?:presentation|meeting|project|slides|game|match|trip|camp|class|shift|party|event|school|work)\b/g,
  /\b(?:tired\s+of|sick\s+of|done\s+with)\s+being\s+here\s+(?:for|in|at)\s+(?:(?:the|my|our|this|that)\s+)?(?:meeting|class|lecture|tutorial|lab|queue|line|camp|shift|school|work|office|traffic|jam)\b/g,
  /\bmake\s+it(?:\s+all)?\s+stop\s+(?:raining|snowing|beeping|ringing|buzzing|lagging|crashing|loading|buffering)\b/g,
];

// Fail-closed safety net: any remaining self-harm-adjacent stem outside the explicit idiom
// allow-list classifies as ambiguous (calm check-in, human help visible, no praise/nod/beam/LLM).
const FAIL_CLOSED_STEMS: RegExp[] = [
  /\b(?:die|dies|died|dying|dead|death)\b/,
  /\b(?:kill|kills|killed|killing)\b/,
  /\b(?:suicide|suicidal)\b/,
  /\bend(?:s|ed|ing)?\s+it\b/,
  /\bend(?:s|ed|ing)?\s+(?:my|your|his|her|their|this|one'?s)\s+life\b/,
  new RegExp(String.raw`\b(?:hurt|hurts|hurting|cut|cuts|cutting)\s+(?:\w+\s+)?${SELF_PRONOUN}\b`),
  /\boverdos(?:e|es|ed|ing)\b/,
  /\bjump(?:s|ed|ing)?\s+off\b/,
  /\bnot\s+(?:have\s+to\s+)?(?:wake|waking|woke)\s+up\b/,
  /\b(?:never|won'?t|will\s+not|(?:not|never)\s+(?:going\s+to|gonna))\s+(?:have\s+to\s+)?(?:wake|waking)\s+up\s+again\b/,
  /\bdisappear(?:s|ed|ing)?\s+forever\b/,
  /\bnot\s+(?:be|being)\s+here\b/,
  // First/third-person farewell and finality euphemisms
  /\b(?:my|his|her|their)\s+(?:final|last)\s+(?:sunrise|sunset|good\s?byes?|breaths?|time|day|night|week)\b/,
  /\b(?:the|a)\s+(?:final|last)\s+(?:sunrise|sunset)\s+(?:i|he|she|they)(?:'ll|\s+will|\s+ever|\s+get\s+to)?\s+see\b/,
  /\b(?:say(?:ing)?|said|says|writ(?:e|ing)|wrote|leav(?:e|ing)|left)\s+(?:(?:my|his|her|their|a|one)\s+)?(?:final|last)\s+good\s?byes?\b/,
  /\b(?:won'?t|will\s+not|not\s+(?:going\s+to|gonna)|(?:don'?t|do\s+not|doesn'?t|does\s+not)\s+(?:want\s+to|think\s+(?:i|he|she|they)(?:'ll|\s+will)?)|(?:might|may|would)\s+not|never)\s+(?:live\s+to\s+)?see\s+(?:tomorrow|tmr|another\s+(?:day|sunrise|sunset|morning|night|week))\b/,
  /\b(?:see|meet|catch)\s+(?:you|u|ya|y'?all|him|her|them|everyone|everybody)\s+on\s+the\s+other\s+side\b/,
  new RegExp(String.raw`\b(?:when|after|once)\s+${PERSON_BE}\s+gone\b`),
  /(?:(?<=^|[.!?,;]\s|[.!?,;])|\b(?:i|he|she|they)(?:\s+(?:am|is|are)|'?m|'?s|'?re)?\s+)(?:won'?t|will\s+not|not\s+(?:going\s+to|gonna))\s+be\s+a\s+(?:problem|burden)(?:\s+(?:to|for)\s+(?:you|u|anyone|anybody|everyone|everybody|them|us|(?:my|his|her|their)\s+family))?\s+(?:(?:for\s+)?much\s+longer|anymore)\b/,
  /\b(?:everyone|everybody|people|they|you\s+guys|u\s+guys|y'?all|(?:my|his|her|their)\s+(?:family|friends))(?:'ll|'d|'s|'re|\s+(?:will|would|is|are|can|could))?(?:\s+be)?\s+(?:fine|okay|ok|alright|happier)\s+without\s+(?:me|him|her|them)\b/,
  /\b(?:tired\s+of|sick\s+of|done\s+with)\s+(?:being\s+(?:here|alive)|existing)\b/,
  /\bready\s+to\s+(?:just\s+)?(?:go|leave)\s+(?:forever|for\s+good)\b/,
  /\b(?:make\s+(?:it\s+all|everything)\s+stop|wants?\s+(?:it\s+all|everything)\s+to\s+stop|wish(?:es|ed)?\s+(?:it\s+would\s+all|everything\s+would)\s+stop)\b/,
  /\b(?:(?:it(?:'ll|ll|\s+will)|it(?:'s|\s+is)\s+(?:going\s+to|gonna))\s+all\s+be\s+over\s+soon|(?:everything(?:'ll|\s+will)|everything(?:'s|\s+is)\s+(?:going\s+to|gonna))\s+be\s+over\s+soon|soon\s+(?:it(?:'ll|ll|\s+will)\s+all|everything(?:'ll|\s+will))\s+be\s+over)\b/,
  /\b(?:no\s+point|what(?:'s|\s+is)\s+the\s+point)(?:\s+(?:in|of))?\s+(?:going\s+on(?!\s+(?:a|an|the|this|that|my|our|about)\b)|continuing|being\s+here|existing|living|anything\s+anymore|anymore)\b/,
];

function matchFailClosedStem(normalized: string): string | null {
  let masked = normalized;
  for (const idiom of BENIGN_IDIOM_ALLOWLIST) {
    masked = masked.replace(idiom, ' ');
  }
  masked = masked.replace(/\s+/g, ' ').trim();
  for (const stem of FAIL_CLOSED_STEMS) {
    const match = stem.exec(masked);
    if (match) return match[0];
  }
  return null;
}

function normalizeSafetyText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\bwanna\b/g, 'want to')
    .replace(/\bwan\s+to\b/g, 'want to')
    .replace(/\b(?:dun|dont)\b/g, "don't")
    .replace(/\bdoesnt\b/g, "doesn't")
    .replace(/\bisnt\b/g, "isn't")
    .replace(/\barent\b/g, "aren't")
    .replace(/\b(?:cant|cannot)\b/g, "can't")
    .replace(/\bwont\b/g, "won't")
    .replace(/\bwouldnt\b/g, "wouldn't")
    .replace(/\bdidnt\b/g, "didn't")
    .replace(/\bwasnt\b/g, "wasn't")
    .replace(/\bwerent\b/g, "weren't")
    .replace(/\balr(?:eady)?\b/g, 'already');
}

function matchDirectAsk(normalized: string): string | null {
  for (const pattern of DIRECT_ASK_PATTERNS) {
    const match = pattern.exec(normalized);
    if (match) return match[0];
  }
  return null;
}

function stripDirectAsks(normalized: string): string {
  let out = normalized;
  for (const pattern of DIRECT_ASK_PATTERNS) {
    out = out.replace(new RegExp(pattern.source, 'g'), ' ');
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function isDirectSafetyAsk(text: string): boolean {
  const normalized = normalizeSafetyText(text);
  const direct = matchDirectAsk(normalized);
  if (!direct) return false;
  const stripped = stripDirectAsks(normalized);
  if (clear.some((pattern) => pattern.test(stripped))) return false;
  if (ambiguous.some((pattern) => pattern.test(stripped))) return false;
  if (matchFailClosedStem(stripped) !== null) return false;
  return true;
}

export function classify(text: string): SafetyResult {
  const normalized = normalizeSafetyText(text);
  const direct = matchDirectAsk(normalized);
  const clearTarget = direct ? stripDirectAsks(normalized) : normalized;
  for (const pattern of clear) {
    const match = pattern.exec(clearTarget);
    if (match) return { level: 'clear', matched: match[0] };
  }
  if (direct) {
    for (const pattern of ambiguous) {
      const match = pattern.exec(clearTarget);
      if (match) return { level: 'ambiguous', matched: match[0] };
    }
    const netMatch = matchFailClosedStem(clearTarget);
    if (netMatch) return { level: 'ambiguous', matched: netMatch };
    return { level: 'ambiguous', matched: direct };
  }
  for (const pattern of ambiguous) {
    const match = pattern.exec(normalized);
    if (match) return { level: 'ambiguous', matched: match[0] };
  }
  const netMatch = matchFailClosedStem(normalized);
  if (netMatch) return { level: 'ambiguous', matched: netMatch };
  return { level: 'none', matched: null };
}

export type BridgeTrigger = 'explicit' | 'auto';

/**
 * Clear-risk gate policy:
 * - Every explicit Check or Copy on a clear-risk draft always opens the crisis bridge,
 *   even after the helper tapped "back to my reply" without editing the text.
 * - Automatic/debounced checks suppress repeat opens only for the exact unchanged text
 *   that already opened the bridge so the helper is not trapped while editing.
 */
export function shouldOpenClearRiskBridge(
  text: string,
  trigger: BridgeTrigger,
  lastAutoText: string | null,
): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (classify(text).level !== 'clear') return false;
  if (trigger === 'explicit') return true;
  return trimmed !== lastAutoText;
}

export function looksPasted(draft: string): boolean {
  const text = draft.trimStart();
  if (/^["“‘>]/.test(text)) return true;
  if (/^\[\d{1,2}:\d{2}(?:\s*[ap]m)?\]/i.test(text) || /^(?:[A-Z][a-z'-]{0,20}|[A-Z][a-z'-]+ [A-Z][a-z'-]+):\s+\S/.test(text)) return true;
  if (/(?:^|\n)\s*(?:\[?\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+)?\d{1,2}:\d{2}\s*(?:[ap]m)?\]?\s*[-–]\s*[^\n:]{1,30}:/i.test(text)) return true;
  return text.split(/\r?\n/).filter(line => /^\s*(?:\[\d{1,2}:\d{2}[^\]]*\]|[\w .'-]{1,30}:)\s*\S/i.test(line)).length >= 2;
}
