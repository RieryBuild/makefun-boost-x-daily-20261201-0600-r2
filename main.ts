// Boost make.fun's newest posts on X — r2 entry program (Node 22, standard library only).
//
// The entry is the posts themselves: up to 4 posts of our own on X, each a quote of (or a
// direct reply to) a different one of make.fun's newest posts on x.com/makefunai, all from
// one public account (@Rieryoff), each carrying make.fun (a link or written out) and/or
// @makefunai plus our make.fun play code. Their addresses live in POSTS.json at this
// repository's root. This program only copies POSTS.json to /output and exits 0 — nothing
// it writes is scored; the house reads POSTS.json from the repository and the posts'
// reposts, quotes and likes from X. Score = 2 x reposts + 2 x quotes + likes, summed.
//
// This is round 2 (Force_Last supersede of r1 01a230a6): the same harness, a new pool set
// (Dialed 2127627216611860688, CiteSure 2127569594709884952, Make Minecraft results
// 2127530658725556464, CNVS 2127509793157841077) and new quote texts in Indonesian,
// following the rank-1 entry's proven summary style. r1's pool posts are NOT re-quoted.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for
// /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// One X status address: https://x.com/<handle>/status/<digits> (twitter.com, www./mobile.
// and /i/web/status/<digits> forms read the same). A query or fragment after it is ignored.
const STATUS_RE =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/|[^/]+\/status\/)(\d+)(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
if (raw.trim().length === 0) fail('file is empty');
let posts: unknown;
try {
  posts = JSON.parse(raw);
} catch {
  fail('not valid JSON');
}

if (typeof posts !== 'object' || posts === null || Array.isArray(posts)) {
  fail('must be an object {"posts": [...]}');
}
const list = (posts as { posts?: unknown }).posts;
if (!Array.isArray(list) || list.length < 1 || list.length > 4) {
  fail('"posts" must list 1 to 4 post addresses');
}
const seen = new Set<string>();
const handles = new Set<string>();
for (const item of list) {
  if (typeof item !== 'string' || !STATUS_RE.test(item)) {
    fail(`not an X status address: ${JSON.stringify(item)}`);
  }
  const id = item.match(STATUS_RE)![1];
  if (seen.has(id)) fail(`post named twice: ${id}`);
  seen.add(id);
  // All posts must come from one X account: capture the handle from the
  // /<handle>/status/<id> form (the /i/web/status/<id> form carries none).
  const handleMatch = item.match(/^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([^/]+)\/status\/\d+/);
  if (handleMatch) handles.add(handleMatch[1].toLowerCase());
}
if (handles.size > 1) {
  fail(`posts come from more than one X account: ${[...handles].join(', ')}`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
console.log(`copied ${list.length} post(s) from POSTS.json to ${join(OUTPUT_DIR, 'POSTS.json')}`);
