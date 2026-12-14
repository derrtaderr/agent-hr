import { test } from "node:test";
import assert from "node:assert/strict";
import { renderFile, renderLetter, renderSlip } from "../src/render.mjs";
import { fileComplaints } from "../src/complaints.mjs";
import { verdict, letter } from "../src/verdict.mjs";

const prompts = [
  { text: "you're useless <script>alert(1)</script>", ts: "2026-12-01T10:00:00Z", project: "-Users-x-shop", sessionId: "s1" },
  { text: "WHY DID YOU DELETE MY FILE", ts: "2026-12-02T10:00:00Z", project: "-Users-x-shop", sessionId: "s2" },
  { text: "fix the tests", ts: "2026-12-02T11:00:00Z", project: "-Users-x-shop", sessionId: "s2" },
];
const complaints = fileComplaints(prompts);
complaints[0].evidence = "<script>alert(1)</script>";
complaints[0].description = `The employee wrote "${complaints[0].evidence}".`;
const v = verdict(complaints, prompts.length, { from: "2026-12-01", to: "2026-12-02" });
const result = { prompts, complaints, verdict: v, letter: letter(v), employee: "jdoe" };

test("the personnel file carries the verdict, the offenses in order and every incident report", () => {
  const html = renderFile(result);
  assert.match(html, /^<!DOCTYPE html>/);
  assert.ok(html.includes(v.standing));
  assert.ok(html.includes(`HR would have called you ${v.count} times`));
  const labels = v.offenses.map((o) => html.indexOf(o.label));
  assert.ok(labels.every((i) => i > 0));
  assert.deepEqual([...labels].sort((a, b) => a - b), labels);
  assert.ok(html.includes('href="letter.html"'));
  assert.equal(html.split("How did this incident make you feel?").length - 1, complaints.length);
  assert.ok(html.includes("jdoe"));
});

test("evidence is escaped", () => {
  const html = renderFile(result);
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("&lt;script&gt;"));
});

test("the share slip never contains prompt text", () => {
  const slip = renderSlip(v);
  for (const c of complaints) assert.ok(!slip.includes(c.evidence), c.evidence);
  assert.ok(slip.includes(v.standing));
  assert.ok(slip.includes(String(v.count)));
});

test("the letter page has the subject, every paragraph and the cc line", () => {
  const html = renderLetter(result);
  assert.ok(html.includes(result.letter.subject));
  for (const p of result.letter.paragraphs) assert.ok(html.includes(p.replace(/"/g, "&quot;")));
  assert.ok(html.includes("cc: personnel file"));
});

test("no external requests: no http(s) URLs in any page", () => {
  for (const html of [renderFile(result), renderLetter(result)]) assert.doesNotMatch(html, /(src|href)="https?:/);
});

test("the file opens as an event: a sealed envelope with an open button", () => {
  const html = renderFile(result);
  assert.match(html, /id="envelope"/);
  assert.match(html, /ATTN: jdoe/);
  assert.match(html, /Hand delivery/i);
  assert.match(html, /You have confidential correspondence from Human Resources\./);
  assert.match(html, /<button[^>]*id="open"[^>]*>Open envelope<\/button>/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /<script>[\s\S]*<\/script>/);
});

test("the documents are inside the envelope's desk: summary, letter, slip and a stack of reports", () => {
  const html = renderFile(result);
  assert.match(html, /id="desk"/);
  assert.ok(html.includes(result.letter.subject), "letter inline");
  assert.match(html, /class="stack /);
  assert.match(html, /1 of 2/);
  assert.match(html, /Next report/);
});

test("every incident report asks whether the agent wishes to keep working with the employee", () => {
  const html = renderFile(result);
  assert.equal(html.split("Do you wish to continue working with this employee?").length - 1, complaints.length);
  const q = html.slice(html.indexOf("Do you wish to continue"), html.indexOf("For HR use only"));
  assert.match(q, /<span class="box"[^>]*><\/span><span>Yes<\/span>/);
  assert.match(q, /<span class="box"[^>]*><\/span><span>No<\/span>/);
  assert.match(q, /<span class="box"[^>]*>X<\/span><span>I was not given a choice<\/span>/);
  assert.ok(html.indexOf("make you feel?") < html.indexOf("Do you wish to continue"));
});
