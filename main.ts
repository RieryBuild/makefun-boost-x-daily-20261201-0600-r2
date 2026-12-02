// boost-x entry: validate POSTS.json and copy it to the output directory.
// The house reads POSTS.json from the repository itself, so this program's only
// job is the guardrail: refuse a bad list (exit 1) and hand a good list through
// byte for byte (exit 0). Nothing it writes is scored.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const inPath = join(botDir, "POSTS.json");
const outPath = join(outDir, "POSTS.json");

// Print the reason and stop with a non-zero exit. Nothing is written on failure.
function fail(message) {
  console.error(`boost-x: ${message}`);
  process.exit(1);
}

// Pull the handle and numeric id out of one post address, or null when the
// address is not an X post URL. Accepts x.com and twitter.com, with www. or
// mobile. in front, and the /i/web/status/<id> form (which carries no handle).
// A query string or fragment after the id is ignored.
function parsePostUrl(raw) {
  if (typeof raw !== "string") return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const knownHost =
    host === "x.com" ||
    host === "www.x.com" ||
    host === "mobile.x.com" ||
    host === "twitter.com" ||
    host === "www.twitter.com" ||
    host === "mobile.twitter.com";
  if (!knownHost) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length === 3 && parts[1] === "status" && /^\d+$/.test(parts[2])) {
    return { handle: parts[0].toLowerCase(), id: parts[2] };
  }
  if (parts.length === 4 && parts[0] === "i" && parts[1] === "web" && parts[2] === "status" && /^\d+$/.test(parts[3])) {
    return { handle: null, id: parts[3] };
  }
  return null;
}

// Read the list as raw bytes so the copy below is byte-identical to the input.
let raw;
try {
  raw = readFileSync(inPath);
} catch (err) {
  fail(`cannot read ${inPath}: ${err.message}`);
}

let data;
try {
  data = JSON.parse(raw.toString("utf8"));
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${err.message}`);
}

if (typeof data !== "object" || data === null || Array.isArray(data)) {
  fail('POSTS.json must be an object shaped {"posts": [...]}');
}
const posts = data.posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must contain a "posts" array');
}
if (posts.length === 0) {
  fail("POSTS.json names no posts (empty list)");
}
if (posts.length > 4) {
  fail(`POSTS.json names ${posts.length} posts, at most 4 allowed`);
}

// Every post must be a readable X post URL, and all of them must come from
// the same X account. A /i/web address carries no handle, so it cannot prove
// a second account and is skipped by the same-account check.
const handles = new Set();
for (let i = 0; i < posts.length; i++) {
  const parsed = parsePostUrl(posts[i]);
  if (!parsed) {
    fail(`post ${i + 1} is not a valid X post URL: ${String(posts[i])}`);
  }
  if (parsed.handle !== null) handles.add(parsed.handle);
}
if (handles.size > 1) {
  fail(`posts are from more than one X account: ${[...handles].sort().join(", ")}`);
}

try {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, raw);
} catch (err) {
  fail(`cannot write ${outPath}: ${err.message}`);
}
