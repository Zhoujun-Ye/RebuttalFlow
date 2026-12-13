// Run after npm run build. Set BROWSER_CHANNEL=chrome to use installed Chrome.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { verifyInspector } from "./inspector.mjs";
import { cleanup, prepareContext, saveFailure, withTimeout } from "./support.mjs";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const prefix = "/RebuttalFlow/";
const mime = {
  html: "text/html",
  js: "application/javascript",
  css: "text/css",
  svg: "image/svg+xml",
  png: "image/png",
  woff: "font/woff",
  woff2: "font/woff2",
};
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (!path.startsWith(prefix)) {
    res.writeHead(404).end();
    return;
  }
  const file = path.slice(prefix.length) || "index.html";
  try {
    const bytes = await readFile(join(root, file));
    res
      .writeHead(200, { "content-type": mime[file.split(".").pop()] || "application/octet-stream" })
      .end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
let origin, failure;
const errors = [],
  external = [];
let browser,
  copies = 0;
const shots = process.env.SCREENSHOT_DIR;
function monitor(ctx) {
  ctx.on("page", p => {
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    p.on("pageerror", e => errors.push(e.message));
    p.on("response", r => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
  });
}
if (shots) await mkdir(shots, { recursive: true });
async function layout(p) {
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  assert.equal(overflow, false, "horizontal overflow");
}
async function projectPage(p, width, lang) {
  await p.locator("header .brand").click();
  const project = p.locator(".project-page");
  assert.equal(await project.locator("h1").innerText(), "RebuttalFlow");
  assert.equal(await p.locator("#playground").isVisible(), false);
  const figure = project.locator("#architecture img");
  await project.locator("#architecture").scrollIntoViewIfNeeded();
  await withTimeout(figure.evaluate(img => img.decode()), 5_000, "Feature diagram");
  assert.ok(await figure.evaluate(img => img.naturalWidth >= 1600));
  assert.equal(await figure.locator("..").getAttribute("href"), await figure.getAttribute("src"));
  const sceneLink = project.locator("a[download$='.excalidraw']");
  const drawing = await (await p.request.get(await sceneLink.evaluate(a => a.href))).json();
  assert.equal(drawing.type, "excalidraw");
  assert.ok(drawing.elements.filter(e => e.type === "text").length >= 20);
  if (width < 600) {
    for (const i of [0, 2, 3, 1]) {
      const toggle = project.locator(".plate-selector button").nth(i);
      await toggle.click();
      assert.equal(await toggle.getAttribute("aria-pressed"), "true");
      assert.ok(await project.locator(".plate-view.detail-" + i).isVisible());
    }
  }
  assert.equal(await project.locator("#example").count(), 0);
  const gallery = project.locator(".desk-shot");
  const desk = gallery.locator("img");
  const views = [["response-desk", "response-note"], ["review-desk", "review-reply"], ["version-history", "version-diff"]];
  for (const [i, [full, detail]] of views.entries()) {
    if (i) await gallery.getByRole("tab", { selected: true }).press("ArrowRight");
    assert.equal(await gallery.getByRole("tab", { selected: true }).getAttribute("id"), "desk-tab-" + i);
    await desk.evaluate(img => img.decode());
    assert.ok((await desk.evaluate(img => img.currentSrc)).endsWith((width < 600 ? detail : full) + ".png"));
    assert.ok((await gallery.locator("figure a").getAttribute("href")).endsWith(full + ".png"));
    if (i === 1) assert.match(await gallery.innerText(), /78.4%.*70.0%/);
    await layout(p);
  }
  await gallery.getByRole("tab").first().click();
  assert.match(await p.locator('meta[property="og:image"]').getAttribute("content"), /RebuttalFlow\/response-desk.png/);
  assert.equal(await project.locator("#contributions .workflow-line").count(), 8);
  const caseLink = project.locator('.hero-resources a[href="#evidence-audit"]');
  assert.equal(await caseLink.count(), 1);
  if (!(await caseLink.isVisible())) await p.locator(".menu").click();
  await caseLink.click();
  await p.locator("#audit-heading").waitFor();
  assert.match(await p.locator("#evidence-audit [role=tabpanel]").innerText(), /BSD68/);
  await p.goBack();
  await project.waitFor();
  assert.equal(await project.locator('.hero-resources a[href="#quickstart"]').count(), 1);
  await layout(p);
  await p.evaluate(() => scrollTo(0, 0));
  if (shots) {
    await p.screenshot({ path: join(shots, width + "-" + lang + "-project.png") });
    await p.screenshot({ path: join(shots, width + "-" + lang + "-full.png"), fullPage: true });
  }

}
async function evidenceCase(p, lang, width) {
  await p.evaluate(() => scrollTo(0, 0));
  const section = p.locator("#evidence-audit");
  assert.equal(await section.count(), 0);
  assert.equal(await p.locator("#audit-heading").count(), 0);
  const navigation = p.locator('#navigation a[href="#evidence-audit"]');
  const menu = p.locator(".menu");
  if (await menu.isVisible()) {
    await menu.click();
    await layout(p);
  }
  await navigation.click();
  await section.waitFor();
  assert.match(p.url(), /#evidence-audit$/);
  assert.equal(await navigation.getAttribute("aria-current"), "page");
  assert.equal(await p.locator("h1:visible").innerText(), "Noise2Same");
  assert.equal(await p.locator("#playground").isVisible(), false);
  assert.equal(await section.locator("input").count(), 0);
  const tabs = section.getByRole("tab");
  assert.equal(await tabs.count(), 3);
  const panel = section.getByRole("tabpanel");
  assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
  const counterexample = panel.locator("tr[data-verdict=contradicted]");
  assert.match(await counterexample.innerText(), /BSD68[\s\S]*27\.95[\s\S]*28\.20/);
  assert.equal(await panel.locator("tbody tr").count(), 6);
  await tabs.nth(1).press("Home");
  assert.equal(await tabs.first().getAttribute("aria-selected"), "true");
  assert.match(await panel.locator("tbody").innerText(), /ImageNet[\s\S]*22\.26[\s\S]*8\.62/);
  await tabs.first().press("End");
  assert.equal(await tabs.last().getAttribute("aria-selected"), "true");
  assert.match(await panel.locator("tbody").innerText(), /SIDD/);
  assert.match(await panel.innerText(), lang === "en" ? /Not in the imported table/ : /导入表格未包含/);
  const command = section.locator(".command");
  await command.locator("button").click();
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), await command.locator("code").textContent());
  assert.match(await command.locator("code").textContent(), /public_evidence_audit\/review_pack\.py/);
  assert.match(await section.locator('a[href*="-Paper.pdf"]').getAttribute("href"), /#page=8$/);
  assert.equal(await section.locator('a[href*="-Review.html"]').count(), 1);
  await tabs.nth(1).click();
  await layout(p);
  if (shots) await section.screenshot({ path: join(shots, width + "-" + lang + "-audit.png") });
  await p.goBack();
  await p.locator(".project-page").waitFor();
  await p.goForward();
  await section.waitFor();
  await section.locator('a[href="#overview"]').click();
  await p.locator(".project-page").waitFor();
}
async function directCase(ctx) {
  const p = await ctx.newPage();
  await p.goto(origin + prefix + "#evidence-audit");
  await p.reload();
  await p.locator("#audit-heading").waitFor();
  assert.equal(await p.locator("#playground").count(), 0);
  assert.match(await p.title(), /Noise2Same/);
  await p.locator(".skip").focus();
  await p.keyboard.press("Enter");
  assert.match(p.url(), /#evidence-audit$/);
  assert.equal(await p.locator(":focus").getAttribute("id"), "evidence-audit");
  const menu = p.locator(".menu");
  if (await menu.isVisible()) await menu.click();
  await p.locator('#navigation a[href="#quickstart"]').click();
  await p.locator("#quickstart").waitFor();
  const section = await p.locator("#quickstart").boundingBox();
  assert.ok(section && section.y >= 0 && section.y < p.viewportSize().height);
  assert.equal(await p.locator("#evidence-audit").count(), 0);
  // On failure the outer handler captures this page before closing the browser.
  await withTimeout(p.close(), 5_000, "Direct-link page close");
}
try {
  const inspectorAssets = await readdir(join(root, "inspector")).catch(error => {
    if (error.code !== "ENOENT") throw error;
    return [];
  });
  assert.deepEqual(inspectorAssets, [], "The local inspector must not ship with the public site");
  await withTimeout(new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  }), 10_000, "Website startup");
  origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined, timeout: 30_000 });
  await verifyInspector(browser, shots);
  for (const [w, h] of [
    [1440, 900],
    [1024, 768],
    [375, 812],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      permissions: ["clipboard-read", "clipboard-write"],
      reducedMotion: "reduce",
    });
    await prepareContext(ctx);
    await ctx.route("**/*", (r) => {
      if (new URL(r.request().url()).origin !== origin) {
        external.push(r.request().url());
        return r.abort();
      }
      return r.continue();
    });
    monitor(ctx);
    const p = await ctx.newPage();
    await p.goto(origin + prefix);
    assert.equal(await p.locator("h1").innerText(), "RebuttalFlow");
    assert.equal(await p.locator("#playground").count(), 0);
    await p.evaluate(() => document.fonts.ready);
    await p.keyboard.press("Tab");
    assert.equal(await p.locator(":focus").getAttribute("href"), "#main");
    for (const [li, lang] of ["en", "zh-CN"].entries()) {
      await p.locator(".lang button").nth(li).click();
      assert.equal(await p.locator("html").getAttribute("lang"), lang);
      await projectPage(p, w, lang);
      await evidenceCase(p, lang, w);
      await p.locator('.hero-resources a[href="#quickstart"]').click();
      await p.locator("#quickstart").waitFor();
      assert.equal(await p.locator("#quickstart [role=tab]").count(), 3);
      const commands = p.locator("#quickstart .command");
      assert.equal(await commands.count(), 3);
      assert.match(await commands.first().locator("code").innerText(), /^uv tool install git\+https:\/\/github.com\/Zhoujun-Ye\/RebuttalFlow.git$/);
      assert.equal(await commands.last().locator("code").innerText(), "rebuttal ui");
      for (const command of [commands.first(), commands.last()]) {
        await command.locator("button").click();
        assert.equal(await p.evaluate(() => navigator.clipboard.readText()), await command.locator("code").textContent());
        copies++;
      }
      await p.locator("#quickstart select").selectOption("");
      assert.doesNotMatch(await p.locator("#modes-panel code").innerText(), /--client/);
      await p.locator("#quickstart select").selectOption("cursor");
      for (let m = 0; m < 3; m++) {
        await p.locator("#modes-tab-" + m).click();
        const cmd = p.locator("#modes-panel .command");
        const text = await cmd.locator("code").textContent();
        assert.match(text, [/reviews.md/, /openreview.net\/forum/, /init - /][m]);
        assert.match(text, /--client cursor/);
        await cmd.locator("button").click();
        assert.equal(
          await p.evaluate(() => navigator.clipboard.readText()),
          await cmd.locator("code").textContent(),
        );
        copies++;
        await layout(p);
      }
    }
    await directCase(ctx);
    // Keep the context alive for diagnostics if only console/network checks fail.
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    await withTimeout(ctx.close(), 10_000, "Website context close");
    console.log(w + "px: EN + 中文 passed (case study, commands, layout)");
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  assert.equal(copies, 30);
  console.log(
    copies + " Quickstart clipboard checks; project and public case checks; 0 console/runtime/HTTP errors; 0 external requests.",
  );
} catch (error) {
  failure = error;
  await saveFailure(browser?.contexts() || [], error, "website", { errors, external });
  throw error;
} finally {
  await cleanup([
    () => browser?.close(),
    () => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }),
  ], failure);
}
