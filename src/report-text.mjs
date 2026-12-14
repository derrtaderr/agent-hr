// The plain-text HR file, for phase 1 tuning and for terminals.
export function formatText({ verdict: v, letter: l, complaints }, { top = 20 } = {}) {
  const lines = [];
  lines.push(`STANDING: ${v.standing}`);
  lines.push(`HR would have called you ${v.count} ${v.count === 1 ? "time" : "times"}. (${v.promptCount} messages reviewed, ${(v.share * 100).toFixed(1)}%)`);
  lines.push("", "Offenses, major to minor");
  for (const o of v.offenses) lines.push(`  ${o.label} ... ${o.count}`, `    ${o.line}`);
  lines.push("", "-".repeat(60), l.subject, "", "Dear Employee,", "");
  for (const p of l.paragraphs) lines.push(p, "");
  lines.push(l.signoff, "cc: personnel file", "-".repeat(60), "");
  const worst = [...complaints].sort((a, b) => b.score - a.score || (a.ts < b.ts ? -1 : 1)).slice(0, top);
  lines.push(`Incident reports (top ${worst.length} by score)`, "");
  for (const c of worst) {
    lines.push(`${c.incident} · ${c.severity} · ${c.ts.slice(0, 16).replace("T", " ")} · ${c.project} · score ${c.score}`);
    lines.push(`  Offenses: ${c.offenses.map((o) => `${o.type} ("${o.evidence}")`).join(", ")}`);
    lines.push(`  Description: ${c.description}`);
    lines.push(`  How did this incident make you feel? ${c.feeling}`);
    lines.push(`  HR response: ${c.hrResponse}`);
    lines.push(`  Status: ${c.status}`, "");
  }
  return lines.join("\n");
}
