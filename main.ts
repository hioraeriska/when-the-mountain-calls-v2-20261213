// Entrypoint: copy game/ + screenshots/ into the output dir and write the
// dossier the kit library builds from them. Paths resolve from this file,
// never from the working directory. The output dir is never removed: in the
// grader sandbox it is a mount point.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

try {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, "game"), join(out, "game"), { recursive: true });
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log("dossier.json written:", dossier.length, "bytes");
} catch (err) {
  if (err instanceof DossierError) {
    console.error("dossier refused:", err.message);
    process.exit(1);
  }
  throw err;
}
