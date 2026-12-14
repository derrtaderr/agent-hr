// Files a complaint for every prompt over the threshold. Severity escalates with repeat
// incidents in the same session.
import { scorePrompt, OFFENSES } from "./score.mjs";
import { TEMPLATES, pick, fill, hash } from "./templates.mjs";

export const SEVERITIES = ["Verbal note", "Written warning", "Formal complaint", "HR investigation"];
const RANK = Object.fromEntries(OFFENSES.map((o, i) => [o.type, i]));

// "-Users-alex-my-app" is how Claude Code names the folder for /Users/alex/my-app.
export function projectName(folder) {
  const m = String(folder ?? "").match(/^-(?:Users|home)-[^-]+-(.+)$/);
  return m ? m[1] : String(folder ?? "");
}

function when(ts) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "an unrecorded time";
  return d.toLocaleString("en-US", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function fileComplaints(prompts, { threshold = 30, priorCounts = {}, startAt = 1 } = {}) {
  const ordered = [...prompts].sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
  const perSession = { ...priorCounts };
  const out = [];
  for (const p of ordered) {
    const { score, offenses } = scorePrompt(p.text);
    if (score < threshold) continue;
    const n = (perSession[p.sessionId] ?? 0) + 1;
    perSession[p.sessionId] = n;
    const severity = SEVERITIES[Math.min(n, SEVERITIES.length) - 1];
    const lead = [...offenses].sort((a, b) => RANK[a.type] - RANK[b.type])[0];
    const id = `${p.sessionId}:${p.ts}`;
    const key = `${p.sessionId}:${hash(p.text)}`; // the same prompt seen by the hook and by backfill
    const year = (p.ts || "").slice(0, 4) || "0000";
    const project = projectName(p.project);
    const vars = { evidence: lead.evidence, time: when(p.ts), project };
    out.push({
      id,
      key,
      incident: `HR-${year}-${String(startAt + out.length).padStart(6, "0")}`,
      ts: p.ts,
      project,
      sessionId: p.sessionId,
      agent: p.agent ?? "Your agent",
      score,
      severity,
      offenses,
      evidence: lead.evidence,
      description: fill(pick(TEMPLATES.description[lead.type], id), vars),
      feeling: pick(TEMPLATES.feeling[lead.type], id + "f"),
      hrResponse: pick(TEMPLATES.hrResponse[severity], id + "r"),
      status: pick(TEMPLATES.status, id + "s"),
    });
  }
  return out;
}
