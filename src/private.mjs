// Agent HR's folder holds prompt excerpts, so only the owner may read it.
// mkdir/write modes apply only on create; chmod also locks what older versions left open.
import { mkdirSync, writeFileSync, appendFileSync, chmodSync } from "node:fs";

export function privateDir(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  chmodSync(dir, 0o700);
}

export function writePrivate(file, data) {
  writeFileSync(file, data, { mode: 0o600 });
  chmodSync(file, 0o600);
}

export function appendPrivate(file, data) {
  appendFileSync(file, data, { mode: 0o600 });
  chmodSync(file, 0o600);
}
