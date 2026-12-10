#!/usr/bin/env node
// Checks every game folder and games/index.json.
//   node scripts/validate.mjs          check everything (used by CI)
//   node scripts/validate.mjs --fix    also add missing folders to games/index.json

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GAMES = join(ROOT, "games");
const INDEX = join(GAMES, "index.json");
const ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
const MAX_FOLDER_BYTES = 25 * 1024 * 1024;
const fix = process.argv.includes("--fix");

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

function safePath(p) {
  return typeof p === "string" && p && !p.includes("..") && !p.startsWith("/") && !p.includes("\\") && !/^[a-z][a-z0-9+.-]*:/i.test(p);
}

function folderSize(dir) {
  let total = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    total += s.isDirectory() ? folderSize(p) : s.size;
  }
  return total;
}

const folders = readdirSync(GAMES, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("_") && !d.name.startsWith("."))
  .map((d) => d.name)
  .sort();

for (const id of folders) {
  const dir = join(GAMES, id);
  if (!ID_RE.test(id)) {
    err(`games/${id}: folder name must be lowercase letters, numbers and dashes (like "space-race")`);
    continue;
  }
  const manifestPath = join(dir, "game.json");
  if (!existsSync(manifestPath)) {
    err(`games/${id}: missing game.json`);
    continue;
  }
  let m;
  try {
    m = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (e) {
    err(`games/${id}/game.json is not valid JSON: ${e.message}`);
    continue;
  }
  if (!m.title || typeof m.title !== "string") err(`games/${id}/game.json: "title" is required`);
  if (!m.author || typeof m.author !== "string") err(`games/${id}/game.json: "author" is required`);
  const entry = m.entry || "index.html";
  if (!safePath(entry)) err(`games/${id}/game.json: "entry" must be a file inside the game folder`);
  else if (!existsSync(join(dir, entry))) err(`games/${id}: entry file "${entry}" does not exist`);
  if (m.thumbnail) {
    if (!safePath(m.thumbnail)) err(`games/${id}/game.json: "thumbnail" must be a file inside the game folder`);
    else if (!existsSync(join(dir, m.thumbnail))) err(`games/${id}: thumbnail "${m.thumbnail}" does not exist`);
  } else {
    warn(`games/${id}: no thumbnail, a colored letter will be shown instead`);
  }
  if (m.tags !== undefined && !Array.isArray(m.tags)) err(`games/${id}/game.json: "tags" must be a list`);
  if (m.aspect !== undefined && !/^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/.test(String(m.aspect))) {
    err(`games/${id}/game.json: "aspect" should look like "16 / 10" or "1 / 1"`);
  }
  if (folderSize(dir) > MAX_FOLDER_BYTES) err(`games/${id}: folder is bigger than 25 MB, please shrink your assets`);
}

let index = [];
try {
  index = JSON.parse(readFileSync(INDEX, "utf8"));
  if (!Array.isArray(index)) throw new Error("must be a list");
} catch (e) {
  err(`games/index.json: ${e.message}`);
  index = [];
}

for (const id of index) {
  if (!folders.includes(id)) err(`games/index.json lists "${id}" but there is no games/${id}/ folder`);
}
const missing = folders.filter((id) => !index.includes(id));
if (missing.length) {
  if (fix) {
    index.push(...missing);
    writeFileSync(INDEX, JSON.stringify(index, null, 2) + "\n");
    console.log(`Added to games/index.json: ${missing.join(", ")}`);
  } else {
    for (const id of missing) err(`games/${id} is not listed in games/index.json (add "${id}" to the list, or run: node scripts/validate.mjs --fix)`);
  }
}

for (const w of warnings) console.log(`note: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  process.exit(1);
}
console.log(`✓ ${folders.length} game${folders.length === 1 ? "" : "s"} look good`);
