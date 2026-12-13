import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtemp,readFile,writeFile,mkdir,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {cleanup,prepareContext,runCommand,saveFailure,stopProcess,waitForInspector} from "./support.mjs";

export async function verifyInspector(browser,shots){
  const root=await mkdtemp(join(tmpdir(),"rf-v03-"));
  const bin=process.env.REBUTTAL_BIN||fileURLToPath(new URL("../../.venv/bin/rebuttal",import.meta.url));
  const demo=fileURLToPath(new URL("../../examples/lightweight_workspace_demo/run.py",import.meta.url));
  let proc,ctx,failure,stdout="",stderr="";
  const errors=[];
  const cli=(...args)=>runCommand(bin,["--project-dir",root,...args]);
  try{
    ctx=await browser.newContext({viewport:{width:1280,height:820}});
    await prepareContext(ctx);
    const page=await ctx.newPage();
    runCommand(join(bin,"..","python"),[demo,"--output",root]);
    const tex=String.raw`\mathcal{L}(\theta)`;
    const paragraph="The loss is $ "+tex+" $.", block="$$\n\\frac{1}{2}\n$$";
    const draft=paragraph+"\n\n"+block+"\n\nLiteral: `$x$`. Unsupported: $\\unknowncommand$.";
    const mathCall={jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"save_draft",arguments:{target:"common",template_text:draft}}};
    const fixture=fileURLToPath(new URL("./inspector_fixture.py",import.meta.url));
    proc=spawn(join(bin,"..","python"),["-I",fixture,root],{stdio:["ignore","pipe","pipe"]});
    proc.stdout.on("data",chunk=>{stdout=(stdout+chunk).slice(-64_000)});
    proc.stderr.on("data",chunk=>{stderr=(stderr+chunk).slice(-64_000)});
    const origin=await waitForInspector(proc);
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(origin);await page.getByRole("heading",{name:"Response to R1"}).waitFor();
    assert.equal(await page.locator("#response table tbody tr").count(),2);
    assert.match(await page.locator("#bindings button").getAttribute("title"),/retrieval.csv/);
    await page.locator(".live-number").first().click();
    assert.match(await page.locator("#detail-content").innerText(),/retrieval.csv/);
    await page.locator("#close-detail").click();
    if(shots){
      await mkdir(shots,{recursive:true});
      await select("#response > p");
      await page.locator("#instruction").fill("Give the accuracy gap in percentage points.");
      await page.screenshot({path:join(shots,"response-desk.png")});
      await page.setViewportSize({width:375,height:812});
      await page.locator('section[aria-label="Feedback"]').screenshot({path:join(shots,"response-note.png")});
      await page.setViewportSize({width:1280,height:820});
      await page.locator("#instruction").clear();
      await page.reload();
      await page.getByRole("heading",{name:"Response to R1"}).waitFor();
    }
    const rerun=async value=>{
      await writeFile(join(root,"retrieval.csv"),"condition,accuracy\nbaseline,72.6\nretrieval,"+value+"\n");
      cli("metric","sync");
      await page.locator("#reload").click();
      await page.locator(".live-number").filter({hasText:String(value)}).first().waitFor();
    };
    await rerun(70);
    await page.getByText("2 blocking checks").waitFor();
    assert(await page.locator("#copy").isDisabled());
    if(shots){
      await page.screenshot({path:join(shots,"review-desk.png")});
      await page.setViewportSize({width:375,height:812});
      await page.locator(".paper").screenshot({path:join(shots,"review-reply.png")});
      await page.setViewportSize({width:1280,height:820});
    }
    await page.locator("#history").click();
    await page.locator("#details .removed").first().waitFor();
    assert.match(await page.locator("#details .diff").innerText(),/78.4/);
    if(shots){
      await page.screenshot({path:join(shots,"version-history.png")});
      await page.setViewportSize({width:375,height:1600});
      await page.locator("#details").screenshot({path:join(shots,"version-diff.png")});
      await page.setViewportSize({width:1280,height:820});
    }
    await page.locator("#close-detail").click();
    await page.locator("#edit").click();
    const template=await page.locator("#template").inputValue();
    await page.locator("#template").fill(template+"\n\nRetrieval trailed the baseline.");
    await page.locator("#compare").click();
    await page.locator("#preview .added").first().waitFor();
    await page.locator("#save").click();
    await page.getByText(/Review changed evidence/).waitFor();
    await page.locator("#reviewed").check();
    await page.locator("#save").click();
    await page.locator("#response").getByText("Retrieval trailed the baseline.").waitFor();
    assert(await page.locator("#copy").isEnabled());
    await page.getByText("1 blocking check").click();
    await page.locator("#details button.issue").click();
    await page.getByRole("heading",{name:"Response to R3"}).waitFor();
    await page.locator("#edit").click();
    await page.locator("#reviewed").check();
    await page.locator("#save").click();
    await page.getByText("0 blocking checks").waitFor();
    await page.getByRole("button",{name:"R1",exact:true}).click();
    // Add a real, target-specific error. R3 must still be copyable on refresh.
    const call={jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"save_draft",arguments:{target:"R1",template_text:"TODO"}}};
    const saved=runCommand(bin,["--project-dir",root,"mcp","serve"],{input:JSON.stringify(call)+"\n",encoding:"utf8"});
    assert.equal(JSON.parse(saved).result.isError,false);
    await page.getByRole("button",{name:"Refresh workspace"}).click();
    await page.waitForFunction(()=>document.getElementById("copy").disabled);
    await page.getByRole("button",{name:"R3",exact:true}).click();
    await page.getByRole("heading",{name:"Response to R3"}).waitFor();
    assert(await page.locator("#copy").isEnabled());
    await ctx.grantPermissions(["clipboard-read","clipboard-write"],{origin});
    await page.locator("#copy").click();
    await page.getByText("Response copied.").waitFor();
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Matched retrieval ablation/);
    if(shots){await mkdir(shots,{recursive:true});await page.screenshot({path:join(shots,"v03-desk.png")})}
    async function select(selector){
      await page.locator(selector).first().evaluate(node=>{const r=document.createRange();r.selectNodeContents(node);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event("selectionchange"))});
    }
    await select("#response p");await page.keyboard.press("Control+l");
    assert(await page.locator("#instruction").evaluate(n=>document.activeElement===n));
    await page.getByLabel("Revision request").fill("Shorten this comparison.");
    await page.getByRole("button",{name:"Queue feedback"}).click();
    await page.getByText("Author: Shorten this comparison.").waitFor();
    assert.equal(JSON.parse(await readFile(join(root,".rebuttal/feedback/queue.json"))).length,1);
    assert.match(await page.locator(".live-number").first().getAttribute("title"),/retrieval.csv/);
    await page.setViewportSize({width:375,height:812});
    await page.evaluate(async()=>{getSelection().removeAllRanges();scrollTo(0,0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const panels=await page.locator(".desk>section").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
    assert(panels[0].bottom<=panels[1].top+1 && panels[1].bottom<=panels[2].top+1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(shots){await page.screenshot({path:join(shots,"v03-mobile.png")});await page.locator('section[aria-label="Feedback"]').scrollIntoViewIfNeeded();await page.screenshot({path:join(shots,"v03-mobile-feedback.png")})}
    const network=[];
    const mathReply=JSON.parse(runCommand(bin,["--project-dir",root,"mcp","serve"],{input:JSON.stringify(mathCall)+"\n",encoding:"utf8"}));
    assert.equal(mathReply.result.isError,false,JSON.stringify(mathReply));
    await writeFile(join(root,"followup.md"),"Please explain $"+tex+"$.");
    cli("review","add-followup","R3","followup.md");
    cli("share");
    await page.getByRole("button",{name:"Refresh workspace"}).click();
    await page.locator("#issues blockquote math").first().waitFor();
    page.on("request",r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
    const checkMath=async selector=>{
      const area=page.locator(selector);
      assert(await area.locator('[data-mode="inline"] math').first().isVisible());
      assert(await area.locator('[data-mode="block"] math mfrac').isVisible());
      assert.equal(await area.locator("code").innerText(),"$x$");
      assert.equal(await area.locator(".math-error").innerText(),"\\unknowncommand");
    };
    assert(await page.locator("#issues blockquote math").first().isVisible());
    await page.getByRole("button",{name:"common",exact:true}).click();
    await checkMath("#response");
    for(const [selector,expected] of [["#response p",paragraph],['#response [data-mode="block"] mfrac',block]]) {
      await select(selector);
      await page.getByLabel("Revision request").fill("Revise this equation.");
      await page.getByRole("button",{name:"Propose edit"}).click();
      await page.locator("#proposal .removed").waitFor();
      assert.equal(await page.locator("#proposal .removed").textContent(),expected);
      const accepted=page.waitForResponse(origin+"/api/accept");
      await page.getByRole("button",{name:"Accept edit"}).click();
      assert((await accepted).ok());
      await page.getByText("Edit accepted.").waitFor();
    }
    assert.equal(await readFile(join(root,".rebuttal/drafts/common.rendered.md"),"utf8"),draft.replace("The loss","Our loss").replace("{2}","{3}"));
    await select("#response .rf-math math mi");
    assert.equal(await page.locator("#selection").innerText(),tex);
    await page.getByLabel("Revision request").fill("Define the loss.");
    await page.getByRole("button",{name:"Queue feedback"}).click();
    await page.getByText("Author: Define the loss.").waitFor();
    assert(network.every(u=>new URL(u).origin===origin));
    network.length=0;
    await page.goto(pathToFileURL(join(root,"rebuttal-share","review-pack.html")).href);
    await checkMath('section[data-target="common"] article');
    await select('section[data-target="common"] article .rf-math math mi');
    assert.equal(await page.locator("#quote").innerText(),tex);
    await page.getByLabel("Comment",{exact:true}).fill("Check the loss definition.");
    await page.getByRole("button",{name:"Add comment",exact:true}).click();
    await select('section[data-target="R1"] article p');
    await page.getByLabel("Comment",{exact:true}).fill("Check the matched settings.");
    await page.getByRole("button",{name:"Add comment",exact:true}).click();
    const download=page.waitForEvent("download");
    await page.getByRole("button",{name:"Export comments JSON"}).click();
    const file=join(root,"advisor-comments.json");await(await download).saveAs(file);
    cli("feedback","import",file);
    const imported=JSON.parse(cli("feedback","list","--check-anchors"));
    const formulaNote=imported.comments.find(c=>c.instruction==="Check the loss definition.");
    assert.equal(formulaNote.selected_text,tex);
    assert.equal(imported.anchors[formulaNote.comment_id],"present");
    assert(JSON.parse(cli("feedback","list")).comments.some(c=>c.instruction==="Check the matched settings."&&c.target==="R1"));
    assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
    await stopProcess(proc);
    const fresh=join(root,"first-run");
    await mkdir(fresh);
    await writeFile(join(fresh,"reviews.md"),"# R1\nWhich split did you use?\n");
    runCommand(bin,["--project-dir",fresh,"init","reviews.md"]);
    proc=spawn(bin,["--project-dir",fresh,"ui"],{stdio:["ignore","pipe","pipe"]});
    const local=await waitForInspector(proc);
    await ctx.grantPermissions(["clipboard-read","clipboard-write"],{origin:local});
    await page.goto(local);
    await page.locator("#write").waitFor();
    assert(await page.locator("#suggest").isHidden());
    await page.locator("#prompt").click();
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Use RebuttalFlow/);
    await page.locator("#write").click();
    await page.locator("#template").fill("We used the test split.");
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.locator("#save").click();
    await page.getByText("We used the test split.").waitFor();
    assert.deepEqual(errors,[]);
    console.log("v0.3 inspector: desktop/mobile, live table, selection queue and offline HTML annotation round trip passed.");
  }catch(error){
    failure=error;
    await saveFailure(ctx?[ctx]:[],error,"inspector",{errors,stdout,stderr,commandStderr:error.stderr?.toString()});
    throw error;
  }finally{
    await cleanup([()=>stopProcess(proc),()=>ctx?.close(),()=>rm(root,{recursive:true,force:true})],failure);
  }
}
