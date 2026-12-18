import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync } from "node:fs";

const require = createRequire(import.meta.url);
const manifest = require.resolve("@opennextjs/cloudflare/package.json");
const metadata = JSON.parse(readFileSync(manifest, "utf8"));
const cli = resolve(dirname(manifest), metadata.bin["opennextjs-cloudflare"]);
const temp = resolve(".open-next-tmp");
mkdirSync(temp, { recursive: true });
const root = realpathSync(".");
const next = resolve(".next");
function insideProject(path) {
  const pathFromRoot = relative(root, realpathSync(path));
  if (!pathFromRoot || pathFromRoot.startsWith("..") || isAbsolute(pathFromRoot)) {
    throw new Error("The build directory must be inside the project.");
  }
}
insideProject(temp);
if (existsSync(next)) insideProject(next);
const scratch = mkdtempSync(join(temp, "build-"));
const saved = join(scratch, "local-next");
if (existsSync(next)) renameSync(next, saved);
try {
  const result = spawnSync(process.execPath, [cli, "build", ...process.argv.slice(2)], {
    env: { ...process.env, FURNITURE_WORKERS_BUILD: "1", TMP: temp, TEMP: temp, TMPDIR: temp },
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  if (existsSync(next)) {
    insideProject(next);
    renameSync(next, join(scratch, "worker-next"));
  }
  if (existsSync(saved)) renameSync(saved, next);
  insideProject(scratch);
  rmSync(scratch, { recursive: true, force: true });
}
