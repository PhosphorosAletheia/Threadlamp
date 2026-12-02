/* Copyright (c) 2026 Phosphoros Research and contributors.
 * SPDX-License-Identifier: MPL-2.0 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { fixture } = require("./delivery-timeout.test.js");
const protocol = require("../lan-protocol.js");

test("the same run draws a fresh delay for each send, including both endpoints", async () => {
  const draws = [0, 0.5, 1 - Number.EPSILON];
  const page = fixture([], {sendDelayRandom: () => draws.shift()});
  let elapsed = 0;
  page.onTick(now => { elapsed = now; });
  for (const seconds of [15, 38, 60]) {
    const start = elapsed;
    assert.equal(await page.api.waitBeforeSend(1), true);
    assert.equal(elapsed - start, seconds * 1000);
  }
  assert.equal(draws.length, 0);
});

test("composer Continue and Status send once as soon as Send is ready", async () => {
  for (const prompt of ["continue", "status"]) {
    let draws = 0, elapsed = 0;
    const page = fixture([], {sendDelayRandom: () => { draws++; return 0; }});
    page.hide();
    page.api.state.running = false;
    page.onTick(time => { elapsed = time; });
    await page.api.sendQuickPrompt(prompt);
    assert.deepEqual(page.sends, [prompt]);
    assert.equal(draws, 0);
    assert.equal(elapsed, 0);
  }
});

test("Logic Mode and dashboard sends wait before clicking", async () => {
  for (const path of ["logic", "dashboard"]) {
    let draws = 0, now = 0;
    const page = fixture([], {sendDelayRandom: () => { draws++; return 1 - Number.EPSILON; }});
    page.hide();
    page.api.state.running = path === "logic";
    const displays = [];
    page.onTick(time => {
      now = time;
      const countdown = page.api.dashboardSnapshot().sendCountdown;
      if (countdown) displays.push(page.api.getOverlayForTest()?.shadowRoot.querySelector(".detail").textContent);
    });
    const click = page.send.click;
    page.send.click = () => {
      assert.ok(now >= 60000, path);
      click();
    };
    if (path === "logic") await page.api.submitMessage(1, "Continue", "Sending");
    else {
      const target = page.api.dashboardSnapshot();
      assert.equal((await page.api.executeDashboardCommand({target, action:"status", commandId:"delay-success"})).ok, true);
    }
    assert.equal(displays[0], "Sending in 1:00…", path);
    assert.ok(displays.includes("Sending in 0:01…"), path);
    assert.equal(page.api.dashboardSnapshot().sendCountdown, "", path);
    assert.equal(draws, 1, path);
    assert.equal(page.sends.length, 1, path);
  }
});

test("an edited draft during the delay is preserved for both delayed send paths", async () => {
  for (const path of ["logic", "dashboard"]) {
    const page = fixture([], {sendDelayRandom: () => 0});
    page.hide();
    page.api.state.running = path === "logic";
    page.onTick(now => {
      if (now >= 5000) page.composer.innerText = page.composer.textContent = "Manual edit";
    });
    if (path === "logic") {
      await assert.rejects(page.api.submitMessage(1, "Continue", "Sending"), /draft changed/);
    } else {
      const target = page.api.dashboardSnapshot();
      const result = await page.api.executeDashboardCommand({target, action:"status", commandId:"delay-edit"});
      assert.equal(result.ok, false);
      assert.match(result.error, /draft changed/);
    }
    assert.equal(page.composer.textContent, "Manual edit", path);
    assert.deepEqual(page.sends, [], path);
  }
});

test("a stopped run or a changed assistant response cannot complete a delayed send", async () => {
  for (const change of ["stop", "newReply"]) {
    const page = fixture([], {sendDelayRandom: () => 0});
    page.hide();
    page.onTick(now => {
      if (now < 5000) return;
      if (change === "stop") page.api.state.runId = 2;
      else page.assistant().textContent = "[[LOGIC:USER_INPUT]]";
    });
    const pending = page.api.submitMessage(1, "Continue", "Sending");
    if (change === "stop") assert.equal(await pending, false);
    else await assert.rejects(pending, /conversation changed/);
    assert.deepEqual(page.sends, []);
  }
});

test("dashboard callers allow the full delay only for commands that await a chat send", () => {
  for (const action of ["reply", "approve", "continue", "status"]) {
    assert.equal(protocol.sendDelayAllowance({type:"DB_COMMAND",action}), 60000);
  }
  assert.equal(protocol.sendDelayAllowance({type:"DB_COMMAND",action:"stop"}), 0);
  assert.equal(protocol.sendDelayAllowance({type:"DB_LIST"}), 0);
});
