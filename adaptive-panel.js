/* Copyright (c) 2026 Phosphoros Research and contributors. SPDX-License-Identifier: MPL-2.0 */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const phaseText = {selection:"Waiting for mode confirmation", uncertain:"Check whether the prepared message was sent",
    output:"Waiting for a completed response",wait:"Waiting for a status check",idle:"Cycle complete",
    input:"Waiting for owner input",protocol:"Review the response marker",stopped:"Stopped",transferred:"Continued in another chat"};
  const stamp = ms => ms ? new Date(ms).toLocaleString() : "unknown";
  let db, agent, session, signature, pending = false, submit, refresh, displayed, lastSettings, review;
  function element(tag,text) {const node=document.createElement(tag);node.textContent=text;return node;}
  function options(select, entries) {
    const before=select.value;
    select.replaceChildren(...entries.map(([value,title])=>{const o=element("option",title);o.value=value;return o;}));
    if (entries.some(([v])=>v===before)) select.value=before;
  }
  function local() {return !globalThis.LanDashboardAPI;}
  function render(next, selected, agents=[]) {
    db=next;agent=selected;
    const key=agent && JSON.stringify([agent.tabId,agent.instanceId,agent.url]);
    if (signature!==key) {
      signature=key; displayed=null; $("adaptive-input").value=""; $("adaptive-check").checked=false;
      $("adaptive-feedback").textContent=""; $("adaptive-prepared").value="";
    }
    $("tab-adaptive").hidden=!db;
    if (!db || !agent) return;
    if(db.error) {
      $("adaptive-local").hidden=true; $("adaptive-state").textContent=db.error; $("adaptive-message").hidden=true;
      $("adaptive-prepared").value=""; displayed=null; return;
    }
    session=db.sessions.find(s=>s.key===agent.adaptiveKey || s.url===agent.url &&
      (s.tabId===agent.tabId || /\/c\//.test(agent.url) && !agent.url.includes("local-chatgpt")));
    const state=session, automatic=state?.automatic === true, now=Date.now();
    const policyHold = ["paused","provider_limit"].includes(db.resource);
    const levels=db.sessions.filter(s=>!["transferred","stopped"].includes(s.phase)).map(s=>{
      if (!s.automatic) return s.selected;
      const picker=agents.find(a=>a.online && a.adaptiveKey===s.key && a.tabId===s.tabId)?.selectedEffort;
      return ["EXTRA HIGH","PRO"].includes(picker) ? "ABOVE_CEILING" : picker || "UNKNOWN";
    });
    const counts=Object.fromEntries(["INSTANT","MEDIUM","HIGH","UNKNOWN","ABOVE_CEILING"].map(m=>[m,levels.filter(level=>level===m).length]));
    if (!counts.ABOVE_CEILING) delete counts.ABOVE_CEILING;
    $("adaptive-overview").textContent=(policyHold ? "Profile hold ("+db.resource+"). " : db.enabled ? "" : "Dashboard enrollment off. ") + Object.entries(counts).map(([m,n])=>m+" "+n).join(" · ") + " · Pending "+db.sessions.filter(s=>s.pending).length+
      " · Automatic "+db.sessions.filter(s=>s.automatic).length+" · Assisted holds "+db.sessions.filter(s=>!s.automatic && (s.paused || ["input","uncertain","protocol","stopped"].includes(s.phase) || s.selected==="ABOVE_CEILING" || !db.enabled || ["paused","provider_limit"].includes(db.resource))).length+
      " · Elevated for 3+ turns "+db.sessions.filter(s=>!["transferred","stopped"].includes(s.phase) && s.streak>=3).length;
    $("adaptive-state").textContent= automatic ? [
      "Current picker: "+(agent.online && agent.tabId===state.tabId && agent.selectedEffort || "unavailable"),
      state.lastAutomaticSend ? "Last automatic send: "+state.lastAutomaticSend.level+" at "+stamp(state.lastAutomaticSend.at) : "No automatic send recorded yet.",
      ["INSTANT","MEDIUM","HIGH"].map(level=>level+" "+(state.automaticSends?.[level] || 0)).join(" · ")+" recorded sends",
      "Consecutive elevated sends: "+state.streak
    ].join("\n") : state ? [
      state.paused ? "Paused by owner" : phaseText[state.phase], "Baseline Instant. Selected "+state.selected+
        (state.observedAt ? " (owner confirmed "+stamp(state.observedAt)+")" : "")+". Backend effort unknown.",
      "Requested "+(state.pending?.target || "none")+" · Omitted renewals "+state.omissions+" · Elevated streak "+state.streak+" · Total elevated "+state.elevated,
      "Selected since "+stamp(state.since)+" · Last explicit request "+(state.lastRequest?.mode || "none")+" · Follow-ups "+state.count+"/"+state.limit,
      state.phase==="selection" && state.count>=state.limit ? "Follow-up limit reached. No further message can be prepared." : "",
      state.pending && (!db.available.includes(state.pending.target) || db.resource==="instant" && state.pending.target!=="INSTANT") ? "Requested mode unavailable under current profile settings." : "",
      "Confirmed renewals "+state.totals.renewals+" · Mode changes "+state.totals.transitions+" · Reminders "+state.totals.reminders+" · Expirations "+state.totals.expirations+" · Protocol errors "+state.totals.protocolErrors+" · Failed confirmations "+state.totals.confirmationFailures,
      state.pending?.reminder ? "Grace continuation. Another omission expires elevated effort." : state.pending?.expired ? "Elevated allocation expired. Confirm Instant to continue." : "",
      state.selected==="ABOVE_CEILING" ? "Manual setting above High. Select a permitted mode before managed work." : "",
      state.due ? "Next eligible check "+stamp(state.due) : "", state.reason,state.brief,state.summary
    ].filter(Boolean).join("\n") : "This conversation has no adaptive session.";
    $("adaptive-history").textContent=(state?.history || []).slice(-10).reverse().map(h=>stamp(h.at)+" · "+h.event+" · "+h.mode).join("\n") || "No decisions yet.";
    $("adaptive-quota-view").textContent=db.quota ? db.quota.category+" · "+db.quota.value+"% "+db.quota.direction+" · Owner observation "+stamp(db.quota.at)+
      (now-db.quota.at>3600000 ? " (stale)" : "")+" · Reset "+stamp(db.quota.reset) : "Allowance unknown.";
    $("adaptive-local").hidden=!local(); $("adaptive-remote").hidden=local();
    if (lastSettings!==db.revision) {
      $("adaptive-enabled").checked=db.enabled;$("adaptive-resource").value=db.resource;
      for(const mode of ["MEDIUM","HIGH"]) $("adaptive-"+mode).checked=db.available.includes(mode);
      lastSettings=db.revision;
    }
    if (review && (review.key!==key || review.revision!==db.revision || review.page!==agent.revision)) {
      $("adaptive-check").checked=false; review=null;
    }
    const active=db.enabled && !["paused","provider_limit"].includes(db.resource) && !state?.paused;
    const permitted=active && !agent.running && !agent.paused && !agent.error && !agent.generating;
    const manual=$("adaptive-manual");
    manual.hidden=automatic;
    if (state && !automatic && !manual.dataset.session) {manual.open=true;manual.dataset.session=state.key;}
    if (!state) delete manual.dataset.session;
    $("adaptive-run").hidden=!automatic || state.tabId!==agent.tabId;
    const phases = {
      automatic:(!automatic || state.tabId!==agent.tabId) && db.enabled && !policyHold && !agent.running && !agent.paused && !agent.generating && !agent.hasDraft && !agent.error && /\/c\//.test(agent.url) &&
        (!state || automatic || state.phase==="stopped" || state.phase==="selection" && ["start","upgrade"].includes(state.pending?.kind)),
      disable_automatic:automatic && state.tabId===agent.tabId && !agent.running && !agent.generating && !agent.hasDraft,
      start:(!state || state.phase==="stopped") && db.enabled && !agent.running && !agent.paused && !agent.error && !agent.generating, upgrade:!state && permitted, rollover:!state && permitted,
      bind:!state && /\/c\//.test(agent.url), pause:state && !state.paused, decline:state?.phase==="selection" && !state.paused,
      stop:state && !["stopped","transferred"].includes(state.phase),resume:state?.paused && !["stopped","transferred"].includes(state.phase),
      output:permitted && ["output","protocol"].includes(state?.phase),observe:!!state && state.phase!=="uncertain",prepare:permitted && state?.phase==="selection" && state.count<state.limit && db.available.includes(state.pending.target) && (db.resource!=="instant" || state.pending.target==="INSTANT"),
      delivered:state?.phase==="uncertain",unsent:state?.phase==="uncertain",answered:permitted && state?.phase==="input",
      due:permitted && state?.phase==="wait" && state.due<=now,heartbeat:permitted && state?.phase==="idle"
    };
    for (const b of $("adaptive-local").querySelectorAll("[data-adaptive]")) {
      const op=b.dataset.adaptive;
      b.hidden=Object.hasOwn(phases,op) && !phases[op];b.disabled=pending || !agent.online;
    }
    options($("adaptive-source"),[["","Select a source session"],...db.sessions.filter(s=>s!==state).map(s=>[s.key,s.url])]);
    $("adaptive-message").hidden=!displayed || displayed.rev!==db.revision || state?.phase!=="uncertain" || state.paused || !active;
    if ($("adaptive-message").hidden) {$("adaptive-prepared").value="";displayed=null;}
  }
  function setup(request,refreshDashboard) {
    submit=request;refresh=refreshDashboard;
    $("adaptive-backup").addEventListener("click",async()=>{
      if (!local()) return;
      const button=$("adaptive-backup"), input=$("adaptive-passphrase");
      const passphrase=input.value;
      if(passphrase.length<12){$("adaptive-feedback").textContent="Enter a backup passphrase of at least 12 characters.";return;}
      button.disabled=true;
      try {
        const response=await submit("DB_ADAPTIVE_BACKUP",{});
        const encrypted=await SettingsBackup.encryptSnapshot(response.snapshot,passphrase);
        const url=URL.createObjectURL(new Blob([JSON.stringify(encrypted)],{type:"application/json"}));
        const link=document.createElement("a");
        link.href=url;link.download="threadlamp-adaptive-"+new Date().toISOString().slice(0,10)+".encrypted.json";
        link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
        $("adaptive-feedback").textContent="Encrypted recovery copy downloaded.";
      } catch(error){$("adaptive-feedback").textContent=error.message;}
      finally{input.value="";button.disabled=false;}
    });
    $("adaptive-check").addEventListener("change",()=>{
      review=$("adaptive-check").checked && db && agent ? {key:signature,revision:db.revision,page:agent.revision} : null;
    });
    $("adaptive-local").addEventListener("click",async event=>{
      const op=event.target.closest("[data-adaptive]")?.dataset.adaptive;
      if (!op || pending || !agent?.online) return;
      const bound=signature, source=$("adaptive-source").value, observed=$("adaptive-observed").value;
      const payload={op,observed,source};
      const checked=$("adaptive-check").checked;
      if (["prepare","delivered","unsent","answered","bind","rollover","output"].includes(op) && !checked) {
        $("adaptive-feedback").textContent="First verify the selected chat and action, then check the confirmation box.";return;
      }
      if(op==="settings") Object.assign(payload,{enabled:$("adaptive-enabled").checked, resource:$("adaptive-resource").value,
        available:["INSTANT",...["MEDIUM","HIGH"].filter(m=>$("adaptive-"+m).checked)]});
      if(op==="quota") Object.assign(payload,{observation:{category:$("adaptive-category").value,direction:$("adaptive-direction").value,
        value:$("adaptive-value").valueAsNumber,at:Date.now(),reset:Date.parse($("adaptive-reset").value)||null}});
      if(op==="output") payload.text=$("adaptive-input").value;
      if(op==="heartbeat") payload.prompt=$("adaptive-input").value;
      if(["upgrade","start","rollover"].includes(op)) {payload.limit=Number($("limit").value);payload.message=$("message").value;}
      const target={tabId:agent.tabId,url:agent.url,instanceId:agent.instanceId,revision:agent.revision};
      const rev=db.revision;
      pending=true;render(db,agent);
      try {
        const r=await submit("DB_ADAPTIVE",{payload,target,revision:rev});
        if(bound===signature) {
          $("adaptive-input").value="";$("adaptive-check").checked=false;$("adaptive-observed").value="";
          $("adaptive-feedback").textContent=op==="automatic" ? "Automatic reasoning enabled. Start or resume Logic Mode for this chat." : r.prepared ? "Verify the mode once more and submit this message in the selected chat." : "Saved.";
          displayed=r.prepared ? {rev:r.adaptive.revision} : null;
          $("adaptive-prepared").value=r.prepared || "";
          render(r.adaptive,agent);
        }
      } catch(e){if(bound===signature)$("adaptive-feedback").textContent=e.message;}
      finally {pending=false;await refresh();if(db)render(db,agent);}
    });
  }
  globalThis.AdaptivePanel={render,setup};
})();
