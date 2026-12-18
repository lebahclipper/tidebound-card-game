// Tidebound hand-in program.
//
// Copies the playable game and its screenshots from this repository into
// the output directory (MAKEFUN_OUTPUT_DIR, or /output in the grader),
// then writes dossier.json there using the kit's buildDossier helper so
// the judge reads exactly the files that were handed in.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The caps this bounty hands in under: 160 KiB of source text in the
// dossier, at most four screenshots of 256 KiB each, and the platform's
// game-tree limits.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyIntoOutput(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
  console.log(`copied ${name}/ -> ${join(outputDir, name)}`);
}

mkdirSync(outputDir, { recursive: true });
copyIntoOutput('game');
copyIntoOutput('screenshots');

const dossier = buildDossier(outputDir, CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`Tidebound handed in: game, screenshots and dossier.json (${dossier.length} bytes) -> ${outputDir}`);
