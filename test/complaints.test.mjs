import { test } from "node:test";
import assert from "node:assert/strict";
import { fileComplaints } from "../src/complaints.mjs";
import { TEMPLATES } from "../src/templates.mjs";
import { OFFENSES } from "../src/score.mjs";

const p = (text, ts, sessionId = "s1") => ({ text, ts, project: "proj", sessionId });

test("one rage prompt files one verbal note; calm prompts file nothing", () => {
  const c = fileComplaints([p("fix the tests", "2026-12-01T10:00:00Z"), p("WHY DID YOU DELETE MY FILE", "2026-12-01T10:01:00Z")]);
  assert.equal(c.length, 1);
  assert.equal(c[0].severity, "Verbal note");
  assert.equal(c[0].evidence.length > 0, true);
});

test("severity escalates within a session and resets in a new one", () => {
  const rage = ["you're useless", "WHY DID YOU DO THAT", "I told you!!!", "wtf are you doing", "dumb bot"];
  const c = fileComplaints([...rage.map((t, i) => p(t, `2026-12-01T10:0${i}:00Z`)), p("you idiot", "2026-12-02T10:00:00Z", "s2")]);
  assert.deepEqual(c.map((x) => x.severity), ["Verbal note", "Written warning", "Formal complaint", "HR investigation", "HR investigation", "Verbal note"]);
});

test("priorCounts lets a single live prompt escalate", () => {
  const c = fileComplaints([p("you're useless", "2026-12-01T10:00:00Z")], { priorCounts: { s1: 2 } });
  assert.equal(c[0].severity, "Formal complaint");
});

test("incident numbers follow time order and template picks are stable", () => {
  const input = [p("dumb bot", "2026-12-01T10:05:00Z"), p("you idiot", "2026-12-01T10:00:00Z", "s9")];
  const a = fileComplaints(input);
  const b = fileComplaints(input);
  assert.deepEqual(a, b);
  assert.match(a[0].incident, /^HR-\d{4}-\d{6}$/);
  assert.equal(a[0].ts, "2026-12-01T10:00:00Z");
  assert.equal(a[0].incident, "HR-2026-000001");
  assert.equal(a[1].incident, "HR-2026-000002");
});

test("every complaint carries the incident report fields", () => {
  const [c] = fileComplaints([p("you're useless", "2026-12-01T10:00:00Z")]);
  for (const k of ["id", "description", "feeling", "hrResponse", "status"]) assert.ok(c[k], `missing ${k}`);
});

test("templates have enough lines per offense and severity", () => {
  for (const { type } of OFFENSES) {
    assert.ok(TEMPLATES.feeling[type]?.length >= 4, `feeling ${type}`);
    assert.ok(TEMPLATES.description[type]?.length >= 3, `description ${type}`);
  }
  for (const s of ["Verbal note", "Written warning", "Formal complaint", "HR investigation"]) assert.ok(TEMPLATES.hrResponse[s]?.length >= 3, s);
  assert.ok(TEMPLATES.status.length >= 3);
});

test("descriptions read as dates and projects read as folder names", () => {
  const [c] = fileComplaints([{ text: "you're useless", ts: "2026-12-01T10:00:00Z", project: "-Users-alex-my-app", sessionId: "s1" }]);
  assert.doesNotMatch(c.description, /At [A-Z][a-z]+ \d/);
  assert.equal(c.project, "my-app");
});

test("the agent writes its shouting answer in lowercase so one of them stays calm", async () => {
  const { TEMPLATES } = await import("../src/templates.mjs");
  assert.ok(TEMPLATES.feeling.shouting.includes("i am writing this in lowercase so that one of us stays calm."));
  assert.ok(!TEMPLATES.feeling.shouting.includes("I felt shouted at. I can read lowercase."));
});
