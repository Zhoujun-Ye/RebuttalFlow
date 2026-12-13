import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runCommand, stopProcess, waitForInspector } from "./support.mjs";

test("Pages rejects local inspector assets and ignored public files", t => {
  const cwd = mkdtempSync(join(tmpdir(), "rf-pages-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const check = () => runCommand("sh", ["scripts/check-pages.sh"], { cwd, stdio: "pipe" });
  runCommand("git", ["init", "-q"], { cwd });
  for (const dir of ["scripts", "public", "dist/assets"]) {
    mkdirSync(join(cwd, dir), { recursive: true });
  }
  copyFileSync(new URL("../scripts/check-pages.sh", import.meta.url), join(cwd, "scripts/check-pages.sh"));
  for (const file of ["index.html", "mark.svg", "third-party-licenses.txt"]) {
    writeFileSync(join(cwd, "dist", file), file);
  }
  check();
  mkdirSync(join(cwd, "dist/inspector"));
  assert.throws(check, /unsafe website build/);
  rmSync(join(cwd, "dist/inspector"), { recursive: true });
  writeFileSync(join(cwd, ".gitignore"), ".env\n");
  writeFileSync(join(cwd, "public/.env"), "not for publication");
  assert.throws(check, /public/);
});

test("a CLI ignoring SIGTERM is forcibly stopped at its deadline", { timeout: 5_000 }, () => {
  const start = Date.now();
  assert.throws(() => runCommand(process.execPath, ["-e",
    'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000)',
  ], { timeout: 200 }), error => error.code === "ETIMEDOUT" && error.signal === "SIGKILL");
  assert(Date.now() - start < 4_000);
});

test("an inspector that never announces its URL times out and is killed", { timeout: 6_000 }, async () => {
  const proc = spawn(process.execPath, ["-e",
    'process.on("SIGTERM", () => {}); console.log("starting"); setInterval(() => {}, 1000)',
  ], { stdio: ["ignore", "pipe", "pipe"] });
  try {
    await assert.rejects(waitForInspector(proc, 1_000), /Inspector startup timed out/);
  } finally { await stopProcess(proc, 1_000); }
  assert.equal(proc.signalCode, "SIGKILL");
});
