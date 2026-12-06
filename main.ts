// main.ts — the entry program for "The Keeper's Light" (Node 22, stdlib only).
//
// It hands the game in: it copies this repository's game/ and screenshots/
// into /output and writes /output/dossier.json with the vendored make.fun
// library, exactly as the kit's starter does. Outside the grader's
// container, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The copy is deterministic: the same repository always produces the same
// bytes in /output, because every file copied is a fixed file from the repo
// and buildDossier writes a fixed dossier from them. Outputs are left
// readable (0644 files, 0755 directories) so the grader can collect them.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function makeReadable(root) {
  // Walk the tree we just wrote and open the permissions up: the grader
  // collects /output as another user, and a 0600 file would be unreadable.
  // Never touch root itself: in the grading sandbox /output is owned by
  // root while we run as uid 65534, so chmod on it throws EPERM. Only
  // entries *under* root get chmodded (directories 0755, files 0644).
  const entries = readdirSync(root).map((name) => join(root, name));
  while (entries.length > 0) {
    const path = entries.pop();
    const stat = statSync(path);
    if (stat.isDirectory()) {
      chmodSync(path, 0o755);
      for (const name of readdirSync(path)) entries.push(join(path, name));
    } else {
      chmodSync(path, 0o644);
    }
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

makeReadable(out);
console.log(`wrote ${out}/game, ${out}/screenshots and ${out}/dossier.json`);
