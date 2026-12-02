// main.ts — hands the WORDSPIRE entry in. Copies game/ and screenshots/
// from the repository into the output directory, then writes dossier.json
// with buildDossier from the house dossier library.
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

// The house caps, kept as the named values so a cap change in the library
// shows up here instead of silently drifting.
const caps: DossierCaps = {
  text_max_bytes: DOSSIER_MAX_BYTES,
  screenshots: { max: DOSSIER_MAX_IMAGES, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};
void INDEX_HTML_MAX_BYTES;

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const repoRoot = fileURLToPath(new URL(".", import.meta.url));

// Recursively copy regular files only; symlinks and anything else are left
// behind so the output holds plain files and directories.
function copyTree(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  for (const name of readdirSync(sourceDir)) {
    const source = join(sourceDir, name);
    const target = join(targetDir, name);
    const info = lstatSync(source);
    if (info.isDirectory()) {
      copyTree(source, target);
    } else if (info.isFile()) {
      copyFileSync(source, target);
    }
  }
}

function main() {
  mkdirSync(outputDir, { recursive: true });
  copyTree(join(repoRoot, "game"), join(outputDir, "game"));
  const shotsDir = join(repoRoot, "screenshots");
  if (existsSync(shotsDir)) {
    copyTree(shotsDir, join(outputDir, "screenshots"));
  }

  let dossier;
  try {
    dossier = buildDossier(outputDir, caps);
  } catch (error) {
    if (error instanceof DossierError) {
      for (const reason of error.reasons) console.error(`dossier refused: ${reason}`);
      process.exit(1);
    }
    throw error;
  }
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`wrote ${join(outputDir, "dossier.json")} (${dossier.length} bytes)`);
}

main();
