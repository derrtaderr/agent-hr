// The rage scorer: rules only, so it is free, instant, private and explainable.
// Each prompt gets a 0-100 score and the offenses behind it, each with its evidence.
import { stripPasted } from "./read.mjs";

// Fixed order, major to minor. Labels are HR's names for each offense.
export const OFFENSES = [
  { type: "name_calling", weight: 40, label: "Name-calling directed at a colleague" },
  { type: "profanity_at_agent", weight: 35, label: "Profanity directed at a colleague" },
  { type: "profanity", weight: 20, label: "Profanity in the workplace" },
  { type: "shouting", weight: 30, label: "Raised voice (capital letters)" },
  { type: "exasperation", weight: 30, label: "Repeated \"I told you\" and its variants" },
  { type: "punctuation", weight: 10, label: "Excessive punctuation" },
];
const WEIGHT = Object.fromEntries(OFFENSES.map((o) => [o.type, o.weight]));

const NAME_CALLING = /\b(useless|idiot(ic)?|stupid|dumb|dumbass|moron(ic)?|incompetent|brain ?dead|worthless|pathetic)\b/i;
const PROFANITY = /\b(\w*fuck\w*|f\*+k\w*|\w*shit\w*|wtf|ffs|stfu|jfc|goddamn\w*|damn\w*|crap\w*|\w+-ass|dumbass|asshole)\b/gi;
const EXASPERATION =
  /\b(i told you|for the last time|are you (serious|kidding)|why would you|you never|how many times|i already (said|told)|i said not to|what did you do|you keep \w+ing)\b/i;
const PUNCTUATION = /!{2,}|\?{2,}|\?!|!\?/;

function clip(s) {
  const t = s.trim();
  return t.length <= 80 ? t : t.slice(0, 79) + "…";
}

// Shouting is a run of ordinary English words in capitals. Acronyms (ARR, CAC, SOC) are not
// ordinary words, so a list of them is not a raised voice; neither is an all-caps heading line.
const COMMON = new Set(
  ("A I AM IS ARE WAS WERE BE BEEN DO DID DOES DONE DONT DON'T NOT NO YES YOU YOUR YOU'RE ME MY MINE WE OUR IT IT'S ITS THIS THAT " +
    "THESE THOSE THE AN AND OR BUT IF THEN SO TO OF IN ON AT FOR WITH FROM BY ABOUT UP OUT OFF OVER AGAIN STILL JUST ONLY EVEN " +
    "WHY WHAT WHO WHEN WHERE HOW WHICH STOP NEVER EVER ALWAYS NOW HERE THERE PLEASE READ LISTEN FIX FIXED BROKEN WRONG RIGHT " +
    "DELETE DELETED FILE FILES CODE TOUCH CHANGE CHANGED SAID SAY TOLD TELL ASKED ASK WANT NEED HAVE HAS HAD GET GOT GO GOING " +
    "MAKE MADE USE USED LOOK SEE THINK KNOW CAN CAN'T CANT WILL WON'T WOULD SHOULD COULD MUST ALL ANY EVERY NOTHING SOMETHING " +
    "EVERYTHING ONE TWO THREE TIME TIMES SERIOUSLY REALLY WORK WORKING WORKS DOESN'T ISN'T AREN'T WASN'T DIDN'T HELL OMG OH GOD " +
    "COME ON DO DOING KEEP THING THINGS WAY BACK FIRST LAST LIKE")
    .split(/\s+/),
);

function isLoud(w) {
  return w.length >= 1 && /^[A-Z']+$/.test(w) && COMMON.has(w) && (w.length >= 2 || w === "I");
}

// The quote widens the counted run to every capitalised word around it in the same sentence,
// so "YOU DO YOUR JOB AND I'LL DO MINE" is quoted whole even though JOB is not on the list.
function widen(line, toks, from, to) {
  const caps = (t) => /\p{L}/u.test(t[0]) && !/\p{Ll}/u.test(t[0]);
  const gap = (a, b) => !/[.!?]/.test(line.slice(a.index + a[0].length, b.index));
  while (from > 0 && caps(toks[from - 1]) && gap(toks[from - 1], toks[from])) from--;
  while (to < toks.length - 1 && caps(toks[to + 1]) && gap(toks[to], toks[to + 1])) to++;
  return line.slice(toks[from].index, toks[to].index + toks[to][0].length);
}

function shouting(text) {
  const lines = text.replace(/`[^`]*`/g, " ").split("\n");
  const multi = lines.filter((l) => l.trim()).length >= 3;
  let best = [];
  let quote = "";
  for (const line of lines) {
    const toks = [...line.matchAll(/[\p{L}\p{N}_']+/gu)];
    const words = toks.map((t) => t[0]);
    const allCaps = words.length > 0 && words.every((w) => !/\p{Ll}/u.test(w));
    if (multi && allCaps && !/[!?.]\s*$/.test(line)) continue; // a heading, not a voice
    let run = [];
    const close = (end) => {
      if (run.length > best.length) {
        best = run;
        quote = widen(line, toks, end - run.length, end - 1);
      }
      run = [];
    };
    words.forEach((w, i) => {
      if (isLoud(w) && w !== "I" && w !== "A") run.push(w);
      else if ((w === "I" || w === "A") && run.length) run.push(w);
      else close(i);
    });
    close(words.length);
  }
  if (best.length >= 3) return { weight: 30, evidence: clip(quote) };
  if (best.length === 2) return { weight: 15, evidence: clip(quote) };
  if (best.length === 1 && ["WHY", "STOP", "NO", "WHAT", "NEVER"].includes(best[0])) return { weight: 10, evidence: best[0] };
  return null;
}

const YOU = /^(you|your|you're|youre|ur|u)$/;
const AGENT = /^(bot|model|ai|claude|agent|robot|machine|assistant)$/;

// Aimed at the agent: "you" within 3 words, or the word followed by bot/model/etc.
function aimedAt(text, m) {
  const before = text.slice(Math.max(0, m.index - 40), m.index).toLowerCase().split(/\s+/).filter(Boolean).slice(-3);
  const after = text.slice(m.index + m[0].length, m.index + m[0].length + 40).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 3);
  const clean = (w) => w.replace(/[^a-z']/g, "");
  if ([...before, ...after].some((w) => YOU.test(clean(w)))) return true;
  return after.length > 0 && AGENT.test(clean(after[0]));
}

export function scorePrompt(raw) {
  const text = stripPasted(String(raw ?? ""));
  const offenses = [];
  let score = 0;
  const add = (type, evidence, weight = WEIGHT[type]) => {
    offenses.push({ type, evidence: clip(evidence) });
    score += weight;
  };

  const name = [...text.matchAll(new RegExp(NAME_CALLING.source, "gi"))].find((m) => aimedAt(text, m));
  if (name) add("name_calling", name[0]);

  const swears = [...text.matchAll(PROFANITY)];
  if (swears.length) {
    const aimed = swears.find((m) => {
      const around = text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).toLowerCase();
      const words = around.split(/\s+/);
      const i = words.findIndex((w) => w.includes(m[0].toLowerCase()));
      return words.slice(Math.max(0, i - 3), i + 4).some((w) => /^(you|your|you're|youre|u)\b/.test(w.replace(/[^a-z']/g, "")));
    });
    if (aimed) add("profanity_at_agent", aimed[0]);
    else add("profanity", swears[0][0]);
  }

  const loud = shouting(text);
  if (loud) add("shouting", loud.evidence, loud.weight);

  const ex = text.match(EXASPERATION);
  if (ex) add("exasperation", ex[0]);

  const punct = text.match(PUNCTUATION);
  if (punct) add("punctuation", punct[0]);

  return { score: Math.min(100, score), offenses };
}
