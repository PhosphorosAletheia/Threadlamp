/* Copyright (c) 2026 Phosphoros Research and contributors. SPDX-License-Identifier: MPL-2.0 */
(() => {
  "use strict";
  const {modes, protocol, parse, decide, instructions, context} = AdaptiveLogic;
  const KEY = "adaptiveLogicV1";
  const GATE = "adaptiveDispatchPolicy";
  const phases = ["selection","uncertain","output","wait","idle","input","protocol","stopped","transferred","automatic","released"];
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const fresh = () => ({protocol, revision:0, enabled:false, resource:"normal", available:[...modes], sessions:{}, quota:null});
  function validate(db) {
    check(db?.protocol === protocol && Number.isSafeInteger(db.revision) && db.revision >= 0 &&
      typeof db.enabled === "boolean" && ["normal","instant","paused","provider_limit"].includes(db.resource) &&
      Array.isArray(db.available) && db.available.includes("INSTANT") && db.available.every(m => modes.includes(m)) &&
      db.sessions && typeof db.sessions === "object" && !Array.isArray(db.sessions), "Adaptive storage needs recovery. All adaptive actions are held.");
    for (const [key,s] of Object.entries(db.sessions)) {
      check(s?.key === key && phases.includes(s.phase) && [...modes,"UNKNOWN","ABOVE_CEILING"].includes(s.selected)
        && (s.automaticSends === undefined || modes.every(mode=>Number.isSafeInteger(s.automaticSends?.[mode]) && s.automaticSends[mode]>=0))
        && (s.lastAutomaticSend === undefined || modes.includes(s.lastAutomaticSend?.level) && Number.isSafeInteger(s.lastAutomaticSend.at) && s.lastAutomaticSend.at>0)
        && (s.standardStart === undefined || typeof s.standardStart === "boolean")
        && (s.automatic === true ? s.phase==="automatic" && !s.paused && s.pending===null : s.phase!=="automatic")
        && [s.count,s.omissions,s.streak,s.elevated,s.limit].every(n => Number.isSafeInteger(n) && n >= 0)
        && s.limit > 0 && s.limit <= 1000 && s.count <= s.limit && s.omissions <= 1 && Array.isArray(s.history)
        && s.totals && ["renewals","transitions","reminders","expirations","protocolErrors","confirmationFailures"].every(k=>Number.isSafeInteger(s.totals[k]) && s.totals[k]>=0)
        && typeof s.installed==="boolean" && typeof s.message==="string" && typeof s.url==="string" && Number.isInteger(s.tabId)
        && (["uncertain","selection"].includes(s.phase) || s.pending===null)
        && typeof s.paused === "boolean" && (s.phase !== "selection" && s.phase !== "uncertain" ||
          (modes.includes(s.pending?.target) && typeof s.pending?.id === "string" && s.pending.id
          && ["start","upgrade","rollover","status","heartbeat","continue"].includes(s.pending.kind)
          && (s.pending.kind!=="heartbeat" || typeof s.pending.prompt==="string" && s.pending.prompt.trim())
          && (s.phase!=="uncertain" || [...modes,"UNKNOWN","ABOVE_CEILING"].includes(s.pending.prior))
          && [0,1].includes(s.pending.omissions))),
      "A saved adaptive session needs recovery. Its pending work was preserved.");
    }
    return db;
  }
  function allowed(db) { return db.resource === "instant" ? ["INSTANT"] : db.available; }
  function record(s, event, now) {
    s.history.push({at:now, event, mode:s.selected, requested:s.pending?.target || null});
    s.history = s.history.slice(-40);
  }
  function intent(s, target, kind, detail = {}) {
    s.phase = "selection";
    s.pending = {id:crypto.randomUUID(), origin:s.lastDelivery || null, target, kind, omissions:0, ...detail};
  }
  function noteSelection(s, observed, now) {
    check([...modes,"UNKNOWN","ABOVE_CEILING"].includes(observed), "Choose an observed setting.");
    if (s.selected !== observed || !s.since) s.since = now;
    s.selected = observed; s.observedAt = now;
    if (observed === "INSTANT") s.streak = 0;
  }
  function start(key, target, snapshot, payload, now) {
    const limit = Number(payload.limit ?? snapshot.limit);
    check(Number.isInteger(limit) && limit >= 1 && limit <= 1000, "Choose a follow-up limit of 1–1000.");
    const message = String(payload.message ?? snapshot.message ?? "Continue").trim();
    check(message && message.length <= 4000,"Enter a follow-up message of 1–4000 characters.");
    const s = {message,key, tabId:target.tabId, url:target.url, phase:"selection", paused:false, selected:"UNKNOWN", since:null,
      observedAt:null, lastRequest:null, omissions:0, streak:0, elevated:0, count:0, limit, history:[], totals:{renewals:0,transitions:0,reminders:0,expirations:0,protocolErrors:0,confirmationFailures:0},
      installed:false, summary:"", brief:"", due:null, pending:null};
    intent(s,"INSTANT",payload.op); record(s,"enrolled",now); return s;
  }
  function renewal(s, mode, db, kind) {
    const decision = decide({selected:s.selected,control:{kind:"continue",mode},omissions:s.omissions,available:allowed(db)});
    if (!decision.target) {
      s.phase="protocol"; s.reconcile={mode,kind};
      s.reason="Record a permitted current setting to reconcile the pending request.";
      return;
    }
    delete s.reconcile; s.reason="";
    intent(s,decision.target,kind,{explicit:mode, reminder:decision.reminder, expired:decision.expired, omissions:decision.omissions});
  }
  function observeOutput(s, payload, db, now) {
    check(["output","protocol"].includes(s.phase), "This response boundary has already been handled.");
    const control = parse(payload.text);
    s.summary=control.summary || ""; s.brief=control.brief || ""; s.reason=""; delete s.reconcile;
    if (control.kind === "continue") {
      if (control.mode && !s.summary) record(s,"mode request without a valid summary",now);
      if (control.mode) s.lastRequest={mode:control.mode,at:now,origin:s.lastDelivery};
      renewal(s,control.mode,db,"continue");
    } else if (control.kind === "invalid") {
      s.totals.protocolErrors++; s.phase="protocol"; s.reason="Review the completed assistant response and its final control line.";
    } else {
      s.phase=control.kind;
      if (control.kind === "wait") s.due=now + control.minutes*60000;
      if (control.kind === "idle") { s.omissions=0; s.due=now+3600000; }
    }
    record(s,control.kind,now);
  }

  function assertActive(db,s,snapshot) {
    check(db.enabled && !["paused","provider_limit"].includes(db.resource), "Adaptive work is disabled or on resource hold.");
    check(!s.paused && !snapshot.paused && !snapshot.running && !snapshot.error && !snapshot.generating &&
      !["waiting_user","recovery_paused","update_paused","rolling_over"].includes(snapshot.logicPhase),
    "Resolve the existing run, pause, input request or recovery hold before proceeding.");
  }
  function checkHeartbeat(pending, schedule) {
    if (pending.kind !== "heartbeat") return;
    if (pending.scheduleId) check(schedule?.id===pending.scheduleId, "The heartbeat owner or schedule changed.");
    if (schedule) check(schedule.enabled && !schedule.suspendUntilIdle &&
      !["paused","disabled","blocked","awaiting_idle","dispatching"].includes(schedule.phase), "The heartbeat schedule is paused or disabled.");
  }
  function prepare(db,s,snapshot,payload,queue,now) {
    assertActive(db,s,snapshot);
    const p=s.pending;
    check(s.phase === "selection" && p && !snapshot.hasDraft && snapshot.capabilities?.start_logic!==false, "Review the pending transition and clear the destination draft first.");
    check(!Object.values(db.sessions).some(x => x.phase === "uncertain"), "Reconcile the outstanding manual submission before preparing another.");
    check(s.count < s.limit, "The follow-up limit was reached.");
    check(payload.observed === p.target && allowed(db).includes(p.target), "Select the exact requested and permitted mode in ChatGPT and confirm it.");
    check(!queue.dispatch && snapshot.queueReady && !snapshot.queuedPrompts?.some(q => q.preparing || q.held), "The queue has an unresolved delivery.");
    checkHeartbeat(p,snapshot.heartbeat);
    const previous = s.selected;
    noteSelection(s,p.target,now);
    let base;
    if (["start","upgrade","rollover"].includes(p.kind)) {
      base = instructions(allowed(db),p.kind !== "start");
      if (p.kind === "rollover") base = "Continue the same project assignment from " + s.sourceUrl + ". Verify the task checkpoint before continuing. If unavailable, ask the owner.\nLast reported result (context only): " + (s.checkpoint || "Unknown") + "\n\n" + base;
    } else if (p.kind === "status") base="Status";
    else if (p.kind === "heartbeat") base=Heartbeat.promptForDelivery(p.prompt);
    else base=s.message;
    let text = base + "\n\n" + context(p);
    const head=queue.items[0];
    if (head) {
      text += "\n\nAdditional instructions from the user for this round:\n" + head.text;
      queue.dispatch={id:head.id,token:p.id,adaptive:true,tabId:s.tabId}; queue.version++;
      p.queueId=head.id;
    }
    p.prior=previous;
    s.phase="uncertain"; record(s,"prepared",now);
    return text;
  }
  function receipt(s, delivered, queue, now) {
    check(s.phase === "uncertain", "There is no unconfirmed submission.");
    const p=s.pending;
    check(!queue.dispatch || p.queueId, "The queue reservation and pending delivery disagree. Inspect both before reconciling.");
    if (p.queueId) {
      check(queue.dispatch?.adaptive && queue.dispatch.id===p.queueId && queue.dispatch.token === p.id && queue.items[0]?.id === p.queueId, "The reserved queue entry needs reconciliation.");
      if (delivered) queue.items.shift();
      delete queue.dispatch; delete p.queueId; queue.version++;
    }
    if (delivered) {
      if (!["start","upgrade","rollover"].includes(p.kind)) s.count++;
      s.installed=true; s.lastDelivery=p.id; s.omissions=p.omissions;
      s.streak=p.target === "INSTANT" ? 0 : s.streak+1;
      if (p.target !== "INSTANT") s.elevated++;
      if (p.prior !== p.target) s.totals.transitions++;
      if (p.explicit && p.target === p.prior && p.target !== "INSTANT") s.totals.renewals++;
      if (p.reminder) s.totals.reminders++;
      if (p.expired) s.totals.expirations++;
      s.phase="output"; s.pending=null; s.due=null;
    } else s.phase="selection";
    record(s,delivered ? "owner confirmed delivery" : "owner verified unsent",now);
  }
  const supportedPages = {url:["https://chatgpt.com/*","https://chat.openai.com/*"]};
  async function signal(type, tabs) {
    const results = await Promise.allSettled(tabs.map(async tab => {
      if(tab.discarded) return;
      try {
        const ack=await chrome.tabs.sendMessage(tab.id,{type},{frameId:0});
        if (type==="AD_FENCE") check(ack?.ok===true,"Reattach the current extension to all open agent tabs before enabling the pilot.");
      } catch(error) {
        if (type==="AD_FENCE" && !/Receiving end does not exist|No tab with id/i.test(error.message)) throw error;
      }
    }));
    const failed = results.find(result => result.status === "rejected");
    if (failed) throw failed.reason;
  }
  const globalHold = resource => ["paused","provider_limit"].includes(resource);
  function chatPolicy(db, url, tabId) {
    let session, identity, awaitingBind = false;
    try {
      const id = identity = AdaptiveQueue.identity(url,tabId);
      session = db.sessions[id.key];
      if (session?.phase==="released") session=null;
      if (!session && id.chat) {
        const landingKey=JSON.stringify([id.origin,id.project,"tab",tabId]);
        awaitingBind=db.sessions[landingKey]?.phase==="uncertain";
      }
    } catch { /* Other ChatGPT routes cannot own a session. */ }
    const automatic=session?.automatic === true;
    return {held:globalHold(db.resource) || (automatic ? (!db.enabled && !session.standardStart) || session.tabId!==tabId : !!session) || awaitingBind,
      automatic, enrollOnStart:!!identity && !db.sessions[identity.key] && !awaitingBind && !globalHold(db.resource),
      modes:globalHold(db.resource) ? [] : allowed(db), enrolled:!!session && !automatic,
      queueable:!!session && !["transferred","stopped"].includes(session.phase)};
  }
  let policyCommit = null, policyRevision = 0;
  async function permission(url, tabId) {
    // Newly opened or navigating documents can miss the initial tab broadcast.
    // A permission read spanning an enrollment must use the committed ledger.
    let db, revision;
    do {
      if (policyCommit) await policyCommit;
      revision=policyRevision;
      db=await read();
    } while (policyCommit || revision!==policyRevision);
    return chatPolicy(db,url,tabId);
  }
  async function recordAutomaticSend(request,sender) {
    check(modes.includes(request.level) && typeof request.receipt==="string" &&
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(request.receipt), "Invalid reasoning observation.");
    return AdaptiveQueue.serial(async () => {
      const tab=await AdaptiveQueue.verifyPage(request,sender);
      const db=await read(), s=db.sessions[AdaptiveQueue.identity(tab.url,tab.id).key];
      check(s?.automatic && s.tabId===tab.id,"Reasoning observation belongs to another conversation.");
      if (s.history.some(entry=>entry.receipt===request.receipt)) return {ok:true};
      const now=Date.now(), level=request.level;
      const counts=s.automaticSends ||= {INSTANT:0,MEDIUM:0,HIGH:0};
      counts[level]++;
      if (modes.includes(s.selected) && level!==s.selected) s.totals.transitions++;
      noteSelection(s,level,now);
      if (level!=="INSTANT") { s.streak++; s.elevated++; }
      s.lastAutomaticSend={level,at:now};
      record(s,"automatic send",now);
      s.history.at(-1).receipt=request.receipt;
      await chrome.storage.local.set({[KEY]:validate(db)});
      return {ok:true};
    });
  }
  chrome.runtime.onMessage.addListener((request,sender,reply)=>{
    if(!["AD_POLICY","AD_START_LOGIC","AD_EFFORT_SENT"].includes(request?.type)) return false;
    (async()=>{
      await initializationPromise;
      if (request.type==="AD_EFFORT_SENT") return recordAutomaticSend(request,sender);
      if (!await isTrustedChatSender(sender) || sender.frameId!==0) throw Error("Untrusted page.");
      const tab=await chrome.tabs.get(sender.tab.id);
      check(new URL(tab.url).pathname===new URL(request.url).pathname && new URL(tab.url).origin===new URL(request.url).origin,"Page changed.");
      if (request.type==="AD_START_LOGIC") {
        const target={url:tab.url.split(/[?#]/)[0],tabId:tab.id,instanceId:request.instanceId,revision:request.revision};
        await HeartbeatScheduler.coordinateAdaptive(()=>changeLocked({target,payload:{op:"automatic",resumeEffort:request.resumeEffort}},DashboardWorker.verifyTarget,true));
        return {ok:true};
      }
      return {ok:true,...await permission(tab.url,tab.id)};
    })().then(reply,error=>reply({ok:false,held:true,error:error.message}));
    return true;
  });
  async function read() {
    const saved=await chrome.storage.local.get([KEY,GATE]);
    if (!Object.hasOwn(saved,KEY)) {
      check(!saved[GATE], "Missing adaptive ledger. Recover the saved state before proceeding.");
      return fresh();
    }
    return validate(saved[KEY]);
  }
  function snapshot(db) {
    return {revision:db.revision,enabled:db.enabled,resource:db.resource,available:db.available,quota:db.quota,
      sessions:Object.values(db.sessions).filter(s=>s.phase!=="released").map(({message,...s})=>({...s,pending:s.pending && {target:s.pending.target,kind:s.pending.kind,reminder:!!s.pending.reminder,expired:!!s.pending.expired}}))};
  }
  function change(request, verify) {
    // Always acquire scheduler before queue, matching the alarm path.
    return HeartbeatScheduler.coordinateAdaptive(()=>changeLocked(request,verify));
  }
  async function changeLocked(request, verify, standardStart=false) {
    return AdaptiveQueue.serial(async () => {
      const db=await read(), payload=request.payload || {}, op=payload.op, t=request.target;
      check(standardStart || request.revision === db.revision,"Adaptive state changed. Refresh and review before repeating this action.");
      const previouslyHeld=globalHold(db.resource);
      const now=Date.now(), snap=await verify(t), identity=AdaptiveQueue.identity(t.url,t.tabId);
      check(snap.contentVersion === chrome.runtime.getManifest().version, "Reattach the current extension before reviewing this agent.");
      const all=(await chrome.storage.local.get(AdaptiveQueue.key))[AdaptiveQueue.key] || {};
      function queueAt(key) {
        const queue=all[key] || {version:0,items:[]};
        check(Number.isSafeInteger(queue.version) && queue.version>=0, "Invalid saved queue version.");
        AdaptiveQueue.validateItems(queue.items);
        return queue;
      }
      if (identity.legacyKey && all[identity.legacyKey]?.items?.length)
        throw Error("Resolve the older temporary conversation queue before starting adaptive work.");
      let key=identity.key, s=db.sessions[key], queue=queueAt(key), prepared;
      if (op === "settings") {
        check(typeof payload.enabled === "boolean" && ["normal","instant","paused","provider_limit"].includes(payload.resource)
          && Array.isArray(payload.available) && payload.available.includes("INSTANT") && payload.available.every(m=>modes.includes(m)), "Invalid adaptive settings.");
        db.enabled=payload.enabled; db.resource=payload.resource; db.available=modes.filter(m=>payload.available.includes(m));
      } else if (op === "automatic") {
        check((standardStart || identity.chat && db.enabled) && !globalHold(db.resource), "Enable adaptive reasoning and select a saved chat.");
        if (standardStart) {
          const ready = payload.resumeEffort
            ? identity.chat && snap.logicPhase === "resuming" && snap.resumeEffort === payload.resumeEffort
              && allowed(db).includes(payload.resumeEffort) && !snap.generating && !snap.hasDraft
            : snap.logicPhase === "starting";
          check(!s && chatPolicy(db,t.url,t.tabId).enrollOnStart && snap.running && snap.mode==="logic" && ready,
            "The chat changed or already has a reasoning session. Review its state before starting.");
        }
        if (s?.automatic) {
          const oldTab=(await chrome.tabs.query(supportedPages)).find(tab=>tab.id===s.tabId);
          check(s.tabId!==t.tabId && (!oldTab || AdaptiveQueue.identity(oldTab.url,oldTab.id).key!==key),
            "This conversation already has an automatic controller in another tab.");
        }
        check(!s || ["automatic","released","stopped"].includes(s.phase) || !s.paused && s.phase==="selection" && ["start","upgrade"].includes(s.pending.kind),
          "Resolve the existing adaptive turn or stop the reviewed session before switching.");
        check((standardStart || !snap.running && !snap.generating && !snap.hasDraft) && !snap.paused && !snap.error && !queue.dispatch && snap.queueReady &&
          !["waiting_user","recovery_paused","update_paused","rolling_over"].includes(snap.logicPhase),
          "Resolve the current run, hold or draft before enabling automatic reasoning.");
        s=s || start(key,t,snap,{...payload,op:"start"},now);
        Object.assign(s,{automatic:true,standardStart,tabId:t.tabId,url:t.url,phase:"automatic",paused:false,pending:null});
        db.sessions[key]=s; record(s,"automatic Logic Mode enabled",now);
      } else if (op === "disable_automatic") {
        check(s?.automatic && s.tabId===t.tabId && !snap.running && !snap.generating && !snap.hasDraft && !queue.dispatch,
          "Stop this conversation and resolve its current draft or delivery first.");
        s.automatic=false; s.phase="released"; record(s,"automatic reasoning disabled",now);
      } else if (op === "quota") {
        const q=payload.observation;
        check(q && typeof q.category === "string" && q.category.trim() && q.category.length <= 80 &&
          ["used","remaining"].includes(q.direction) && Number.isFinite(q.value) && q.value>=0 && q.value<=100 &&
          Number.isSafeInteger(q.at) && q.at>0 && q.at<=now && (q.reset == null || Number.isSafeInteger(q.reset) && q.reset>q.at), "Invalid manual quota observation.");
        db.quota={category:q.category.trim(),direction:q.direction,value:q.value,at:q.at,reset:q.reset ?? null};
      } else if (["start","upgrade","rollover"].includes(op)) {
        check(db.enabled && (!s || s.phase==="released" || op==="start" && s.phase==="stopped" && !s.automatic), "Enable the pilot and choose a new adaptive destination.");
        check(!queue.dispatch && !snap.hasDraft, "Review the pending queue or draft first.");
        const priorHistory=s?.history || [];
        s=start(key,t,snap,payload,now);
        if (op==="upgrade" && snap.limit>0 && Number.isSafeInteger(snap.count)) {
          check(snap.count < snap.limit, "The existing follow-up limit was reached.");
          s.limit=snap.limit; s.count=snap.count;
        }
        s.history=[...priorHistory,...s.history].slice(-40); assertActive(db,s,snap);
        if (op === "rollover") {
          const old=db.sessions[payload.source];
          check(old && identity.project && old.phase !== "uncertain" && !old.paused &&
            ["output","idle"].includes(old.phase) && !old.pending && !queue.items.length &&
            identity.project === AdaptiveQueue.identity(old.url,old.tabId).project && new URL(old.url).origin === identity.origin &&
            old.count < old.limit, "Choose a verified source in the same project with no pending delivery or hold.");
          const prior=queueAt(old.key);
          check(!prior.dispatch, "Reconcile the source queue first.");
          queue.items=prior.items; queue.version++; all[old.key]={version:prior.version+1,items:[]};
          s.sourceUrl=old.url; s.checkpoint=old.summary; s.message=old.message; s.count=old.count; s.limit=old.limit; old.phase="transferred"; record(old,"rollover",now);
        }
        db.sessions[key]=s;
      } else if (op === "bind") {
        const old=db.sessions[payload.source];
        check(!s && identity.chat && old?.tabId === t.tabId && old.phase==="uncertain" &&
          AdaptiveQueue.identity(old.url,old.tabId).chat == null && AdaptiveQueue.identity(old.url,old.tabId).project===identity.project &&
          new URL(old.url).origin===identity.origin && !queue.items.length && !queue.dispatch, "The landing-page session could not be bound to this saved conversation.");
        queue=queueAt(old.key); all[old.key]={version:queue.version+1,items:[]};
        delete db.sessions[old.key]; old.key=key; old.url=t.url; db.sessions[key]=old; s=old; record(old,"owner confirmed saved conversation",now);
      } else {
        check(s && !s.automatic, "Use the regular Logic Mode controls for automatic reasoning.");
        if (op==="pause" || op==="decline") {s.paused=true;record(s,op,now);}
        else if (op==="stop") {s.paused=true;if(s.phase!=="uncertain"){s.phase="stopped";s.pending=null;} else s.stopAfterReceipt=true;record(s,op,now);}
        else if (op==="resume") {check(db.enabled && !snap.running && !snap.paused && !snap.error && !s.stopAfterReceipt && !["stopped","transferred"].includes(s.phase),"Resolve the existing hold first.");s.paused=false;record(s,"owner resumed",now);}
        else if (op==="observe") {
          check(s.phase!=="uncertain","Reconcile the prepared message before changing its mode observation.");
          noteSelection(s,payload.observed,now); record(s,"owner observed selection",now);
          if(s.reconcile && modes.includes(s.selected)) renewal(s,s.reconcile.mode,db,s.reconcile.kind);
          else if(s.phase==="selection" && s.pending.kind==="continue" && !s.pending.expired && modes.includes(s.selected))
            renewal(s,s.pending.explicit ?? null,db,"continue");
        }
        else if (op==="delivered" || op==="unsent") {
          receipt(s,op==="delivered",queue,now);
          if(s.stopAfterReceipt){s.phase="stopped";s.pending=null;s.stopAfterReceipt=false;}
        } else {
          assertActive(db,s,snap);
          if(op==="output") observeOutput(s,payload,db,now);
          else if(op==="due") {
            check(s.phase==="wait" && now>=s.due,"The external wait is still running.");
            renewal(s,null,db,"status");
          } else if(op==="heartbeat") {
            check(s.phase==="idle" && (snap.heartbeat ? snap.heartbeat.enabled && !["paused","disabled","blocked"].includes(snap.heartbeat.phase) &&
              (!snap.heartbeat.nextRunAt || snap.heartbeat.nextRunAt<=now) : now>=s.due), "There is no eligible new cycle.");
            const prompt=String(payload.prompt || "").trim();
            check(prompt && prompt.length<=4000,"Enter the authorized heartbeat task.");
            s.count=0;intent(s,"INSTANT","heartbeat",{prompt,scheduleId:snap.heartbeat?.id});
          } else if(op==="answered") {
            check(s.phase==="input","There is no pending input request.");s.phase="output";s.brief="";record(s,"owner supplied input",now);
          } else if(op==="prepare") {
            if (s.phase==="selection" && payload.observed!==s.pending.target) {
              s.totals.confirmationFailures++;
              record(s,"requested selection unconfirmed",now);
              db.revision++;
              await chrome.storage.local.set({[KEY]:validate(db)});
              throw Error("Select the exact requested and permitted mode in ChatGPT and confirm it.");
            }
            prepared=prepare(db,s,snap,payload,queue,now);
          }
          else throw Error("Unknown adaptive action.");
        }
      }
      // One storage write commits queue reservations, decision and dispatch fence together.
      const finalSnapshot = await verify(t);
      if (op === "prepare") {
        assertActive(db,s,finalSnapshot);
        check(!finalSnapshot.hasDraft && finalSnapshot.queueReady && finalSnapshot.capabilities?.start_logic!==false, "The composer or queue changed during preparation.");
        checkHeartbeat(s.pending,finalSnapshot.heartbeat);
      }
      const schedule=s && await HeartbeatScheduler.adaptiveSchedule(op,s,t,payload.source);
      db.revision++;
      validate(db);
      if (all[key] || queue.version || queue.items.length) all[key]=queue;
      check(JSON.stringify(db).length<=1800000 && JSON.stringify(all).length<=2000000, "Local adaptive or queue storage is full.");
      const holdChanged = previouslyHeld !== globalHold(db.resource);
      const enrolling = ["automatic","disable_automatic","start","upgrade","rollover","bind"].includes(op);
      const settingsChanged = op==="settings" && Object.values(db.sessions).some(entry=>entry.automatic);
      const affectedKeys = new Set([key,payload.source]);
      const affected = tab => {
        if (holdChanged) return true;
        if (settingsChanged) return chatPolicy(db,tab.url,tab.id).automatic;
        if (tab.id===t.tabId) return true;
        try { return affectedKeys.has(AdaptiveQueue.identity(tab.url,tab.id).key); }
        catch { return false; }
      };
      // Fence only the conversations affected by this change, except for an explicit profile hold.
      let tabs = [], releasePolicy;
      if (enrolling || holdChanged || settingsChanged) policyCommit=new Promise(resolve=>{releasePolicy=resolve;});
      try {
        if (op!=="settings" || holdChanged || settingsChanged) tabs=(await chrome.tabs.query(supportedPages)).filter(affected);
        if (enrolling || settingsChanged || holdChanged && globalHold(db.resource)) {
          await signal("AD_FENCE",tabs);
          if (enrolling) await verify(t);
        }
        await chrome.storage.local.set({[KEY]:db,[AdaptiveQueue.key]:all,[GATE]:{revision:db.revision},...schedule?.storage});
        if (schedule) await schedule.refresh();
      } finally {
        if (releasePolicy) {policyRevision++;policyCommit=null;releasePolicy();}
        await signal("AD_REFRESH",tabs);
      }
      return {ok:true,adaptive:snapshot(db),prepared};
    });
  }
  // The existing scheduler owns alarms. A due slot can stage a local intent
  // but can never select a model, wake a paused agent or deliver a message.
  function scheduled(schedule, slot) {
    return AdaptiveQueue.serial(async () => {
      const db=await read();
      const s=db.sessions[AdaptiveQueue.identity(schedule.url,schedule.tabId).key];
      if (!chatPolicy(db,schedule.url,schedule.tabId).held) return false;
      if (db.enabled && s?.phase==="idle" && !s.paused && !["paused","provider_limit"].includes(db.resource)
        && schedule.enabled && !schedule.suspendUntilIdle && !["paused","disabled","blocked"].includes(schedule.phase)
        && (s.slot?.id!==schedule.id || s.slot.at!==slot)) {
        s.slot={id:schedule.id,at:slot}; s.count=0;
        if (Number.isInteger(schedule.limit) && schedule.limit>=1 && schedule.limit<=1000) s.limit=schedule.limit;
        if (schedule.message) s.message=schedule.message;
        intent(s,"INSTANT","heartbeat",{prompt:schedule.prompt, scheduleId:schedule.id});
        record(s,"heartbeat due",Date.now()); db.revision++;
        await chrome.storage.local.set({[KEY]:validate(db)});
      }
      return true;
    });
  }
  async function backup() {
    return AdaptiveQueue.serial(async () => ({
      kind:"threadlamp-adaptive-recovery-v1",
      savedAt:Date.now(),
      records:await chrome.storage.local.get([KEY,GATE,AdaptiveQueue.key,"logicHeartbeatSchedules"])
    }));
  }
  async function diagnostics() {
    try {
      const db=await read(), sessions=Object.values(db.sessions);
      return {readable:true, enabled:db.enabled, sessions:sessions.length,
        uncertain:sessions.filter(s=>s.phase==="uncertain").length,
        protocolErrors:sessions.reduce((n,s)=>n+s.totals.protocolErrors,0),
        confirmationFailures:sessions.reduce((n,s)=>n+s.totals.confirmationFailures,0)};
    } catch { return {readable:false}; }
  }
  async function transferAutomatic(rollover, tab) {
    return AdaptiveQueue.serial(async () => {
      const db=await read();
      const from=AdaptiveQueue.identity(rollover.sourceUrl,rollover.sourceTabId);
      const to=AdaptiveQueue.identity(tab.url,tab.id);
      const source=db.sessions[from.key];
      check(source?.automatic && source.tabId===rollover.sourceTabId, "The source conversation no longer owns automatic reasoning.");
      check(from.project && from.project===to.project && from.origin===to.origin && to.chat && from.key!==to.key && !db.sessions[to.key],
        "Automatic reasoning could not be bound to the saved destination.");
      const next={...source,key:to.key,url:tab.url,tabId:tab.id,history:[]};
      record(next,"automatic handoff",Date.now());
      source.automatic=false; source.phase="transferred";
      db.sessions[to.key]=next; db.revision++;
      await chrome.storage.local.set({[KEY]:validate(db)});
      const affected=(await chrome.tabs.query(supportedPages)).filter(t=>{
        try {return [from.key,to.key].includes(AdaptiveQueue.identity(t.url,t.id).key);}
        catch {return false;}
      });
      await signal("AD_REFRESH",affected);
    });
  }
  async function bindStandardStart(previous,current,tab) {
    const db=await read(), session=db.sessions[previous.key];
    if (!session?.standardStart || !session.automatic) return {};
    check(!previous.chat && current.chat && previous.origin===current.origin && previous.project===current.project &&
      session.tabId===tab.id && !db.sessions[current.key], "The new chat already has a reasoning session or its owner changed.");
    delete db.sessions[previous.key];
    session.key=current.key; session.url=tab.url;
    db.sessions[current.key]=session; db.revision++;
    return {[KEY]:validate(db)};
  }
  globalThis.AdaptiveWorker={bindStandardStart,permission,transferAutomatic,read:async()=>snapshot(await read()),change,scheduled,backup,diagnostics};
})();
