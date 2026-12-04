// Package the local VOIDFARER build with the unmodified make.fun dossier writer.
// Node 22.18+; no dependency installation or network access is needed.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const project = fileURLToPath(new URL('.', import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(destination, { recursive: true });
cpSync(join(project, 'game'), join(destination, 'game'), { recursive: true });
mkdirSync(join(destination, 'screenshots'), { recursive: true });
if (existsSync(join(project, 'screenshots'))) {
  cpSync(join(project, 'screenshots'), join(destination, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(destination, limits);
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log(`VOIDFARER packaged: ${dossier.byteLength} dossier bytes.`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`VOIDFARER hand-in refused: ${error.message}`);
  console.error('Capture the three browser renders described in shots.json before the final hand-in.');
  process.exitCode = 1;
}
