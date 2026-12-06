/* Copyright (c) 2026 Phosphoros Research and contributors.
 * SPDX-License-Identifier: MPL-2.0 */
/* Actual unpacked-extension reloads in a disposable Chromium profile. All
 * fixture-page requests are intercepted; no live chats or user profile. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),assert=require("node:assert/strict");
const {spawn}=require("node:child_process"),{once}=require("node:events"),{WebSocket}=require("ws");
const {createHelper} = require("../helper/server.js");
const {init, reloadExtension} = require("../helper/cli.js");
const net = require("node:net");
async function freePort() {
  const listener = net.createServer().listen(0,"127.0.0.1");
  await once(listener,"listening");
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  return port;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"threadlamp-attach-browser-")),root=path.resolve(__dirname,"..");
  let browser,cdp,helper;
  try {
    const extension=path.join(dir,"extension");fs.mkdirSync(extension);
    // Use exactly the release files, without copying private local state.
    for(const file of JSON.parse(fs.readFileSync(path.join(root,"release-files.json"))).extension){
      fs.mkdirSync(path.dirname(path.join(extension,file)),{recursive:true});fs.copyFileSync(path.join(root,file),path.join(extension,file));
    }
    // Pre-grant loopback in the disposable manifest, equivalent to accepting the pairing prompt.
    const manifestPath = path.join(extension,"manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath));
    manifest.host_permissions.push("http://127.0.0.1/*");
    fs.writeFileSync(manifestPath,JSON.stringify(manifest));
    const privateDir = path.join(dir,"helper");
    init(privateDir,"127.0.0.1",await freePort(),await freePort());
    const config = JSON.parse(fs.readFileSync(path.join(privateDir,"config.json")));
    helper = createHelper(config,{key:fs.readFileSync(path.join(privateDir,"server-key.pem")),cert:fs.readFileSync(path.join(privateDir,"server-cert.pem"))});
    await helper.start();
    const profile=path.join(dir,"profile");
    fs.mkdirSync(path.join(profile,"Default"),{recursive:true});
    fs.writeFileSync(path.join(profile,"Default","Preferences"),JSON.stringify({extensions:{ui:{developer_mode:true}}}));
    let counter=0;const pending=new Map();const contexts=new Map();
    const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++counter;pending.set(id,{resolve,reject});cdp.send(JSON.stringify({id,method,params,sessionId}));});
    const html=`<!doctype html><title>Isolated reattach fixture</title><main><article data-message-author-role="user" data-message-id="00000000-0000-4000-8000-000000000001">Fixture request</article><article data-message-author-role="assistant">Working</article><textarea id="prompt-textarea"></textarea><button data-testid="send-button">Send</button><button data-testid="stop-button">Stop generating</button></main><script>window.fixtureTicks=0;window.fixtureSends=0;setInterval(()=>window.fixtureTicks++,100);document.querySelector('[data-testid="send-button"]').onclick=()=>window.fixtureSends++;</script>`;
    async function launchFixtureBrowser() {
      browser=spawn("chromium",["--headless","--no-sandbox","--disable-gpu","--disable-background-networking","--host-resolver-rules=MAP chatgpt.com ~NOTFOUND","--no-first-run","--no-default-browser-check",`--load-extension=${extension}`,`--disable-extensions-except=${extension}`,"--remote-debugging-port=0",`--user-data-dir=${profile}`,"about:blank"],{stdio:"ignore"});
      let endpoint;for(let i=0;i<100;i++){try{endpoint=fs.readFileSync(path.join(profile,"DevToolsActivePort"),"utf8").trim().split("\n");break;}catch{await sleep(100);}}
      assert.ok(endpoint,"fixture browser started");
      cdp=new WebSocket(`ws://127.0.0.1:${endpoint[0]}${endpoint[1]}`);await once(cdp,"open");
      cdp.on("message",bytes=>{const m=JSON.parse(bytes);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);}
        if(m.method==="Runtime.executionContextCreated") contexts.set(m.params.context.id,m.params.context);
        if(m.method==="Fetch.requestPaused") void call("Fetch.fulfillRequest",{requestId:m.params.requestId,responseCode:200,responseHeaders:[{name:"Content-Type",value:"text/html"}],body:Buffer.from(html).toString("base64")},m.sessionId).catch(()=>{});
      });
    }
    await launchFixtureBrowser();
    async function evaluate(session,expression){const r=await call("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true},session);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
    async function waitFor(fn,label,timeoutMs=15000){for(let i=0;i<timeoutMs/100;i++){try{const r=await fn();if(r)return r;}catch{}await sleep(100);}throw Error("Timed out: "+label);}
    async function worker(){const t=await waitFor(async()=> (await call("Target.getTargets")).targetInfos.find(t=>t.type==="service_worker"&&t.url.endsWith("/service-worker.js")),"extension worker");const {sessionId}=await call("Target.attachToTarget",{targetId:t.targetId,flatten:true});return {sessionId,id:new URL(t.url).hostname,targetId:t.targetId};}
    let w=await worker();
    const {targetId}=await call("Target.createTarget",{url:"about:blank"});const {sessionId:page}=await call("Target.attachToTarget",{targetId,flatten:true});
    await call("Runtime.enable",{},page);await call("Page.enable",{},page);await call("Fetch.enable",{patterns:[{urlPattern:"*"}]},page);
    const savedUrl="https://chatgpt.com/g/g-p-00000000000000000000000000000001-fixture/c/00000000-0000-4000-8000-000000000002";
    const landing=process.argv.includes("--landing");
    const url=landing ? savedUrl.replace(/\/c\/[^/]+$/,"/project") : savedUrl;
    await call("Page.navigate",{url},page);
    const tabId=await waitFor(()=>evaluate(w.sessionId,`chrome.tabs.query({url:${JSON.stringify(url)}}).then(t=>t[0]?.id)`),"fixture tab");
    const send=r=>evaluate(w.sessionId,`chrome.tabs.sendMessage(${tabId},${JSON.stringify(r)},{frameId:0})`);
    await waitFor(()=>send({type:"AT_PING"}),"content loaded");
    const idleCycle=process.argv.includes("--idle-cycle");
    const disableDuringCycle = idleCycle && process.argv.includes("--disable-during-cycle");
    const joinedResume = process.argv.includes("--joined-resume");
    const qualifiedResume = joinedResume || process.argv.includes("--qualified-resume");
    const standardStart=idleCycle || qualifiedResume || process.argv.includes("--standard-start");
    if (process.argv.includes("--automatic") || standardStart) {
      await evaluate(page, `(() => {
        document.querySelector('[data-testid=stop-button]').remove();
        const composer=document.querySelector("textarea"), send=document.querySelector('[data-testid=send-button]');
        const form=document.createElement("form"); composer.before(form); form.append(composer,send);
        const trigger=document.createElement("button"); trigger.type="button"; form.append(trigger);
        trigger.setAttribute("aria-label","Select ChatGPT model");trigger.setAttribute("aria-haspopup","menu");
        trigger.setAttribute("aria-expanded","false");trigger.setAttribute("aria-controls","picker");
        const qualified=${process.argv.includes("--qualified-instant")};
        const four=${process.argv.includes("--four-position")};
        let index=qualified ? 0 : 2;
        const labels=["Instant","Medium","High","Extra High","Pro"];
        const triggerLabel=()=> (qualified || four ? "6.2 " : "")+labels[index];
        trigger.textContent=triggerLabel();window.sentModes=[];window.sentTexts=[];
        window.pickerOpens=0;
        trigger.onclick=()=>{
          window.pickerOpens++;
          const menu=document.createElement("div");menu.id="picker";menu.setAttribute("role","menu");
          const native=${process.argv.includes("--native-range")};
          const slider=document.createElement(native?"input":"button");slider.type=native?"range":"button";
          if(!native) slider.setAttribute("role","slider");
          slider.setAttribute(native?"min":"aria-valuemin","0");slider.setAttribute(native?"max":"aria-valuemax",four?"3":"4");
          const label=document.createElement("div");label.setAttribute("role",four?"menuitem":"status");if(four)label.setAttribute("aria-label","Select model");menu.append(slider,label);form.after(menu);
          trigger.setAttribute("aria-expanded","true");trigger.textContent="Thinking effort";
          function show(){if(native)slider.value=index;else slider.setAttribute("aria-valuenow",index);label.textContent=four?triggerLabel():labels[index]+", "+(index+1)+" of 5."}
          show();slider.textContent="Effort";slider.oninput=()=>{if(native){index=Number(slider.value);show()}};
          slider.onkeydown=e=>{if(e.key==="ArrowRight" || e.key==="ArrowLeft"){
            e.preventDefault();index+=e.key==="ArrowRight"?1:-1;show();slider.setAttribute("aria-valuenow",index+0.15);
            setTimeout(show,120);
          }};
          menu.onkeydown=e=>{if(e.key==="Escape"){menu.remove();trigger.setAttribute("aria-expanded","false");trigger.textContent=triggerLabel()}};
        };
        if (${process.argv.includes("--open-picker")}) trigger.click();
        const turn=(role,text)=>{const a=document.createElement("article");a.setAttribute("data-message-author-role",role);a.setAttribute("data-message-id",crypto.randomUUID());a.textContent=text;form.before(a)};
        send.type="button";send.onclick=()=>{window.sentModes.push(index);window.sentTexts.push(composer.value);turn("user",composer.value);composer.value="";
          if (${landing} && window.sentModes.length===1) history.replaceState(null,"",${JSON.stringify(savedUrl)});
          const controls=${qualifiedResume} ? ["USER_INPUT"] : ${idleCycle} ? ["IDLE","IDLE"] : ["CONTINUE:MEDIUM","CONTINUE:HIGH","CONTINUE","CONTINUE","USER_INPUT"];
          const flag=${process.argv.includes("--manual-takeover") || process.argv.includes("--reload-countdown")} && window.sentModes.length===2 ? "USER_INPUT" : controls[window.sentModes.length-1];
          const reply=()=>turn("assistant","Fixture complete.\\n[[LOGIC:SUMMARY: Test step complete.]]\\n[[LOGIC:"+flag+"]]");
          if (${disableDuringCycle} && window.sentTexts.length===1) window.finishFirstTurn=reply; else setTimeout(reply,200);
        };
      })()`);
      const t=await call("Target.createTarget",{url:"chrome-extension://"+w.id+"/dashboard.html"});
      const panel=(await call("Target.attachToTarget",{targetId:t.targetId,flatten:true})).sessionId;
      const ui=expr=>evaluate(panel,expr);
      await waitFor(()=>ui("document.getElementById('adaptive-state').textContent.includes('no adaptive session')"),"initial state");
      const heartbeat=req=>ui("chrome.runtime.sendMessage("+JSON.stringify({...req,tabId})+")");
      if (idleCycle && !landing) {
        assert.equal((await heartbeat({type:"HB_SAVE",configuration:{kind:"interval",intervalMinutes:17,timeZone:"UTC",
          prompt:"Fixture heartbeat",message:"Continue",limit:10,rolloverEnabled:false}})).ok,true);
        assert.equal((await heartbeat({type:"HB_CONTROL",action:"disable"})).ok,true);
      }
      if (!standardStart) {
        await ui("document.querySelector('#tab-adaptive').click();document.querySelector('#adaptive-enabled').click();document.querySelector('[data-adaptive=settings]').click()");
        await waitFor(()=>ui("!document.querySelector('[data-adaptive=automatic]').hidden && !document.querySelector('[data-adaptive=automatic]').disabled"),"automatic enrollment available");
        await ui("document.querySelector('[data-adaptive=automatic]').click()");
        await waitFor(()=>ui("!document.querySelector('#adaptive-run').hidden && !document.querySelector('#adaptive-run [data-action=start_logic]').disabled"),"automatic enrollment saved");
        const snap=await send({type:"DB_SNAPSHOT"});
        const queued=await send({type:"DB_EXECUTE",action:"queue_append",commandId:"automatic-queue",target:{instanceId:snap.instanceId,url:snap.url,revision:snap.revision},payload:{text:"Check fixture once"}});
        assert.equal(queued.ok,true);
        await ui("document.getElementById('refresh').click()");
        await waitFor(()=>ui("document.getElementById('queue-pending').textContent.includes('Check fixture once')"),"queued before automatic run");
      }
      const fault=process.argv.find(arg=>arg.startsWith("--picker-fault="))?.split("=")[1];
      if (fault==="qualified-change") {
        await evaluate(page,`document.querySelector("textarea").addEventListener("input",()=>{
          document.querySelector("[aria-controls=picker]").textContent="6.2 High";
        },{once:true})`);
      } else if (fault) {
        await evaluate(page,`document.querySelector("[aria-controls=picker]").addEventListener("click",()=>{
          const slider=document.querySelector("[role=slider]");
          if (${JSON.stringify(fault)}==="unconfirmed") slider.onkeydown=()=>{};
          if (${JSON.stringify(fault)}==="response") document.querySelector("[data-message-author-role=assistant]").textContent="[[LOGIC:USER_INPUT]]";
        })`);
      }
      const pickerWait = process.argv.includes("--picker-wait") || process.argv.includes("--picker-wait-edit");
      const expiry = process.argv.find(arg=>arg.startsWith("--picker-expiry="))?.split("=")[1];
      if (expiry) {
        assert.ok(["close","changed","draft","before-send"].includes(expiry));
        // Simulate a throttled extension waking past its lease deadline. Queue
        // another real Web Lock owner before the pending observation resumes.
        await evaluate(w.sessionId,`chrome.scripting.executeScript({target:{tabId:${tabId}},args:[${JSON.stringify(expiry)}],func:scenario=>{
          if (scenario==="close") {
            const schedule=setTimeout;
            window.setTimeout=(callback,ms,...args)=>schedule(callback,
              ms===80 && document.documentElement.hasAttribute("data-expired") ? 26000 : ms,...args);
          } else {
            const now=Date.now;
            Date.now=()=>now()+(document.documentElement.hasAttribute("data-expired") ? 30000 : 0);
          }
        }})`);
        await evaluate(page,`(() => {
          const expire=()=>{
            document.documentElement.setAttribute("data-expired","");
            navigator.locks.request("threadlamp-thinking-effort",()=>new Promise(resolve=>{window.releasePeer=resolve}));
          };
          if (${JSON.stringify(expiry)}==="before-send") document.querySelector("textarea").addEventListener("input",expire,{once:true});
          else document.addEventListener("keydown",function close(e){
            if (e.key!=="Escape") return;
            if (${JSON.stringify(expiry)}==="close") {
              if (window.sentTexts.length!==1) return;
              // Let the picker settle while the extension's observation sleeps.
              e.stopPropagation();
              const menu=e.target;
              setTimeout(()=>menu.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true})),120);
            }
            document.removeEventListener("keydown",close,true);
            expire();
          },true);
        })()`);
      }
      if (pickerWait) {
        await evaluate(page,`new Promise(held => {
          navigator.locks.request("threadlamp-thinking-effort", () => new Promise(release => {
            window.releasePicker = release;
            held(true);
          }));
        })`);
      }
      const startAt=Date.now();
      if (qualifiedResume) {
        const ending = joinedResume ? "[[LOGIC:SUMMARY: Ready for the next step.]][[LOGIC:CONTINUE:INSTANT]]" : "[[LOGIC:CONTINUE:MEDIUM]]";
        if (joinedResume) {
          await evaluate(page,`(() => {
            const reply = document.querySelector("[data-message-author-role=assistant]");
            const body = document.createElement("p"), footer = document.createElement("p");
            body.textContent = "First reply complete.";
            footer.textContent = ${JSON.stringify(ending)};
            reply.replaceChildren(body, footer);
          })()`);
        } else {
          await evaluate(page,`document.querySelector("[data-message-author-role=assistant]").textContent=${JSON.stringify("First reply complete.\n" + ending)}`);
        }
        const status = await send({type:"RESUME_LOGIC",message:"Continue",limit:10});
        assert.equal(status.running,true);
        const settled = await waitFor(async () => {
          const snap = await send({type:"DB_SNAPSHOT"});
          return (snap.error || snap.logicPhase === "waiting_user") && snap;
        }, "first resumed follow-up", 80000);
        assert.equal(settled.error,false,settled.detail);
        assert.deepEqual(await evaluate(page,"window.sentModes"),[joinedResume ? 0 : 1]);
        const [followup] = await evaluate(page,"window.sentTexts");
        assert.match(followup,/^Continue\b/);
        assert.doesNotMatch(followup,/Threadlamp|automat|extension|heartbeat/i);
        assert.match(followup, joinedResume ? /Confirmed Instant effort/ : /Confirmed Medium effort/);
        assert.equal((await evaluate(w.sessionId,"AdaptiveWorker.read()")).sessions.filter(s=>s.automatic && s.tabId===tabId).length,1);
        console.log("Resume selected the requested effort for the existing reply, sent one follow-up, and held at USER_INPUT."); return;
      }
      if (standardStart && process.argv.includes("--dashboard-start")) await ui("document.querySelector('#run-form [data-action=start_logic]').click()");
      else if (standardStart) {
        const started=await send({type:"START_LOGIC",message:"Continue",limit:10});
        assert.equal(started.running,true,JSON.stringify(started));
      } else await ui("document.querySelector('#adaptive-run [data-action=start_logic]').click()");
      if (expiry) {
        const followup = expiry==="close";
        if (followup) {
          await waitFor(()=>evaluate(page,"window.sentTexts.length===1"),"startup before delayed follow-up",80000);
          const snap=await send({type:"DB_SNAPSHOT"});
          const queued=await send({type:"DB_EXECUTE",action:"queue_append",commandId:"during-picker-cycle",target:{
            instanceId:snap.instanceId,url:snap.url,revision:snap.revision},payload:{text:"After picker expiry"}});
          assert.equal(queued.ok,true);
        }
        await waitFor(()=>evaluate(page,"!!window.releasePeer"),"competing owner acquired expired lease",100000);
        await waitFor(async()=>(await send({type:"DB_SNAPSHOT"})).detail.includes("will continue automatically"),"expired selection waiting for lock");
        assert.equal(await evaluate(page,"window.sentTexts.length"),followup ? 1 : 0);
        if (expiry==="changed") await evaluate(page,"document.querySelector('[aria-controls=picker]').textContent='High'");
        if (expiry==="draft") await evaluate(page,"document.querySelector('textarea').value='My unsent draft'");
        await evaluate(page,"window.releasePeer()");
        if (expiry==="changed" || expiry==="draft") {
          const stopped=await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return !s.running && s;},"changed context stopped");
          assert.match(stopped.detail,expiry==="changed" ? /closed picker did not confirm/ : /edited or sent a message/);
          assert.equal(stopped.error,expiry==="changed");
          assert.equal(await evaluate(page,"window.sentTexts.length"),0);
          if (expiry==="draft") assert.equal(await evaluate(page,"document.querySelector('textarea').value"),"My unsent draft");
        } else {
          await waitFor(()=>evaluate(page,"window.sentTexts.length==="+(followup ? 2 : 1)),"pending send after expiry");
          assert.deepEqual(await evaluate(page,"window.sentModes"),followup ? [0,1] : [0]);
          assert.equal(await evaluate(page,"window.pickerOpens"),followup ? 2 : 1);
          if (followup) assert.match(await evaluate(page,"window.sentTexts[1]"),/After picker expiry/);
        }
        console.log("Picker expiry verified: "+expiry);return;
      }
      if (pickerWait) {
        await waitFor(async () => (await send({type:"DB_SNAPSHOT"})).detail.includes("will continue automatically"),"waiting for effort picker",80000);
        await sleep(9000);
        const waiting = await send({type:"DB_SNAPSHOT"});
        assert.ok(waiting.running && !waiting.error);
        assert.equal(await evaluate(page,"window.sentTexts.length"),0);
        if (process.argv.includes("--picker-wait-edit")) {
          await evaluate(page,"document.querySelector('textarea').focus()");
          await call("Input.insertText",{text:"My unsent draft"},page);
          await waitFor(async () => !(await send({type:"DB_SNAPSHOT"})).running,"manual draft cancelled startup");
          await evaluate(page,"window.releasePicker()");
          assert.equal(await evaluate(page,"document.querySelector('textarea').value"),"My unsent draft");
          assert.equal(await evaluate(page,"window.sentTexts.length"),0);
        } else {
          await evaluate(page,"window.releasePicker()");
          await waitFor(()=>evaluate(page,"window.sentTexts.length > 0"),"automatic send after release");
          const texts=await evaluate(page,"window.sentTexts");
          assert.equal(texts.length,1);
          assert.match(texts[0],/Start Logic Mode/);
        }
        console.log("Picker contention verified beyond the previous timeout.");return;
      }
      if (process.argv.includes("--reload-countdown")) {
        await waitFor(()=>evaluate(page,"window.sentTexts.length===1"),"startup sent",80000);
        const before=await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return s.sendCountdown && s;},"follow-up countdown");
        const queued=await send({type:"DB_EXECUTE",action:"queue_append",commandId:"during-countdown",target:{
          instanceId:before.instanceId,url:before.url,revision:before.revision},payload:{text:"After update fixture"}});
        assert.equal(queued.ok,true);
        const saved=await evaluate(w.sessionId,`chrome.storage.local.get('logicUpdateCheckpoints').then(v=>v.logicUpdateCheckpoints?.[${tabId}]?.settings)`);
        assert.equal(saved?.active,true,"countdown has a resumable checkpoint");
        const oldWorker=w.targetId;
        await evaluate(w.sessionId,"setTimeout(()=>chrome.runtime.reload(),50);true");
        await waitFor(async()=>{w=await worker();return w.targetId!==oldWorker;},"reloaded worker");
        await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return s.instanceId!==before.instanceId && s.running && s.sendCountdown;},"automatic resume in new controller",30000);
        await waitFor(async()=> (await send({type:"DB_SNAPSHOT"})).logicPhase==="waiting_user","follow-up reached USER_INPUT",80000);
        const texts=await evaluate(page,"window.sentTexts");
        assert.equal(texts.length,2);
        assert.match(texts[0],/Start Logic Mode/);
        assert.match(texts[1],/After update fixture/);
        assert.doesNotMatch(texts[1],/Start Logic Mode/);
        console.log("Real extension reload during countdown resumed and sent exactly one queued follow-up.");return;
      }
      if (process.argv.includes("--manual-takeover")) {
        await waitFor(()=>evaluate(page,"window.sentTexts.length===1"),"startup sent",80000);
        await waitFor(async()=> (await send({type:"DB_SNAPSHOT"})).sendCountdown,"continuation countdown");
        await evaluate(page,"document.querySelector('textarea').focus()");
        await call("Input.insertText",{text:"My manual reply"},page);
        await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return !s.sendCountdown && !s.error && s.logicPhase==="waiting_user";},"typing cancelled pending send",3000);
        assert.equal(await evaluate(page,"document.querySelector('textarea').value"),"My manual reply");
        await evaluate(page,"document.querySelector('[data-testid=send-button]').click()");
        await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return !s.error && s.logicPhase==="waiting_user" && s.detail.includes("Logic Mode paused");},"manual reply reached USER_INPUT");
        assert.equal((await send({type:"DB_SNAPSHOT"})).count,0);
        assert.deepEqual(await evaluate(page,"window.sentTexts.slice(1)"),["My manual reply"]);
        console.log("Typing cancelled the countdown and the manual reply reached USER_INPUT.");return;
      }
      if (idleCycle && !disableDuringCycle) {
        const detail = "document.getElementById('chatgpt-continue-loop-status').shadowRoot.querySelector('.detail').textContent";
        const left = () => evaluate(page, detail).then(text => {
          const match = /^Sending in (\d+):(\d{2})/.exec(text);
          return match && Number(match[1]) * 60 + Number(match[2]);
        });
        const initial = await waitFor(left,"visible send countdown");
        await waitFor(async () => { const next = await left(); return next > 0 && next < initial; }, "send countdown ticking");
        assert.equal(await evaluate(page,"window.sentTexts.length"),0);
        const schedule=await waitFor(async()=>{
          const {schedule}=await heartbeat({type:"HB_GET"});
          return schedule?.phase==="sleeping" && schedule.nextRunAt && schedule;
        },"heartbeat scheduled by first IDLE",80000);
        assert.ok(Date.now()-startAt>=15000,"startup observed the minimum send delay");
        if (process.argv.includes("--qualified-instant")) assert.equal(await evaluate(page,"window.pickerOpens"),0);
        assert.equal(schedule.intervalMinutes,landing ? 60 : 17);
        const remaining=schedule.nextRunAt-Date.now();
        assert.ok(remaining > (schedule.intervalMinutes-1)*60000 && remaining <= schedule.intervalMinutes*60000);
        const timer="document.getElementById('chatgpt-continue-loop-status').shadowRoot.querySelector('.timer')";
        const first=await waitFor(()=>evaluate(page,`!${timer}.hidden && ${timer}.textContent`),"visible heartbeat countdown");
        await waitFor(()=>evaluate(page,`!${timer}.hidden && ${timer}.textContent !== ${JSON.stringify(first)}`),"heartbeat countdown ticking");
        assert.equal(await evaluate(page,"window.sentTexts.length"),1);
        assert.match(await evaluate(page,"window.sentTexts[0]"),/Start Logic Mode/);
        console.log("First IDLE started the "+schedule.intervalMinutes+"-minute heartbeat countdown with one startup send.");return;
      }
      if (disableDuringCycle) {
        await waitFor(()=>evaluate(page,"!!window.finishFirstTurn"),"startup sent",80000);
        assert.equal((await heartbeat({type:"HB_CONTROL",action:"disable"})).ok,true);
        await evaluate(page,"window.finishFirstTurn()");
        const parked=()=>waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return s.capabilities.next_cycle && s;},"parked on IDLE");
        const initial=await parked();
        assert.equal(initial.count,0);assert.equal(initial.error,false);
        await sleep(1600);
        assert.equal(await evaluate(page,"window.sentTexts.length"),1,"first IDLE waits without sending");
        assert.match(await evaluate(page,"window.sentTexts[0]"),/Start Logic Mode/);
        await evaluate(page,"document.getElementById('chatgpt-continue-loop-status').shadowRoot.querySelector('.pause').click()");
        await waitFor(()=>evaluate(page,"window.sentTexts.length===2"),"one requested follow-up",80000);
        assert.equal((await parked()).count,1);
        const next=await evaluate(page,"window.sentTexts[1]");
        assert.match(next,/^Continue\s/);assert.doesNotMatch(next,/Start Logic Mode/);
        assert.match(next,/Confirmed Instant effort/);
        await sleep(1600);assert.equal(await evaluate(page,"window.sentTexts.length"),2);
        console.log("First IDLE parked. Start next cycle sent one follow-up. Second IDLE parked.");return;
      }
      if (fault) {
        const status=await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return s.error && s;}, "picker held "+fault,80000);
        assert.match(status.detail,fault==="qualified-change" ? /effort changed before Send/ : fault==="unconfirmed" ? /did not confirm/ : /response.*changed/);
        assert.deepEqual(await evaluate(page,"window.sentModes"),[]);
        if (fault!=="qualified-change") assert.equal(await evaluate(page,"document.querySelector('textarea').value"),"");
        assert.equal(status.queuedPrompts.length,standardStart ? 0 : 1);
        const evidence = await waitFor(async()=>{
          const {report}=await heartbeat({type:"DG_EXPORT"});
          return report?.incidents.flatMap(i=>i.events).findLast(e=>e.event==="error" && e.tabId===tabId && e.fault)?.fault;
        },"automatic incident capture");
        assert.equal(evidence.mode,"logic");
        assert.equal(evidence.target,"INSTANT");
        assert.equal(evidence.sendAttempted,false);
        if (fault==="unconfirmed") {
          assert.equal(evidence.stage,"step");
          assert.equal(evidence.menuMatched,true);
          assert.equal(evidence.position,2);
          assert.equal(evidence.status,"high");
        }
        if (fault==="qualified-change") {
          assert.equal(evidence.stage,"before_send");
          assert.equal(evidence.trigger,"high");
          assert.equal(evidence.expanded,"closed");
        }
        console.log("Automatic send held on "+fault+" and captured the incident.");return;
      }
      for(let n=1;n<=5;n++) {
        try {await waitFor(()=>evaluate(page,"window.sentModes.length>="+n),"automatic turn "+n,80000);}
        catch(e) {throw Error(e.message+" "+JSON.stringify(await send({type:"DB_SNAPSHOT"}))+" "+await ui("document.querySelector('#adaptive-feedback').textContent"));}
      }
      const startup=await evaluate(page,"window.sentTexts[0]");
      for (const mode of ["INSTANT","MEDIUM","HIGH"]) assert.ok(startup.includes("[[LOGIC:CONTINUE:"+mode+"]]"));
      assert.match(startup,/Start in Instant/);
      assert.deepEqual(await evaluate(page,"window.sentModes"),[0,1,2,2,0]);
      const followups = await evaluate(page,"window.sentTexts.slice(1)");
      assert.match(followups[0],/Confirmed Medium effort/);
      assert.ok(followups[0].includes("renew Medium with [[LOGIC:CONTINUE:MEDIUM]]"));
      for (const note of followups.slice(1,3)) assert.ok(note.includes("renew High with [[LOGIC:CONTINUE:HIGH]]"));
      assert.equal(await evaluate(page,"window.sentTexts.filter(t=>t.includes('Check fixture once')).length"),standardStart?0:1);
      await waitFor(async()=> (await send({type:"DB_SNAPSHOT"})).logicPhase==="waiting_user","human input hold");
      await sleep(1600);assert.equal(await evaluate(page,"window.sentModes.length"),5);
      const tracked=await evaluate(w.sessionId,"AdaptiveWorker.read().then(db=>db.sessions.find(s=>s.automatic))");
      assert.deepEqual(tracked.automaticSends,{INSTANT:2,MEDIUM:1,HIGH:2});
      assert.equal(tracked.lastAutomaticSend.level,"INSTANT");
      assert.equal(tracked.elevated,3);assert.equal(tracked.streak,0);
      assert.deepEqual(tracked.history.filter(h=>h.event==="automatic send").map(h=>h.mode),["INSTANT","MEDIUM","HIGH","HIGH","INSTANT"]);
      await evaluate(page,"const pickerButton=document.querySelector('[aria-controls=picker]');pickerButton.disabled=true;pickerButton.textContent='6.2 Medium'");
      await ui("document.getElementById('refresh').click()");
      await waitFor(()=>ui("document.getElementById('adaptive-state').textContent.includes('Current picker: MEDIUM')"),"live reasoning level");
      assert.match(await ui("document.getElementById('adaptive-state').textContent"),/Last automatic send: INSTANT/);
      assert.match(await ui("document.getElementById('adaptive-overview').textContent"),/MEDIUM 1/);
      assert.match(await ui("document.getElementById('agents').textContent"),/medium effort/);
      console.log("Automatic Logic Mode selected and sent Instant, Medium, High, grace High, expired Instant and held USER_INPUT.");return;
    }
    if (process.argv.includes("--adaptive")) {
      await evaluate(page, "document.querySelector('[data-testid=stop-button]').remove()");
      const dashboard=async()=>{
        const t=await call("Target.createTarget",{url:"chrome-extension://"+w.id+"/dashboard.html"});
        return (await call("Target.attachToTarget",{targetId:t.targetId,flatten:true})).sessionId;
      };
      let panel=await dashboard();
      const ui=expr=>evaluate(panel,expr);
      const click=id=>ui("document.getElementById("+JSON.stringify(id)+").click()");
      const set=(id,value)=>ui("document.getElementById("+JSON.stringify(id)+").value="+JSON.stringify(value));
      const action=op=>ui("document.querySelector('[data-adaptive="+op+"]').click()");
      const phase=async text=>{
        try {await waitFor(()=>ui("document.getElementById('adaptive-state').textContent.includes("+JSON.stringify(text)+")"),text);}
        catch(error){throw Error(error.message+"; dashboard state: "+await ui("document.getElementById('adaptive-state')?.textContent"));}
      };
      await phase("no adaptive session"); await click("tab-adaptive");await click("adaptive-enabled");await action("settings");
      await waitFor(()=>ui("!document.querySelector('[data-adaptive=start]').hidden && !document.querySelector('[data-adaptive=start]').disabled"),"pilot enabled");
      await action("start");await phase("Requested INSTANT");
      async function prepare(mode) {
        await set("adaptive-observed",mode);await click("adaptive-check");await action("prepare");
        await waitFor(()=>ui("!document.getElementById('adaptive-message').hidden"),"prepared message displayed");
        return ui("document.getElementById('adaptive-prepared').value");
      }
      assert.match(await prepare("INSTANT"),/Start Logic Mode/);
      assert.equal((await send({type:"START_LOGIC",message:"Continue",limit:20})).error,true);
      assert.equal(await evaluate(page,"window.fixtureSends"),0);
      // A second, unenrolled chat in the same project still auto-sends.
      const otherUrl=url.slice(0,-1)+"3";
      const otherTab=await call("Target.createTarget",{url:"about:blank"});
      const {sessionId:otherPage}=await call("Target.attachToTarget",{targetId:otherTab.targetId,flatten:true});
      await call("Fetch.enable",{patterns:[{urlPattern:"*"}]},otherPage);
      await call("Page.navigate",{url:otherUrl},otherPage);
      const otherId=await waitFor(()=>evaluate(w.sessionId,`chrome.tabs.query({url:${JSON.stringify(otherUrl)}}).then(t=>t[0]?.id)`),"other fixture tab");
      const otherSend=r=>evaluate(w.sessionId,`chrome.tabs.sendMessage(${otherId},${JSON.stringify(r)},{frameId:0})`);
      await waitFor(()=>otherSend({type:"AT_PING"}),"other chat attached");
      await evaluate(otherPage,`(() => {
        document.querySelector('[data-testid=stop-button]').remove();
        const trigger=document.createElement("button"); trigger.textContent="Instant";trigger.setAttribute("aria-label","Select ChatGPT model");
        trigger.setAttribute("aria-haspopup","menu");trigger.setAttribute("aria-expanded","false");document.querySelector("textarea").after(trigger);
        trigger.onclick=()=>{const menu=document.createElement("div");menu.setAttribute("role","menu");trigger.setAttribute("aria-expanded","true");
          menu.innerHTML='<span role="status">Instant, 1 of 5.</span><input type="range" min="0" max="4" value="0">';
          document.body.append(menu); menu.onkeydown=e=>{if(e.key==="Escape"){menu.remove();trigger.setAttribute("aria-expanded","false")}};};
      })()`);
      await waitFor(async()=> (await otherSend({type:"START_LOGIC",message:"Continue",limit:1})).running,"other chat starts ordinary Logic Mode");
      await waitFor(()=>evaluate(otherPage,"window.fixtureSends===1"),"other chat submits its automatic message",80000);
      await call("Target.closeTarget",{targetId:otherTab.targetId});
      await click("refresh");
      await waitFor(()=>ui("document.getElementById('adaptive-overview').textContent.includes('Automatic 1')"),"independent chat enrollment reflected");
      await click("adaptive-check");await action("delivered");await phase("Waiting for a completed response");
      await set("adaptive-input","Fixture completed.\n[[LOGIC:SUMMARY: Conflicting checks.]]\n[[LOGIC:CONTINUE:HIGH]]");
      await click("adaptive-check");await action("output");await phase("Requested HIGH");
      const q=await send({type:"DB_SNAPSHOT"});
      const append=await send({type:"DB_EXECUTE",action:"queue_append",commandId:"adaptive-fixture-queue",
        target:{instanceId:q.instanceId,url:q.url,revision:q.revision},payload:{text:"Verify fixture only"}});
      assert.equal(append.ok,true,JSON.stringify(append));
      await click("refresh");
      await waitFor(()=>ui("document.getElementById('queue-pending').textContent.includes('Verify fixture only')"),"queued instruction reflected in dashboard");
      const prepared=await prepare("HIGH");
      assert.match(prepared,/Confirmed High effort/);assert.match(prepared,/Verify fixture only$/);
      await call("Page.reload",{},panel);await phase("Check whether the prepared message was sent");
      const oldWorker=w.targetId;
      await evaluate(w.sessionId,"setTimeout(()=>chrome.runtime.reload(),50);true");
      await waitFor(async()=>{w=await worker();return w.targetId!==oldWorker;}, "reloaded extension worker");
      panel=await dashboard();await phase("Check whether the prepared message was sent");
      assert.equal(await ui("document.getElementById('adaptive-prepared').value"),"");
      assert.equal(await evaluate(page,"window.fixtureSends"),0);
      const downloads=path.join(dir,"downloads");fs.mkdirSync(downloads);
      await call("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:downloads});
      await set("adaptive-passphrase","invented test passphrase");await click("adaptive-backup");
      const exportName=await waitFor(()=>fs.readdirSync(downloads).find(name=>name.endsWith(".encrypted.json")),"encrypted recovery download");
      const envelope=JSON.parse(fs.readFileSync(path.join(downloads,exportName),"utf8"));
      const phases=await ui("SettingsBackup.decryptBackup("+JSON.stringify(envelope)+",'invented test passphrase').then(b=>Object.values(b.records.adaptiveLogicV1.sessions).map(s=>s.phase))");
      assert.deepEqual(phases.sort(),["automatic","uncertain"]);
      const exit=once(browser,"exit");
      await call("Browser.close");await exit;cdp.close();
      fs.rmSync(path.join(profile,"DevToolsActivePort"),{force:true});
      await launchFixtureBrowser();w=await worker();
      const ledger=await evaluate(w.sessionId,"AdaptiveWorker.read()");
      assert.equal(ledger.enabled,true);assert.equal(ledger.sessions[0].phase,"uncertain");
      assert.equal(ledger.sessions[0].selected,"HIGH");assert.equal(ledger.sessions[0].count,0);
      console.log("PASS: real extension owner-assisted startup and High request, legacy dispatch fence, encrypted recovery download, dashboard and extension reload without replay, and durable uncertainty across a full Chromium restart.");
      return;
    }
    // Start a loop while a simulated response is still streaming; no send can occur.
    let started;
    await waitFor(async()=>{started=await send({type:"START_LOGIC",message:"Continue",limit:25,rolloverEnabled:true});return !started.detail.startsWith("Checking the previous run");},"initial recovery check");
    assert.equal(started.running,true,JSON.stringify(started));
    const {targetId:settingsTarget}=await call("Target.createTarget",{url:`chrome-extension://${w.id}/options.html`});
    const {sessionId:settingsPage}=await call("Target.attachToTarget",{targetId:settingsTarget,flatten:true});
    const schedule=await waitFor(()=>evaluate(settingsPage,`chrome.runtime.sendMessage({type:"HB_SAVE",tabId:${tabId},configuration:{kind:"interval",intervalMinutes:60,timeZone:"UTC",prompt:"Invented scheduled check",message:"Continue",limit:25,rolloverEnabled:true}})`),"save fixture heartbeat");
    assert.equal(schedule.ok,true,JSON.stringify(schedule));
    // A failed message ping must not destroy a healthy controller. Execute the
    // fallback probe in the real isolated world, including its live run state.
    const beforeProbe=await send({type:"DB_SNAPSHOT"});
    await evaluate(w.sessionId,`globalThis.originalFixtureSend=chrome.tabs.sendMessage;chrome.tabs.sendMessage=(...args)=>args[1]?.type==='AT_PING'?Promise.reject(new Error('Fixture lost ping')):globalThis.originalFixtureSend.apply(chrome.tabs,args);true`);
    try {
      const attached=await evaluate(settingsPage,`chrome.runtime.sendMessage({type:'AT_ATTACH',tabId:${tabId}})`);
      assert.equal(attached.ok,true,JSON.stringify(attached));assert.equal(attached.attached,false);
    } finally {await evaluate(w.sessionId,`chrome.tabs.sendMessage=globalThis.originalFixtureSend;delete globalThis.originalFixtureSend;true`);}
    const afterProbe=await send({type:"DB_SNAPSHOT"});
    assert.equal(afterProbe.instanceId,beforeProbe.instanceId);assert.equal(afterProbe.running,true);
    const pairing = {type:"LAN_SAVE",enabled:true,port:config.bridgePort,token:config.bridgeToken};
    assert.equal((await evaluate(settingsPage,`chrome.runtime.sendMessage(${JSON.stringify(pairing)})`)).ok,true);
    await waitFor(async () => (await evaluate(settingsPage,'chrome.runtime.sendMessage({type:"LAN_GET"})')).phase === "connected","fixture helper paired");
    await call("Target.closeTarget",{targetId:settingsTarget});
    const snapshot=await send({type:"DB_SNAPSHOT"});
    const queued=await send({type:"DB_EXECUTE",commandId:"fixture-queue",action:"queue_append",target:{instanceId:snapshot.instanceId,url:snapshot.url,revision:snapshot.revision},payload:{text:"Invented queued instruction"}});
    assert.equal(queued.ok,true,JSON.stringify(queued));
    await evaluate(page,'document.querySelector("textarea").value="Unsaved fixture draft"; window.fixtureDocumentToken="unchanged"');
    const initialTicks=await evaluate(page,"window.fixtureTicks");
    for(let cycle=0;cycle<2;cycle++){
      if (cycle === 0) assert.equal(await reloadExtension(config),manifest.version_name);
      else await evaluate(w.sessionId,"setTimeout(()=>chrome.runtime.reload(),50); true");
      await sleep(500);w=await worker();
      await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return s.queueReady && s.logicPhase==="update_paused"&&s.instanceId!==snapshot.instanceId;},"automatic reattachment");
      const state=await send({type:"DB_SNAPSHOT"});assert.equal(state.running,false);assert.equal(state.paused,true);assert.equal(state.queuedPrompts.length,1);assert.equal(state.queuedPrompts[0].text,"Invented queued instruction");
      await waitFor(async()=>{const s=await send({type:"GET_STATUS"});return s.heartbeat?.phase==="paused";},"heartbeat paused after reattachment");
      assert.equal(await evaluate(page,'document.querySelector("textarea").value'),"Unsaved fixture draft");
      assert.equal(await evaluate(page,'document.querySelectorAll("#chatgpt-continue-loop-quick-actions").length'),1);
      assert.equal(await evaluate(page,'document.querySelectorAll("#chatgpt-continue-loop-status").length'),1);
      assert.equal(await evaluate(page,"window.fixtureDocumentToken"),"unchanged");
      assert.equal(await evaluate(page,"window.fixtureSends"),0);
    }
    assert.ok(await evaluate(page,"window.fixtureTicks")>initialTicks,"page response loop kept running");
    // If an old startup loop survived, making the composer ready would send.
    await evaluate(page,`document.querySelector('[data-testid="stop-button"]').remove();document.querySelector("textarea").value=""`);
    await sleep(2500);assert.equal(await evaluate(page,"window.fixtureSends"),0,"retired loops cannot send when the page becomes ready");
    // New checkpoints allow later reloads to resume an already-submitted turn.
    await evaluate(page,`const stop=document.createElement('button');stop.dataset.testid='stop-button';stop.textContent='Stop generating';document.querySelector('main').append(stop);`);
    await send({type:"RESUME_LOGIC",message:"Continue",limit:25,rolloverEnabled:true});
    const checkpoint=()=>evaluate(w.sessionId,`chrome.storage.local.get('logicUpdateCheckpoints').then(v=>v.logicUpdateCheckpoints?.[${tabId}]?.settings)`);
    for(let cycle=0;cycle<2;cycle++) {
      await waitFor(async()=>{const c=await checkpoint();return c?.active && c.phase==='monitoring';},"verified update checkpoint");
      const before=await send({type:"DB_SNAPSHOT"});
      await evaluate(w.sessionId,"setTimeout(()=>chrome.runtime.reload(),50); true");await sleep(500);w=await worker();
      const resumed=await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return s.instanceId!==before.instanceId && s.running && !s.paused && s.logicPhase==='monitoring' ? s : null;},"automatic Logic resume");
      assert.equal(resumed.count,before.count);assert.equal(resumed.limit,before.limit);
      assert.equal(resumed.queuedPrompts.length,1);assert.equal(await evaluate(page,"window.fixtureSends"),0);
      assert.equal(await evaluate(page,"window.fixtureDocumentToken"),"unchanged");
      assert.equal(await evaluate(page,'document.querySelectorAll("#chatgpt-continue-loop-quick-actions").length'),1);
    }
    await send({type:"TOGGLE_LOGIC_PAUSE"});
    await waitFor(async()=>{const c=await checkpoint();return c && !c.active && c.paused;},"durable manual pause");
    const pausedBefore=await send({type:"DB_SNAPSHOT"});
    await evaluate(w.sessionId,"setTimeout(()=>chrome.runtime.reload(),50); true");await sleep(500);w=await worker();
    await waitFor(async()=>{const s=await send({type:"DB_SNAPSHOT"});return s.instanceId!==pausedBefore.instanceId && !s.running && s.paused;},"manual pause preserved");
    assert.equal(await evaluate(page,"window.fixtureSends"),0);
    // A forged page event may stop automation, but cannot start it or send.
    await evaluate(page,'document.dispatchEvent(new Event("threadlamp:detach"))');
    await sleep(300);assert.equal(await evaluate(page,"window.fixtureSends"),0);
    console.log("PASS: lost ping preserves live controller; five real extension reloads; safe draft fallback, two automatic resumes, preserved manual pause, unchanged page and queue, no duplicate sends.");
  }finally{
    cdp?.close();
    if (browser && browser.exitCode === null && browser.signalCode === null) {
      const stopped=once(browser,"exit"); browser.kill("SIGTERM"); await stopped;
    }
    if(helper) await helper.close();
    await fs.promises.rm(dir,{recursive:true,force:true,maxRetries:15,retryDelay:200});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
