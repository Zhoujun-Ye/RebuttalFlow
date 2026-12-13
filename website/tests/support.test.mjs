import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { runCommand, stopProcess, waitForInspector } from "./support.mjs";

test("Pages mirrors the build, including new public images, and skips unchanged builds", t => {
  const root = mkdtempSync(join(tmpdir(), "rf-pages-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "src");
  const remote = join(root, "remote.git");
  const options = {
    cwd, stdio: "pipe",
    env: {
      ...process.env, GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_AUTHOR_NAME: "Test", GIT_AUTHOR_EMAIL: "test@example.org",
      GIT_COMMITTER_NAME: "Test", GIT_COMMITTER_EMAIL: "test@example.org",
    },
  };
  const git = (...args) => runCommand("git", args, options).trim();
  const publish = () => runCommand("sh", ["scripts/deploy-pages.sh"], options);
  mkdirSync(join(cwd, "scripts"), { recursive: true });
  for (const script of ["deploy-pages.sh", "check-pages.sh"]) {
    copyFileSync(new URL("../scripts/" + script, import.meta.url), join(cwd, "scripts", script));
  }
  writeFileSync(join(cwd, ".gitignore"), "dist/\n.env\n");
  writeFileSync(join(cwd, "package.json"), JSON.stringify({
    scripts: { typecheck: "true", build: "mkdir -p dist && cp -R public/. dist/" },
  }));
  const files = [
    "index.html", "assets/app.js", "mark.svg", "third-party-licenses.txt",
    "response-desk.png", "new image.webp", "gallery/mobile.png",
  ];
  for (const path of files) {
    mkdirSync(join(cwd, "public", dirname(path)), { recursive: true });
    writeFileSync(join(cwd, "public", path), path);
  }
  git("init", "-q", "-b", "main");
  git("init", "-q", "--bare", remote);
  git("remote", "add", "origin", remote);
  writeFileSync(join(cwd, "stale.png"), "old site");
  git("add", ".");
  git("commit", "-qm", "fixture");
  git("push", "origin", "main");
  git("push", "origin", "main:gh-pages");
  publish();
  const tree = git("-C", remote, "ls-tree", "-r", "--name-only", "gh-pages");
  assert.deepEqual(tree.split("\n"), [".nojekyll", ...files].sort());
  assert.match(publish(), /already published/);
  mkdirSync(join(cwd, "dist/inspector"));
  assert.throws(publish, /unsafe website build/);
  rmSync(join(cwd, "dist/inspector"), { recursive: true });
  writeFileSync(join(cwd, "public/.env"), "not for publication");
  assert.throws(publish, /public/);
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
