import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scorePrompt, OFFENSES } from "../src/score.mjs";

const rows = JSON.parse(readFileSync(new URL("./fixtures/prompts.json", import.meta.url), "utf8"));

for (const row of rows) {
  test(`${row.rage ? "rage" : "calm"}: ${row.text}`, () => {
    const r = scorePrompt(row.text);
    assert.ok(r.score >= 0 && r.score <= 100, `score ${r.score} out of range`);
    if (row.rage) assert.ok(r.score >= 30, `expected >= 30, got ${r.score} ${JSON.stringify(r.offenses)}`);
    else assert.ok(r.score < 30, `expected < 30, got ${r.score} ${JSON.stringify(r.offenses)}`);
    for (const t of row.types ?? []) assert.ok(r.offenses.some((o) => o.type === t), `missing ${t}: ${JSON.stringify(r.offenses)}`);
    for (const o of r.offenses) assert.ok(o.evidence.length > 0 && o.evidence.length <= 80);
  });
}

test("OFFENSES are in the fixed major-to-minor order", () => {
  assert.deepEqual(OFFENSES.map((o) => o.type), ["name_calling", "profanity_at_agent", "profanity", "shouting", "exasperation", "punctuation"]);
});

test("pasted text and fenced code are not scored", () => {
  assert.ok(scorePrompt("<pasted_content id=1>WHAT THE FUCK IS THIS</pasted_content> thoughts?").score < 30);
});

test("shouting quotes the whole yelled sentence, not just its common words", () => {
  const xqc = scorePrompt("YOUR JOB IS TO WRITE CODE, MY JOB IS TO GIVE SLOP PROMPTS. YOU DO YOUR JOB AND I'LL DO MINE!!!");
  const loud = xqc.offenses.find((o) => o.type === "shouting");
  assert.equal(loud.evidence, "YOU DO YOUR JOB AND I'LL DO MINE");
  assert.equal(xqc.score, 40);
  const m = scorePrompt("ok WHY DID YOU DELETE MY MIGRATIONS again");
  assert.equal(m.offenses.find((o) => o.type === "shouting").evidence, "WHY DID YOU DELETE MY MIGRATIONS");
});
