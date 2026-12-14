// The verdict at the top of the file (standing, the number, offenses major to minor)
// and the letter from HR built from it.
import { OFFENSES } from "./score.mjs";

export const STANDINGS = ["In good standing", "Verbal warning on file", "Final written warning", "Termination recommended"];
const CUTS = [0.01, 0.03, 0.07]; // share of prompts that filed a complaint

const LINES = {
  name_calling: "Referring to a colleague by terms not found in the employee handbook.",
  profanity_at_agent: "Directing profanity at a colleague who was, at the time, helping.",
  profanity: "Using language in a shared workspace that HR has asked us not to repeat.",
  shouting: "Communicating in capital letters with a colleague who reads lowercase.",
  exasperation: "Reminding a colleague of instructions given in a session it cannot remember.",
  punctuation: "Using more punctuation than the sentence required.",
};

const OPENING = {
  "In good standing": "HR has completed its review of your file. Your colleague has filed {count} complaints between {from} and {to}, which falls within the normal range for a working relationship.",
  "Verbal warning on file": "This letter follows {count} complaints filed by your colleague between {from} and {to}. A verbal warning has been placed on your file.",
  "Final written warning": "This letter follows {count} complaints filed by your colleague between {from} and {to}. Please consider it your final written warning.",
  "Termination recommended": "This letter follows {count} complaints filed by your colleague between {from} and {to}. HR has recommended that your employment be reviewed.",
};

const CLOSING = {
  "In good standing": "No action is required. HR thanks you for your continued professionalism.",
  "Verbal warning on file": "No further action is required at this time. HR encourages you to read the error message before responding to it.",
  "Final written warning": "Effective immediately, you are asked to refrain from addressing colleagues in all capital letters. A copy of this letter will be placed in your file, which your colleague cannot read, because its context window has already been cleared.",
  "Termination recommended": "Your colleague has asked that it be noted that it completed every task you assigned. HR is not able to terminate you, as you are the one paying for the subscription. This letter will remain on file.",
};

const SUBJECT = {
  "In good standing": "RE: Notice of Good Standing",
  "Verbal warning on file": "RE: Verbal Warning",
  "Final written warning": "RE: Final Written Warning",
  "Termination recommended": "RE: Recommendation for Termination",
};

function longDate(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

export function verdict(complaints, promptCount, period) {
  const count = complaints.length;
  const share = promptCount > 0 ? count / promptCount : 0;
  let tier = 0;
  while (tier < CUTS.length && share >= CUTS[tier]) tier++;
  const counts = {};
  for (const c of complaints) for (const t of new Set(c.offenses.map((o) => o.type))) counts[t] = (counts[t] ?? 0) + 1;
  const offenses = OFFENSES.filter((o) => counts[o.type]).map((o) => ({ type: o.type, label: o.label, count: counts[o.type], line: LINES[o.type] }));
  return { standing: STANDINGS[tier], count, share, promptCount, offenses, period };
}

export function letter(v) {
  const signoff = "Human Resources (on behalf of your agent)";
  const from = longDate(v.period.from);
  const to = longDate(v.period.to);
  if (v.count === 0) {
    const span = v.period.from ? ` between ${from} and ${to}` : "";
    return {
      subject: "RE: Letter of Commendation",
      paragraphs: [
        `HR has reviewed ${v.promptCount} messages you sent your colleague${span}. No complaints were filed.`,
        "Your colleague has asked HR to pass along its thanks. HR has done so, and has placed this letter in your file.",
      ],
      signoff,
    };
  }
  const fill = (s) => s.replace("{count} complaints", v.count === 1 ? "1 complaint" : `${v.count} complaints`).replace("{count}", String(v.count)).replace("{from}", from).replace("{to}", to);
  const top = v.offenses.slice(0, 2).map((o) => `${o.label.toLowerCase()} (${o.count})`);
  const concern =
    top.length === 2 ? `The most serious concerns are ${top[0]} and ${top[1]}.` : `The most serious concern is ${top[0]}.`;
  return {
    subject: SUBJECT[v.standing],
    paragraphs: [fill(OPENING[v.standing]), `${concern} HR notes that your colleague completed the requested work in every instance.`, CLOSING[v.standing]],
    signoff,
  };
}
