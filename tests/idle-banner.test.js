/* Copyright (c) 2026 Phosphoros Research and contributors.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 * SPDX-License-Identifier: MPL-2.0 */
"use strict";
const assert = require("node:assert/strict");
const { fixture } = require("./delivery-timeout.test.js");
const { visibleElement } = require("./rollover.test.js");

async function idle(schedule) {
  const f = fixture(["idle"]);
  f.hide();
  f.assistant().textContent = "Cycle finished.\n[[LOGIC:IDLE]]";
  if (schedule) f.api.configureHeartbeat(schedule);
  f.api.updateOverlay();
  const original = f.api.getOverlayForTest();
  original.shadowRoot.querySelector(".prompt-input").value = "Unfinished banner draft";
  await f.run();
  assert.equal(f.api.getOverlayForTest(), original, "retain the existing banner and editor");
  return f;
}

async function manualResumeTests() {
  for (const scenario of ["idle", "draft", "newer-user", "changed-before-send"]) {
    const f = fixture(["idle"]); f.hide();
    f.api.state.running = false;
    f.assistant().textContent = "Cycle finished.\n[[LOGIC:IDLE]]";
    if (scenario === "draft") f.composer.innerText = f.composer.textContent = "Unsent draft";
    if (scenario === "changed-before-send") {
      f.setWriter((editor, text) => {
        editor.innerText = editor.textContent = text;
        f.setSelector("button[data-testid='send-button']", [f.send]);
        f.assistant().textContent = "Choose a source.\n[[LOGIC:USER_INPUT]]";
        return true;
      });
    }
    if (scenario === "newer-user") {
      f.newUser();
      f.onTick(() => {
        f.assistant().rank = 5;
        f.assistant().textContent = "New work finished.\n[[LOGIC:IDLE]]";
      });
    }
    f.api.resumeLogicMode("Check due work", 5);
    f.api.resumeLogicMode("Check due work", 5);
    for (let i = 0; f.api.state.running && i < 150; i++) await new Promise(setImmediate);
    assert.equal(f.api.state.running, false, scenario);
    assert.deepEqual(f.sends, scenario === "idle" ? ["Check due work"] : [], scenario);
    if (scenario === "idle") assert.equal(f.api.state.count, 1);
    if (scenario === "draft") assert.equal(f.composer.textContent, "Unsent draft");
  }
}

async function runTests() {
  await manualResumeTests();
  const paused = await idle({id:"scheduled-chat",url:"https://chatgpt.com/c/timeout-chat",enabled:true,phase:"paused"});
  assert.equal(paused.api.state.logicPhase, "idle");
  assert.equal(paused.api.state.running, false);
  assert.match(paused.api.state.detail, /Heartbeat is paused/);
  assert.deepEqual(paused.sends, []);
  assert.ok(!paused.requests.some(r => r.type==="HB_STATE" && ["sleeping","blocked"].includes(r.phase)));
  let f = await idle();
  let shadow = f.api.getOverlayForTest().shadowRoot;
  assert.equal(f.api.state.running, false, "IDLE must still stop automatic messages");
  assert.equal(f.api.state.mode, "logic");
  assert.equal(f.api.state.logicPhase, "idle");
  assert.deepEqual(f.sends, []);
  assert.match(shadow.querySelector(".headline").textContent, /Logic mode · Idle/);
  assert.equal(shadow.querySelector(".pause").textContent, "Start next cycle");
  assert.equal(shadow.querySelector(".pause").hidden, false);
  assert.equal(shadow.querySelector(".stop").hidden, false);
  assert.equal(shadow.querySelector(".toggle-prompt").hidden, false);
  assert.equal(shadow.querySelector(".prompt-input").value, "Unfinished banner draft");

  assert.equal(f.api.queueAdditionalPrompt("Use this in the next cycle."), true);
  assert.deepEqual(f.sends, [], "queueing must not wake IDLE");
  shadow.querySelector(".pause").handlers.click();
  for (let i = 0; f.api.state.running && i < 100; i++) await new Promise(setImmediate);
  assert.equal(f.api.state.running, false);
  assert.deepEqual(f.sends, [
    "Configured followup\n\nAdditional instructions from the user for this round:\nUse this in the next cycle."
  ], "Start next cycle sends exactly one configured follow-up with the queued instruction");
  assert.equal(f.api.getQueuedPromptForTest(), null);
  assert.equal(f.api.state.count, 1, "the follow-up counts toward the new cycle limit");
  assert.ok(f.api.getOverlayForTest());

  f = await idle();
  shadow = f.api.getOverlayForTest().shadowRoot;
  f.composer.innerText = f.composer.textContent = "Manual draft";
  shadow.querySelector(".pause").handlers.click();
  assert.equal(f.api.state.running, false);
  assert.deepEqual(f.sends, []);
  assert.equal(f.composer.textContent, "Manual draft");
  assert.match(f.api.state.detail, /Clear or send your draft/);

  f = await idle();
  f.setSelector("button[data-testid='stop-button']", [visibleElement("Stop")]);
  f.api.getOverlayForTest().shadowRoot.querySelector(".pause").handlers.click();
  assert.equal(f.api.state.running, false);
  assert.deepEqual(f.sends, [], "do not start during generation");

  f = await idle();
  shadow = f.api.getOverlayForTest().shadowRoot;
  f.api.queueAdditionalPrompt("Do not send after Stop");
  shadow.querySelector(".stop").handlers.click();
  assert.equal(f.api.state.running, false);
  assert.equal(f.api.state.mode, "idle");
  assert.ok(f.api.getOverlayForTest(), "retain the saved queue for review after Stop");
  assert.equal(f.api.getQueuedPromptForTest().text, "Do not send after Stop");
  assert.deepEqual(f.sends, [], "Stop on an idle cycle only closes local controls");

  f = await idle();
  shadow = f.api.getOverlayForTest().shadowRoot;
  f.window.location = new URL("https://chatgpt.com/c/different-chat");
  shadow.querySelector(".pause").handlers.click();
  assert.deepEqual(f.sends, [], "an old banner cannot start a cycle in another chat");
  f.api.updateQuickActions();
  assert.equal(f.api.getOverlayForTest(), null);
  assert.equal(f.api.state.mode, "idle");

  f = await idle();
  shadow = f.api.getOverlayForTest().shadowRoot;
  f.window.location = new URL("https://chatgpt.com/c/different-chat");
  shadow.querySelector(".stop").handlers.click();
  assert.equal(f.api.getOverlayForTest(), null);
  assert.deepEqual(f.sends, [], "Stop on a stale idle banner must not send in another chat");
  f = fixture();
  f.hide();
  f.api.failSendsForTest();
  await f.run();
  assert.equal(f.api.state.running, false);
  assert.ok(f.api.getOverlayForTest(), "a fatal same-chat error stays visible");
  shadow = f.api.getOverlayForTest().shadowRoot;
  assert.match(shadow.querySelector(".detail").textContent, /Send button is unavailable/);
  assert.equal(shadow.querySelector(".dismiss").hidden, false);
  shadow.querySelector(".dismiss").handlers.click();
  assert.equal(f.api.getOverlayForTest(), null);
  assert.deepEqual(f.sends, [], "dismissing a notice never sends");

  f = fixture();
  f.hide();
  f.api.state.count = f.api.state.limit;
  await f.run();
  assert.equal(f.api.state.running, false);
  assert.ok(f.api.getOverlayForTest(), "limit shutdown stays visible");
  assert.match(f.api.state.detail, /5-message limit/);
  assert.equal(f.sends.length, 1, "only the shutdown instruction is sent");
  console.log("idle banner tests passed");
}

runTests().catch(error => { console.error(error); process.exitCode = 1; });
