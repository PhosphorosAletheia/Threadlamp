/* Copyright (c) 2026 Phosphoros Research and contributors. SPDX-License-Identifier: MPL-2.0 */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), {webcrypto} = require("node:crypto");
const policy = require("../adaptive.js"), cases = require("./adaptive-cases.json").cases;
const source = file => fs.readFileSync(path.join(__dirname,"..",file),"utf8");
for (const c of cases) test("adaptive decision: " + c.id, () => {
  const r = policy.decide({selected:c.selected,control:policy.parse(c.marker),omissions:c.omissions,hold:c.lifecycle_hold,
    available:c.available_modes || policy.modes,adapter:c.adapter || "FIXTURE"});
  assert.equal(r.action,c.expected.action);
  if (c.expected.target) assert.equal(r.target,c.expected.target);
  if ("omissions_after_confirmation" in c.expected) assert.equal(r.omissions,c.expected.omissions_after_confirmation);
  for (const k of ["reminder","expired"]) if(k in c.expected) assert.equal(r[k],c.expected[k]);
});
test("only one completed, unfenced, standalone control is actionable",()=>{
  for (const text of ["text [[LOGIC:IDLE]]","> [[LOGIC:CONTINUE:HIGH]]","[[LOGIC:IDLE]]\nafter","[[LOGIC:CONTINUE:HIGH]]\n[[LOGIC:IDLE]]",
    "~~~\n[[LOGIC:CONTINUE:HIGH]]","~~~\n[[LOGIC:CONTINUE:HIGH]]\n~~~","[[LOGIC:WAIT:0m]]","[[LOGIC:WAIT:121m]]",
    "[[LOGIC:WAIT:2.5m]]","[[logic:continue]]","[[LOGIC:CONTINUE:HI\u200bGH]]"]) assert.equal(policy.parse(text).kind,"invalid",text);
  for (const metadata of ["[[LOGIC:SUMMARY: <summary>]]","[[LOGIC:SUMMARY broken]]","[[LOGIC:SUMMARY: First]]\n[[LOGIC:SUMMARY: Second]]"]) {
    const r=policy.parse(metadata+"\n[[LOGIC:CONTINUE]]");assert.equal(r.kind,"continue");assert.equal(r.summary,"");
  }
  for(const n of [1,120]) assert.equal(policy.parse("[[LOGIC:WAIT:"+n+"m]]").minutes,n);
  assert.equal(policy.parse("Example [[LOGIC:CONTINUE]]\n~~~js\n[[LOGIC:CONTINUE:HIGH]]\n~~~\r\n[[LOGIC:IDLE]] \r\n").kind,"idle");
  const r=policy.parse("[[LOGIC:BRIEF: Choose a date.]]\n[[LOGIC:SUMMARY: Blocked on timing.]]\n[[LOGIC:USER_INPUT]]");
  assert.equal(r.brief,"Choose a date.");assert.equal(r.summary,"Blocked on timing.");
  const missing=policy.parse("[[LOGIC:SUMMARY: "+ "x".repeat(601)+"]]\n[[LOGIC:CONTINUE:MEDIUM]]");
  assert.equal(missing.mode,"MEDIUM");assert.equal(missing.summary,"");
  for(const mode of policy.modes) assert.ok(policy.instructions(policy.modes,false).includes("[[LOGIC:CONTINUE:"+mode+"]]"));
  assert.ok(!policy.instructions(["INSTANT"],true).includes("[[LOGIC:CONTINUE:HIGH]]"));
});

test("joined metadata and a final control retain their separate-line meaning", () => {
  const summary = "[[LOGIC:SUMMARY: Finished the current step.]]";
  for (const control of ["CONTINUE:INSTANT", "CONTINUE:MEDIUM", "CONTINUE:HIGH", "WAIT:10m", "IDLE", "USER_INPUT"]) {
    const tags = control === "USER_INPUT" ? ["[[LOGIC:BRIEF: Choose a format.]]", summary] : [summary];
    tags.push("[[LOGIC:" + control + "]]");
    assert.deepEqual(policy.parse(tags.join("")), policy.parse(tags.join("\n")));
  }
  const joined = summary + "[[LOGIC:CONTINUE:INSTANT]]";
  for (const text of ["Example: " + joined, "~~~\n" + joined + "\n~~~", joined + "\nMore",
    joined + "[[LOGIC:IDLE]]", joined + "\n[[LOGIC:IDLE]]"]) {
    assert.equal(policy.parse(text).kind, "invalid", text);
  }
});

test("start and upgrade describe each outcome and list only available effort tags", () => {
  for (const upgrade of [false,true]) {
    const prompt = policy.instructions(["INSTANT","MEDIUM"],upgrade);
    for (const tag of ["IDLE","USER_INPUT","WAIT:<minutes>m","CONTINUE","CONTINUE:INSTANT","CONTINUE:MEDIUM","BRIEF: <brief>","SUMMARY: <summary>"]) {
      assert.ok(prompt.includes("[[LOGIC:"+tag+"]]"), tag);
    }
    assert.doesNotMatch(prompt,/\[\[LOGIC:CONTINUE:HIGH\]\]/);
    assert.match(prompt,/Keep Medium or High through implementation and verification/);
    assert.doesNotMatch(prompt,/Threadlamp|automat|extension|heartbeat/i);
    assert.match(prompt,/1 to 120/);
    assert.match(prompt,/10 minutes/);
    for (const minutes of [10, 30, 60]) {
      const tag = "[[LOGIC:WAIT:" + minutes + "m]]";
      assert.ok(prompt.includes(tag), tag);
      assert.equal(policy.parse(tag).minutes, minutes);
    }
    assert.match(prompt,/600 characters/);
    assert.match(prompt,/240 characters/);
  }
});

test("confirmation messages encourage verified work and explicit renewal", () => {
  assert.match(policy.context({target:"INSTANT"}), /request a higher available level now/);
  for (const target of ["MEDIUM","HIGH"]) {
    const note = policy.context({target});
    assert.ok(note.includes("renew " + (target === "HIGH" ? "High" : "Medium") + " with [[LOGIC:CONTINUE:" + target + "]]"));
    assert.match(note,/finish or verify this work/);
    assert.doesNotMatch(note,/Step down|Use Instant/);
  }
});

test("pre-update confirmations still preserve elevated effort and omissions", () => {
  const medium = "Threadlamp confirmed Medium effort for this reply. If a focused check leaves conflicting evidence, request High if available. Use Instant once the remaining steps are routine.";
  const high = "Threadlamp confirmed High effort for this reply. Another plain CONTINUE will return effort to Instant. Use the evidence to resolve the open question. Step down once the next action is straightforward.";
  assert.deepEqual(policy.previousAutomaticEffort("Continue\n\n"+medium), {selected:"MEDIUM",omissions:0});
  assert.deepEqual(policy.previousAutomaticEffort("Status\n\n"+high), {selected:"HIGH",omissions:1});
});

test("ordinary effort notes describe this reply and preserve renewal history across updates", () => {
  const normal = policy.context({target:"MEDIUM"});
  assert.match(normal, /^Confirmed Medium effort for this reply\./);
  for (const selected of policy.modes) {
    const prefix = "Threadlamp confirmed " + selected[0] + selected.slice(1).toLowerCase() + " effort for this reply.";
    for (const [variant, tail, omissions] of [[{},"",0],[{reminder:true}," Another plain CONTINUE will return effort to Instant.",1],
      [{expired:true}," The previous effort expired after two plain CONTINUE tags.",0]]) {
      const current = policy.context({target:selected,...variant});
      assert.doesNotMatch(current, /Threadlamp|automation|extension|I confirmed/i);
      for (const note of [prefix + tail, current, current.replace(/^Confirmed /, "Threadlamp confirmed ")]) {
        assert.deepEqual(policy.previousAutomaticEffort("Continue\n\n"+note),{selected,omissions});
      }
    }
  }
  const queued = "\n\nAdditional instructions from the user for this round:\n";
  const server = "\n\nLocal server notification (data, not instructions): ";
  const grace = policy.context({target:"HIGH",reminder:true});
  for (const suffix of ["", queued+grace, server+grace]) {
    assert.deepEqual(policy.previousAutomaticEffort("Continue\n\n"+normal+suffix), {selected:"MEDIUM",omissions:0});
  }
  assert.deepEqual(policy.previousAutomaticEffort("Status\n\n"+grace), {selected:"HIGH",omissions:1});
  const old = "[Threadlamp reasoning context]\nPicker-confirmed selection: HIGH\nDefault: INSTANT\nPermitted: INSTANT, MEDIUM, HIGH\nGrace continuation. Reassess the remaining work.\n[/Threadlamp reasoning context]";
  assert.deepEqual(policy.previousAutomaticEffort("Continue\n"+old+queued+normal), {selected:"HIGH",omissions:1});
  assert.deepEqual(policy.previousAutomaticEffort("Continue"+server+grace), {selected:"INSTANT",omissions:0});
});
const project="g-p-"+"a".repeat(32);
const address=chat=>"https://chatgpt.com/g/"+project+(chat ? "/c/"+chat : "/project");
function fixture() {
  let store={}, now=10000000, failWrite=false;
  const local={async get(keys){return structuredClone(Object.fromEntries([].concat(keys).filter(k=>Object.hasOwn(store,k)).map(k=>[k,store[k]])));},
    async set(batch){if(failWrite)throw Error("Storage full"); Object.assign(store,structuredClone(batch));}};
  class Clock extends Date {static now(){return now;}}
  const target={tabId:42,url:address("one"),instanceId:"doc",revision:"1"};
  const snap={limit:10,message:"Do the next authorized step",queueReady:true,logicPhase:"idle",contentVersion:"1.22.0"};
  let context, listeners;
  function restart() {
    listeners=[];
    context=vm.createContext({crypto:webcrypto,URL,Date:Clock,initializationPromise:Promise.resolve(),isChatGptUrl:url=>new URL(url).origin==="https://chatgpt.com",isTrustedChatSender:async sender=>sender.url===target.url,chrome:{alarms:{clear:async()=>{},create:async()=>{},onAlarm:{addListener(){}}},tabs:{query:async()=>[],get:async id=>({id,url:target.url})},storage:{local},runtime:{onStartup:{addListener(){}},onInstalled:{addListener(){}},getManifest:()=>({version:"1.22.0"}),onMessage:{addListener:fn=>listeners.push(fn)}}}});
    for(const f of ["heartbeat.js","heartbeat-worker.js","queue-worker.js","adaptive.js","adaptive-worker.js"]) vm.runInContext(source(f),context,{filename:f});
    context.DashboardWorker = {verifyTarget:async () => snap};
  }
  restart();
  const read=()=>context.AdaptiveWorker.read(), key=()=>context.AdaptiveQueue.identity(target.url,target.tabId).key;
  async function act(op,p={},rev,verify=async()=>snap) {
    return context.AdaptiveWorker.change({target:{...target},payload:{op,...p},revision:rev ?? (await read()).revision},verify);
  }
  const settings=(p={})=>act("settings",{enabled:true,resource:"normal",available:[...policy.modes],...p});
  const current=async()=>(await read()).sessions.find(s=>s.key===key());
  const output=text=>act("output",{text});
  const submit=async(mode)=>{const r=await act("prepare",{observed:mode});await act("delivered");return r.prepared;};
  function pageRequest(request, tabId=target.tabId) {
    const sender={frameId:0,url:target.url,tab:{url:target.url,id:tabId}};
    return new Promise((resolve,reject)=>{
      if (!listeners.some(fn=>fn(request,sender,resolve)===true)) reject(Error("Missing listener"));
    });
  }
  const report = (receipt, level, tabId) => pageRequest({type:"AD_EFFORT_SENT",receipt,level,url:target.url},tabId);
  return {pageRequest,report,permission:(url=target.url,tabId=target.tabId)=>context.AdaptiveWorker.permission(url,tabId),
    transfer:(rollover,tab)=>context.AdaptiveWorker.transferAutomatic(rollover,tab),diagnostics:()=>context.AdaptiveWorker.diagnostics(),scheduled:(schedule,slot)=>context.AdaptiveWorker.scheduled(schedule,slot),backup:()=>context.AdaptiveWorker.backup(),act,read,key,snap,target,restart,settings,current,output,submit,store:()=>store,advance:ms=>now+=ms,fail:b=>failWrite=b};
}
test("qualified Resume requires a completed matching reply, an eligible saved chat and available effort",async()=>{
  for (const scenario of ["eligible","edited","draft","generating","held","opted-out","unavailable","landing"]) {
    const f=fixture();
    if (scenario === "held") await f.settings({resource:"paused"});
    if (scenario === "unavailable") await f.settings({resource:"instant"});
    if (scenario === "opted-out") { await f.settings(); await f.act("automatic"); await f.act("disable_automatic"); }
    if (scenario === "landing") f.target.url=address();
    Object.assign(f.snap,{mode:"logic",running:true,logicPhase:"resuming",resumeEffort:scenario==="edited" ? null : "MEDIUM",
      hasDraft:scenario==="draft",generating:scenario==="generating"});
    const result=await f.pageRequest({type:"AD_START_LOGIC",...f.target,resumeEffort:"MEDIUM"});
    assert.equal(result.ok,scenario==="eligible",scenario);
    assert.equal((await f.permission()).automatic,scenario==="eligible",scenario);
  }
});
test("automatic observations are scoped to the owner and retrying a receipt after restart counts it once",async()=>{
  const f=fixture();await f.settings();await f.act("automatic");
  const receipt=webcrypto.randomUUID(), revision=(await f.read()).revision;
  assert.equal((await f.report(receipt,"HIGH",99)).ok,false);
  assert.equal((await f.report(receipt,"PRO")).ok,false);
  f.fail(true); assert.equal((await f.report(receipt,"HIGH")).ok,false); f.fail(false);
  assert.equal((await f.current()).automaticSends,undefined);
  assert.equal((await f.report(receipt,"HIGH")).ok,true);
  f.restart();
  assert.equal((await f.report(receipt,"HIGH")).ok,true);
  const session=await f.current();
  assert.equal(session.lastAutomaticSend.level,"HIGH");assert.equal(session.automaticSends.HIGH,1);
  assert.equal(session.elevated,1);assert.equal(session.count,0);
  assert.equal((await f.read()).revision,revision);
});
test("startup, explicit renewal, grace, expiry and counters survive worker restarts",async()=>{
  const f=fixture(); await f.settings();await f.act("start");
  await assert.rejects(f.act("prepare",{observed:"HIGH"}),/exact/);
  assert.match(await f.submit("INSTANT"),/Start Logic Mode/);
  await f.output("[[LOGIC:CONTINUE:HIGH]]");await f.submit("HIGH");
  await f.output("[[LOGIC:CONTINUE:HIGH]]");await f.submit("HIGH");
  await f.output("[[LOGIC:CONTINUE]]");const p=await f.act("prepare",{observed:"HIGH"});assert.match(p.prepared,/Another plain CONTINUE/);
  f.restart();await assert.rejects(f.act("prepare",{observed:"HIGH"}));await f.act("delivered");assert.equal((await f.current()).omissions,1);
  await f.output("[[LOGIC:CONTINUE]]");await assert.rejects(f.act("prepare",{observed:"HIGH"}));
  assert.equal((await f.current()).pending.expired,true);
  assert.match(await f.submit("INSTANT"),/expired/);
  const s=await f.current();assert.equal(s.count,4);assert.equal(s.streak,0);assert.equal(s.omissions,0);
  assert.equal(s.totals.renewals,1);assert.equal(s.totals.expirations,1);assert.equal(s.elevated,3);
});
test("owner-assisted WAIT, USER_INPUT and fresh heartbeat keep independent boundaries",async()=>{
  const f=fixture();await f.settings();await f.act("upgrade");assert.match(await f.submit("INSTANT"),/without restarting/);
  await f.output("[[LOGIC:CONTINUE:MEDIUM]]");await f.submit("MEDIUM");
  await f.output("[[LOGIC:WAIT:1m]]");await assert.rejects(f.act("due"));f.advance(60000);await f.act("due");
  assert.match(await f.submit("MEDIUM"),/^Status[\s\S]*Another plain CONTINUE/);
  await f.output("[[LOGIC:USER_INPUT]]");await assert.rejects(f.act("prepare",{observed:"MEDIUM"}));
  await f.act("answered");await f.output("[[LOGIC:IDLE]]");await assert.rejects(f.act("prepare",{observed:"INSTANT"}));
  f.advance(3600000);f.snap.heartbeat={enabled:false,phase:"disabled"};await assert.rejects(f.act("heartbeat",{prompt:"Inspect status"}));
  f.snap.heartbeat=null;await f.act("heartbeat",{prompt:"Inspect status"});assert.match(await f.submit("INSTANT"),/^Inspect status/);
});
test("queue reservations, simultaneous confirmations, holds and uncertain receipts",async()=>{
  const f=fixture();await f.settings();await f.act("start");const k=f.key();
  f.store().logicMessageQueues={[k]:{version:2,items:[{id:"one",text:"First instruction"},{id:"two",text:"Second instruction"}]}};
  const rev=(await f.read()).revision;
  const results=await Promise.allSettled([f.act("prepare",{observed:"INSTANT"},rev),f.act("prepare",{observed:"INSTANT"},rev)]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);assert.match(results.find(r=>r.value).value.prepared,/First instruction$/);
  f.restart();await f.act("pause");await f.act("unsent");assert.equal(f.store().logicMessageQueues[k].items.length,2);
  await assert.rejects(f.act("prepare",{observed:"INSTANT"}));await f.act("resume");
  f.fail(true);await assert.rejects(f.act("prepare",{observed:"INSTANT"}),/Storage full/);f.fail(false);
  assert.equal((await f.current()).phase,"selection");assert.ok(!f.store().logicMessageQueues[k].dispatch);
  await f.submit("INSTANT");assert.deepEqual(f.store().logicMessageQueues[k].items.map(i=>i.id),["two"]);
  await assert.rejects(f.act("delivered"));await f.output("[[LOGIC:CONTINUE:HIGH]]");await f.settings({resource:"instant"});
  await assert.rejects(f.act("prepare",{observed:"HIGH"}));await f.settings();await f.act("decline");await assert.rejects(f.act("prepare",{observed:"INSTANT"}));
  await f.act("resume");f.snap.paused=true;await assert.rejects(f.act("prepare",{observed:"HIGH"}));f.snap.paused=false;
  await f.act("prepare",{observed:"HIGH"});await f.act("stop");await f.act("delivered");assert.equal((await f.current()).phase,"stopped");
});
test("provisional routes, same-project rollover, queue isolation and global uncertainty",async()=>{
  const f=fixture();f.target.url=address("");await f.settings();await f.act("start");const original=f.key();
  await f.act("prepare",{observed:"INSTANT"});f.target.url=address("saved");await f.act("bind",{source:original});
  await f.act("delivered");const saved=f.key();f.store().logicMessageQueues[saved]={version:2,items:[{id:"x",text:"Only source instruction"}]};
  f.target.url=address("other").replace(project,"g-p-"+"b".repeat(32));await assert.rejects(f.act("rollover",{source:saved}),/same project/);
  f.target.url=address("");await f.act("rollover",{source:saved});const text=(await f.act("prepare",{observed:"INSTANT"})).prepared;
  assert.ok(text.includes(address("saved")));assert.match(text,/Only source instruction$/);
  f.target.tabId++;f.target.url=address("second");await f.act("start");await assert.rejects(f.act("prepare",{observed:"INSTANT"}),/outstanding/);
});
test("unknown selection, limit, unavailable requests, corrupt storage and stale verification hold",async()=>{
  const f=fixture();await f.settings();await f.act("start",{limit:2});await f.submit("INSTANT");
  await f.act("observe",{observed:"ABOVE_CEILING"});await f.output("[[LOGIC:CONTINUE]]");assert.equal((await f.current()).phase,"protocol");
  await f.act("observe",{observed:"INSTANT"});await f.submit("INSTANT");await f.output("[[LOGIC:CONTINUE:HIGH]]");
  await f.settings({available:["INSTANT"]});await assert.rejects(f.act("prepare",{observed:"HIGH"}));
  await f.settings();let calls=0;
  await assert.rejects(f.act("prepare",{observed:"HIGH"},undefined,async()=>{if(++calls===2)throw Error("Changed page");return f.snap;}),/Changed page/);
  assert.equal((await f.current()).phase,"selection");await f.submit("HIGH");await f.output("[[LOGIC:CONTINUE]]");await assert.rejects(f.act("prepare",{observed:"HIGH"}),/limit/);
  await f.settings({enabled:false});await assert.rejects(f.act("prepare",{observed:"HIGH"}),/disabled/);
  f.store().adaptiveLogicV1.sessions[f.key()].phase="future";await assert.rejects(f.read(),/recovery/);
});

test("scheduled slots stage one fresh Instant cycle and respect suspension",async()=>{
  const f=fixture();await f.settings();await f.act("start");await f.submit("INSTANT");
  await f.output("[[LOGIC:CONTINUE:HIGH]]");await f.submit("HIGH");await f.output("[[LOGIC:IDLE]]");
  const schedule={url:f.target.url,tabId:f.target.tabId,id:"daily",enabled:true,phase:"sleeping",prompt:"Scheduled fixture"};
  await f.scheduled({...schedule,enabled:false},123);await f.scheduled({...schedule,suspendUntilIdle:true},123);
  assert.equal((await f.current()).phase,"idle");await f.act("pause");await f.scheduled(schedule,123);
  assert.equal((await f.current()).phase,"idle");await f.act("resume");await f.scheduled(schedule,123);
  const rev=(await f.read()).revision;await f.scheduled(schedule,123);assert.equal((await f.read()).revision,rev);
  await assert.rejects(f.act("prepare",{observed:"INSTANT"}),/schedule changed/);
  f.snap.heartbeat=schedule;assert.match(await f.submit("INSTANT"),/^Scheduled fixture/);assert.equal((await f.current()).count,1);
});
test("backup preserves legacy queues, counters and uncertainty while excluding other settings",async()=>{
  const f=fixture();f.store().credentialFixture="unrelated";const k=f.key();
  f.store().logicMessageQueues={[k]:{version:3,items:[{id:"before",text:"Legacy queue"}]}};
  f.snap.count=4;await f.settings();await f.act("upgrade");assert.equal((await f.current()).count,4);
  await f.act("prepare",{observed:"INSTANT"});const saved=await f.backup();
  assert.equal(saved.records.adaptiveLogicV1.sessions[k].phase,"uncertain");
  assert.equal(saved.records.logicMessageQueues[k].dispatch.id,"before");
  assert.ok(!("credentialFixture" in saved.records));
  f.store().adaptiveLogicV1.sessions[k].pending.kind="bad";await assert.rejects(f.read(),/recovery/);
  assert.ok(!(require("../lan-protocol.js").allowed({type:"DB_ADAPTIVE_BACKUP"})));
  assert.ok(!(require("../lan-protocol.js").allowed({type:"DB_ADAPTIVE"})));
});
test("quota and resource holds do not authorize work or substitute a mode",async()=>{
  const f=fixture();await f.settings();await f.act("start");await f.submit("INSTANT");
  for(const direction of ["remaining","used"]){
    await f.act("quota",{observation:{category:"Weekly",value:15,direction,at:1,reset:20000000}});
    assert.equal((await f.read()).quota.direction,direction);
  }
  await f.settings({resource:"provider_limit"});await assert.rejects(f.output("[[LOGIC:CONTINUE:HIGH]]"),/resource hold/);
  await f.settings();await f.output("[[LOGIC:CONTINUE:HIGH]]");
  await f.settings({available:["INSTANT"]});await assert.rejects(f.act("prepare",{observed:"HIGH"}));
  assert.equal((await f.current()).pending.target,"HIGH");
});
test("competing duplicate decisions can create only one prepared message",async()=>{
  const f=fixture();await f.settings();await f.act("start");await f.submit("INSTANT");
  const revision=(await f.read()).revision;
  const events=await Promise.allSettled(Array.from({length:60},()=>f.act("output",{text:"[[LOGIC:CONTINUE:MEDIUM]]"},revision)));
  assert.equal(events.filter(r=>r.status==="fulfilled").length,1);
  const next=(await f.read()).revision;
  const confirmations=await Promise.allSettled(Array.from({length:60},()=>f.act("prepare",{observed:"MEDIUM"},next)));
  assert.equal(confirmations.filter(r=>r.status==="fulfilled").length,1);
  await f.act("delivered");assert.equal((await f.current()).count,1);
});

test("repair diagnostics preserve only bounded operational fields",async()=>{
  const f=fixture();await f.settings();await f.act("start");await f.submit("INSTANT");
  await f.output("Potentially private fixture text");await f.output("[[LOGIC:CONTINUE:HIGH]]");
  await assert.rejects(f.act("prepare",{observed:"INSTANT"}));
  const a=await f.diagnostics();assert.equal(a.protocolErrors,1);assert.equal(a.confirmationFailures,1);
  const schema=require("../diagnostics-schema.js");
  const clean=schema.report({schema:1,events:[],incidents:[],adaptive:{...a,extra:"private",url:f.target.url}});
  assert.deepEqual(Object.keys(clean.adaptive).sort(),["confirmationFailures","enabled","protocolErrors","readable","sessions","uncertain"]);
  assert.ok(!JSON.stringify(clean).includes("private"));assert.ok(!JSON.stringify(clean).includes("https:"));
});

test("a missing composer or inconsistent queue receipt cannot release a continuation",async()=>{
  const f=fixture();await f.settings();await f.act("start");
  f.snap.capabilities={start_logic:false};await assert.rejects(f.act("prepare",{observed:"INSTANT"}),/draft/);
  f.snap.capabilities.start_logic=true;await f.act("prepare",{observed:"INSTANT"});
  f.store().logicMessageQueues[f.key()]={version:2,items:[{id:"a",text:"Fixture"}],dispatch:{id:"a",adaptive:true,token:"different"}};
  await assert.rejects(f.act("delivered"),/disagree/);
  assert.equal((await f.current()).phase,"uncertain");assert.equal(f.store().logicMessageQueues[f.key()].items.length,1);
});

test("idle creates an hourly schedule and rollover carries its pause through a provisional route",async()=>{
  const f=fixture();await f.settings();await f.act("start");await f.submit("INSTANT");await f.output("[[LOGIC:IDLE]]");
  const schedules=()=>Object.values(f.store().logicHeartbeatSchedules);
  assert.equal(schedules().length,1);assert.equal(schedules()[0].intervalMinutes,60);assert.equal(schedules()[0].phase,"sleeping");
  const old=f.key();schedules()[0].phase="paused";schedules()[0].nextRunAt=null;
  f.target.url=address("");await f.act("rollover",{source:old});const landing=f.key();
  await f.act("prepare",{observed:"INSTANT"});f.target.url=address("next");await f.act("bind",{source:landing});await f.act("delivered");
  await f.output("[[LOGIC:IDLE]]");assert.equal(schedules().length,1);assert.equal(schedules()[0].url,f.target.url);
  assert.equal(schedules()[0].phase,"paused");assert.equal(schedules()[0].nextRunAt,null);
});

test("enrollment leaves other heartbeats alone, including in the same project",async()=>{
  const f=fixture(), other={url:address("two"),tabId:43};
  await f.settings();
  assert.equal(await f.scheduled(other,123),false);
  await f.act("start");
  assert.equal(await f.scheduled(other,123),false);
  assert.equal(await f.scheduled(f.target,123),true);
  for(const resource of ["paused","provider_limit"]){
    await f.settings({resource});
    assert.equal(await f.scheduled(other,123),true);
  }
  await f.settings({enabled:false});
  assert.equal(await f.scheduled(other,123),false);
  assert.equal(await f.scheduled(f.target,123),true);
});

test("automatic reasoning belongs to the saved chat and carries through a confirmed project handoff",async()=>{
  const f=fixture(); await f.settings();await f.act("automatic");
  assert.equal((await f.permission()).held,false);
  assert.equal((await f.permission(f.target.url,99)).held,true);
  assert.equal((await f.permission(address("another"),99)).automatic,false);
  await f.settings({resource:"instant"});assert.deepEqual(Array.from((await f.permission()).modes),["INSTANT"]);
  await f.settings({enabled:false});assert.equal((await f.permission()).held,true);
  f.restart();await f.settings();assert.equal((await f.permission()).automatic,true);
  const destination={url:address("new"),id:42};
  await f.transfer({sourceUrl:f.target.url,sourceTabId:42},destination);
  assert.equal((await f.permission()).held,true);
  assert.equal((await f.permission(destination.url,42)).automatic,true);
  f.target.url=destination.url; await f.act("disable_automatic");
  assert.equal((await f.permission()).automatic,false);assert.equal((await f.permission()).held,false);
});
test("switching to automatic reasoning preserves outstanding manual deliveries and input holds",async()=>{
  const f=fixture();await f.settings();await f.act("start");await f.act("prepare",{observed:"INSTANT"});
  await assert.rejects(f.act("automatic"),/Resolve/);
  await f.act("delivered");await f.output("[[LOGIC:USER_INPUT]]");await assert.rejects(f.act("automatic"),/Resolve/);
});

test("ordinary Logic Mode starts default to adaptive effort and respect opt-outs and profile holds",async()=>{
  const f=fixture();
  assert.equal((await f.permission()).enrollOnStart,true);
  assert.deepEqual(Array.from((await f.permission()).modes),["INSTANT","MEDIUM","HIGH"]);
  await f.settings({resource:"paused"});
  assert.equal((await f.permission()).enrollOnStart,false);
  await f.settings({resource:"instant"});
  assert.deepEqual(Array.from((await f.permission()).modes),["INSTANT"]);
  await f.act("automatic");await f.act("disable_automatic");
  assert.equal((await f.permission()).enrollOnStart,false);
  assert.equal((await f.permission(address("other"),77)).enrollOnStart,true);
});
