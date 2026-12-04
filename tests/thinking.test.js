/* Copyright (c) 2026 Phosphoros Research and contributors.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 * SPDX-License-Identifier: MPL-2.0 */
"use strict";
const assert = require("node:assert/strict");
const { contentHarness, visibleElement } = require("./rollover.test.js");
const project = "g-p-0123456789abcdef0123456789abcdef-job-search";

const { installPicker } = require("./model-picker-fixture.js");
function fixture(options) {
  const h = contentHarness();
  h.window.location = new URL(`https://chatgpt.com/g/${project}`);
  Object.assign(h.api.state, {running:true, mode:"logic", runId:1, limit:5});
  const composer = visibleElement();
  h.setSelector("#prompt-textarea", [composer]);
  const picker = installPicker(h, composer, options);
  const send = visibleElement("Send");
  send.click = () => { picker.events.push("send"); composer.innerText = composer.textContent = ""; };
  h.setSelector("button[data-testid='send-button']", [send]);
  const requests = [];
  h.setRequestHandler(async request => { requests.push(request); return {ok:true, enabled:false}; });
  h.api.prepareThinkingSendForTest(composer);
  return Object.assign(h, picker, {composer, send, requests,
    controls(value) { picker.form.querySelectorAll = () => value; },
    ensure: () => h.api.ensureHandoffModel(1, composer, "", `https://chatgpt.com/g/${project}`, project, 1),
    run: () => h.api.runLogicMode(1, false, "Continuation prompt", "Starting", {previousTitle:"Old chat", failureId:"handoff", projectSegment:project})
  });
}

function paragraphNodes(text) {
  return text.split("\n").map(line => ({
    nodeType: 1, tagName: "P", getAttribute: () => null,
    childNodes: line ? [{ nodeType: 3, nodeValue: line }] : [{ nodeType: 1, tagName: "BR", getAttribute: () => null, childNodes: [] }]
  }));
}

(async () => {
  for (const outcome of ["settled","wrong","ownership changed"]) {
    let now=0, reads=0;
    const h=contentHarness({Date:class extends Date {static now(){return now;}},
      setTimeout(wake) {now=10000;return setImmediate(wake);}});
    const observation=h.api.waitForEffortConfirmation(()=>{
      if (now && outcome==="ownership changed") throw Error("lost ownership");
      reads++;
      return now && outcome==="settled" ? "INSTANT" : null;
    }, "not confirmed");
    if (outcome==="settled") assert.equal(await observation,"INSTANT");
    else await assert.rejects(observation,outcome==="wrong" ? /not confirmed/ : /lost ownership/);
    assert.equal(reads,outcome==="ownership changed" ? 1 : 2);
  }
  let f;
  for (const dismissOnSelect of [false, true]) {
    f = fixture({selected:false, pro:false, dismissOnSelect});
    await f.run();
    assert.equal(f.api.state.error, false);
    assert.deepEqual(f.events, ["open", "select-model", ...(dismissOnSelect ? ["open"] : []),
      "focus", "keydown", "keyup", "escape", "open", "escape", "send"]);
  }
  f = fixture({selected:true, modelOnly:true, pro:false});
  assert.equal(await f.ensure(), true, "choosing the checked model can reveal the effort picker");
  assert.deepEqual(f.events, ["open", "select-model", "focus", "keydown", "keyup", "escape"]);
  f = fixture();
  await f.run();
  assert.deepEqual(f.events, ["open", "escape", "open", "escape", "send"]);
  for (const change of ["model", "duplicate model", "two checked models", "high only", "stale Pro chip", "fractional", "wrong status",
    "wrong range", "ambiguous menu", "wrong owner", "second trigger", "user menu", "ignored dismissal", "lost Pro"]) {
    f = fixture();
    if (change === "model") f.model.innerText = "GPT-5.6 Sol";
    if (change === "duplicate model") {
      const query = f.menu.querySelectorAll;
      f.menu.querySelectorAll = s => s === "[role='menuitemradio']" ? [f.model, f.model] : query(s);
    }
    if (change === "two checked models") {
      const query = f.menu.querySelectorAll;
      const other = visibleElement("GPT-5.6 Sol", {"aria-checked":"true"});
      f.menu.querySelectorAll = s => s === "[role='menuitemradio']" ? [f.model, other] : query(s);
    }
    if (change === "high only") f.menu.querySelectorAll = () => [visibleElement("High")];
    if (change === "stale Pro chip") { f.modelAttrs["aria-checked"] = "false"; f.model.click = () => {}; }
    if (change === "fractional") f.sliderAttrs["aria-valuenow"] = "0.5882352941176471";
    if (change === "wrong status") f.status.innerText = "Instant";
    if (change === "wrong range") f.sliderAttrs["aria-valuemax"] = "2";
    f.slider.dispatchEvent = () => {};
    if (change === "ambiguous menu") {
      const open = f.control.click;
      f.control.click = () => { open(); f.setSelector("[role='menu'], [role='listbox']", [f.menu, visibleElement()]); };
    }
    if (change === "wrong owner") f.attrs["aria-controls"] = "some-other-menu";
    if (change === "second trigger") f.controls([f.control, f.control]);
    if (change === "user menu") f.setOpen(true);
    if (change === "ignored dismissal") f.menu.dispatchEvent = () => {};
    if (change === "lost Pro") f.menu.dispatchEvent = () => { f.setOpen(false); f.control.innerText = "Instant"; };
    await assert.rejects(f.ensure, /GPT-6 with Pro effort/, change);
    assert.equal(f.events.includes("send"), false);
  }

  for (const change of ["draft", "navigation", "stop", "composer"]) {
    f = fixture();
    const original = f.control.click;
    f.control.click = () => {
      original();
      if (change === "draft") f.composer.innerText = "My manual draft";
      if (change === "navigation") f.window.location = new URL("https://chatgpt.com/c/another");
      if (change === "stop") f.api.state.running = false;
      if (change === "composer") f.setSelector("#prompt-textarea", [visibleElement()]);
    };
    if (change === "stop") assert.equal(await f.ensure(), false);
    else await assert.rejects(f.ensure, /changed/);
    assert.deepEqual(f.events, ["open"], `${change} prevents selecting or sending`);
    if (change === "draft") assert.equal(f.composer.innerText, "My manual draft");
  }

  f = fixture();
  f.api.state.paused = true;
  const waiting = f.ensure();
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.deepEqual(f.events, [], "Pause prevents UI clicks");
  f.api.state.running = false;
  assert.equal(await waiting, false);

  f = fixture();
  f.controls([]);
  await f.run();
  assert.equal(f.api.state.running, false);
  assert.equal(f.api.state.error, true);
  assert.equal(f.composer.innerText, "", "no startup draft written without verified model and effort");
  assert.equal(f.events.includes("send"), false);
  const notification = f.requests.find(r => r.type === "HA_NOTIFY_ROLLOVER_FAILURE");
  assert.equal(notification.previousTitle, "Old chat");
  assert.match(notification.detail, /GPT-6 with Pro effort is required/);

  f = fixture();
  // Lose the picker after writing: the final pre-send check must block.
  Object.defineProperty(f.composer, "innerText", {
    get() { return this.textContent; },
    set(value) { this.textContent = value; if (value) f.controls([]); }
  });
  await f.run();
  assert.equal(f.events.includes("send"), false);
  assert.equal(f.composer.textContent, "Continuation prompt", "unsent draft remains recoverable");
  assert.equal(f.api.state.error, true);

  f = fixture();
  f.controls([]);
  await f.api.runLogicMode(1, false, "Regular startup", "Starting");
  assert.deepEqual(f.events, ["send"], "ordinary startup has no rollover-only thinking requirement");

  // Exercise the real writer and guard with paragraph layout separators, not
  // just a stub that guarantees innerText remains identical after insertText.
  f = fixture();
  const multiline = "Continuation of the previous chat.\n\nStart Logic Mode.\n[[LOGIC:IDLE]]";
  let fallbackWrites = 0;
  Object.defineProperty(f.composer, "textContent", {
    get() { return this.childNodes?.map(p => p.childNodes.map(n => n.nodeValue || "").join("")).join("") || ""; },
    set() { fallbackWrites += 1; }
  });
  f.composer.focus = f.composer.dispatchEvent = () => {};
  f.document.createRange = () => ({ selectNodeContents() {}, collapse() {} });
  f.document.execCommand = (command, ui, text) => {
    assert.equal(command, "insertText");
    f.composer.childNodes = paragraphNodes(text);
    f.composer.innerText = text.split("\n").join("\n\n");
    return true;
  };
  f.api.prepareThinkingSendForTest(f.composer, f.api.writeComposerForTest);
  const sendParagraphs = f.send.click;
  f.send.click = () => {
    assert.equal(fallbackWrites, 0, "valid rich editor paragraphs must not be replaced with textContent");
    sendParagraphs();
    f.composer.childNodes = [];
  };
  await f.api.runLogicMode(1, false, multiline, "Starting", { previousTitle: "Old chat", projectSegment: project });
  assert.deepEqual(f.events, ["open", "escape", "open", "escape", "send"]);
  assert.equal(f.api.state.error, false);

  for (const changed of [false, true]) {
    f = fixture();
    const replacement = visibleElement();
    replacement.closest = f.composer.closest;
    f.api.prepareThinkingSendForTest(f.composer, (target, text) => {
      replacement.innerText = replacement.textContent = changed ? `${text} manual edit` : text;
      target.isConnected = false;
      f.setSelector("#prompt-textarea", [replacement]);
      return true;
    });
    const sendReplacement = f.send.click;
    f.send.click = () => { replacement.innerText = replacement.textContent = ""; sendReplacement(); };
    await f.run();
    assert.equal(f.events.includes("send"), !changed, "a replacement editor must contain the exact owned draft");
    assert.equal(f.api.state.error, changed);
    if (changed) assert.equal(replacement.innerText, "Continuation prompt manual edit");
  }

  f = fixture();
  for (const text of ["Line one\n\nLine two", "Line one\nLine two\u200b", "Line ONE\nLine two", "Line  one\nLine two"]) {
    f.composer.childNodes = paragraphNodes(text);
    f.composer.innerText = text.split("\n").join("\n\n");
    assert.equal(f.api.composerDraftMatches(f.composer, "Line one\nLine two"), false,
      "blank lines, invisible characters, case, and internal spaces stay significant");
  }

  for (const change of ["stop", "draft", "navigation"]) {
    f = fixture({pro:false});
    f.slider.focus = () => {
      f.events.push("focus-slider");
      if (change === "stop") f.api.state.running = false;
      if (change === "draft") f.composer.innerText = "Manual note";
      if (change === "navigation") f.window.location = new URL("https://chatgpt.com/c/another");
    };
    if (change === "stop") assert.equal(await f.ensure(), false);
    else await assert.rejects(f.ensure, /changed/);
    assert.deepEqual(f.events, ["open", "focus-slider"], "recheck guards after focus before key events");
  }
  console.log("thinking tests passed");
})().catch(error => { console.error(error); process.exitCode = 1; });
