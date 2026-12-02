// Capture the real public desk and share file. No model calls or network access.
import {spawn, execFileSync} from "node:child_process";
import {mkdir, mkdtemp, copyFile, readFile, writeFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {resolve, join} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {createInterface} from "node:readline";
import {chromium} from "playwright";

const repo=fileURLToPath(new URL("../../",import.meta.url)), bin=join(repo,".venv/bin/rebuttal");
const dest=resolve(process.argv[2]), root=await mkdtemp(join(tmpdir(),"public-review-"));
const frames=join(root,"frames"); await mkdir(frames);
const run=(...args)=>execFileSync(bin,["--project-dir",root,...args],{encoding:"utf8"});
let browser, service, closed;
try {
  if(process.argv[3]) await copyFile(resolve(process.argv[3]),join(root,"paper.pdf"));
  execFileSync(join(repo,".venv/bin/python"),[join(repo,"examples/public_evidence_audit/review_pack.py"),root]);
  const csv=join(root,"published-table-3.csv"), full=await readFile(csv,"utf8");
  await writeFile(csv,full.split(/(?<=\n)/).filter(row=>!row.startsWith("HanZi,")).join("")); run("metric","sync");
  service=spawn(bin,["--project-dir",root,"ui"],{stdio:["ignore","pipe","inherit"]});
  closed=new Promise(r=>service.once("exit",r));
  const line=await new Promise(r=>createInterface({input:service.stdout}).once("line",r));
  const origin=line.split(" ").at(-1);
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"chrome"});
  const page=await browser.newPage({viewport:{width:1220,height:790},deviceScaleFactor:1});
  const reel=await browser.newPage({viewport:{width:1060,height:730},deviceScaleFactor:1});
  await reel.setContent(`<style>*{box-sizing:border-box}body{margin:0;background:#fafbf8;color:#16382f;font:18px system-ui}header{padding:18px 30px 8px;border-top:6px solid #38775f}small{font:600 15px ui-monospace,monospace;color:#3e655a}h1{font:650 30px system-ui;margin:5px 0}main{margin:6px 26px}img{max-width:100%;height:585px;object-fit:contain;object-position:top left}pre{margin:0;background:#eef3ef;border-left:4px solid #38775f;padding:22px;white-space:pre-wrap;overflow-wrap:anywhere;font:21px/1.5 ui-monospace,monospace}footer{position:absolute;bottom:8px;left:30px;color:#526860;font-size:14px}</style><header><small>RebuttalFlow  /  AUTHOR WORKSPACE</small><h1></h1></header><main></main><footer>Noise2Same · published Table 3 · illustrative replies · offline recording</footer>`);
  let i=0;
  const shot=async(title,output)=>{
    const img=output ? null : "data:image/png;base64,"+(await page.screenshot()).toString("base64");
    await reel.evaluate(async({title,output,img})=>{
      document.querySelector("h1").textContent=title;
      const el=document.createElement(img?"img":"pre");
      if(img){el.src=img;await el.decode()}else el.textContent=output;
      document.querySelector("main").replaceChildren(el);
    },{title,output,img});
    await reel.screenshot({path:join(frames,String(++i).padStart(2,"0")+".png")});
  };
  await page.goto(origin);await page.locator("#response table").waitFor(); await shot("01   Read the review beside the reply and its evidence");
  await shot("02   Resume in a fresh session", "$ rebuttal brief\n\n"+run("brief").trim());
  const title="Noise2Self: Blind Denoising by Self-Supervision";
  const [ref]=JSON.parse(run("recon","add",title,"--issue","R1-Q1"));
  await shot("03   Route a concern; record the baseline to verify","$ rebuttal map\n"+run("map")+"\n$ rebuttal recon add \""+title+"\" --issue R1-Q1\n\n"+[ref.ref_id,ref.query_title,ref.mentioned_by.join(", "),ref.fetch_status+" (not independently verified)"].join("\n"));
  if(process.argv[3]){
    await page.getByRole("link",{name:"p.8 Table 3"}).click();
    await page.waitForFunction(()=>document.querySelector("#pdf-frame").src.endsWith("#page=8"));
    await page.waitForTimeout(500);await shot("Inspect the cited page");await page.locator("#close-pdf").click();
  }
  await writeFile(csv,full);await page.locator("#reload").click();await page.getByText("Run metric sync: T3").waitFor();await shot("04   The CSV changed: inspect the stale binding");
  run("metric","sync");await page.locator("#reload").click();await page.locator("#response").getByText("HanZi",{exact:true}).waitFor();await shot("05   Sync the missing HanZi row into the reply");
  const template=await readFile(join(root,".rebuttal/drafts/R1.tmpl.md"),"utf8");
  await writeFile(join(root,"short.md"),template.replace("Matched entries, not a blanket claim","Matched entries"));
  const r=JSON.parse(run("review","compress-check","R1","--candidate","short.md"));
  if(r.chars_saved<=0)throw Error("Expected a shorter candidate");
  await shot("06   Preview a shorter reply without replacing the draft","$ rebuttal review compress-check R1 --candidate short.md\n\n"+JSON.stringify(Object.fromEntries(["saved_chars","current_chars","chars_saved","limit","missing_locked_spans","removed_bindings","issues_to_recheck","passed"].map(k=>[k,r[k]])),null,2));
  await page.goto(pathToFileURL(join(root,"review-pack.html")).href);await page.locator("math").waitFor({state:"attached"});await shot("07   Send the advisor one offline HTML file");
  const passage=page.locator('#review-common article .passage p').first();
  await passage.evaluate(el=>{const range=new Range();range.selectNodeContents(el);getSelection().removeAllRanges();getSelection().addRange(range);document.dispatchEvent(new Event("selectionchange"))});
  await page.getByLabel("Comment",{exact:true}).fill("Keep the distinction between published values and an independent rerun.");
  await shot("08   Attach a comment to the selected passage");await page.locator("#add").click();
  const download=page.waitForEvent("download");await page.locator("#download").click();
  const json=join(root,"comments.json");await(await download).saveAs(json);run("feedback","import",json);
  await page.goto(origin);await page.getByRole("button",{name:"common",exact:true}).click();await page.locator("#comments .feedback-note").first().waitFor();await shot("09   Import the comment back into the author's desk");
  run("redteam","prepare");
  const packet=JSON.parse(await readFile(join(root,"redteam-ac.json"),"utf8"));
  await shot("10   Prepare an independent read, not an automatic verdict","$ rebuttal redteam prepare\n\nredteam-ac.json\n\nPacket fields:\n"+Object.keys(packet).join("  ·  ")+"\n\nNo model invoked. Nothing submitted.");
  execFileSync("python3",["-c",`from PIL import Image
import pathlib,sys
frames=[Image.open(p).convert("RGB") for p in sorted(pathlib.Path(sys.argv[1]).glob("*.png"))]
ticks,rest=divmod(4000,len(frames))
frames[0].save(sys.argv[2],save_all=True,append_images=frames[1:],duration=[10*(ticks+(i<rest)) for i in range(len(frames))],loop=0,optimize=True)`,frames,dest]);
  console.log(i+" recorded UI states, 40 seconds: "+dest);
} finally {
  if(browser) await browser.close(); if(service){service.kill();await closed}
  await rm(root,{recursive:true,force:true});
}
