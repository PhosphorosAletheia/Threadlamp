/* Copyright (c) 2026 Phosphoros Research and contributors.
 * SPDX-License-Identifier: MPL-2.0 */
"use strict";
const { visibleElement } = require("./rollover.test.js");

function installPicker(h, composer, { selected = true, pro = true, dismissOnSelect = false, modelOnly = !selected } = {}) {
  const events = [];
  const attrs = {"aria-label":"Select ChatGPT model", "aria-haspopup":"menu", "aria-expanded":"false"};
  const control = visibleElement(pro && selected ? "Pro" : "GPT-6", attrs);
  const modelAttrs = {"aria-checked":String(selected)};
  const model = visibleElement("GPT-6", modelAttrs);
  const decoys = ["GPT-5.6 Sol", "Medium", "High", "High"].map(text => {
    const el = visibleElement(text);
    el.click = () => { throw Error("Unexpected picker choice " + text); };
    return el;
  });
  const sliderAttrs = {"aria-valuemin":"0", "aria-valuemax":"1", "aria-valuenow":pro ? "1" : "0"};
  const slider = visibleElement("", sliderAttrs);
  const status = visibleElement(pro ? "Pro, 2 of 2." : "Instant, 1 of 2.");
  const power = visibleElement("Power");
  const menu = visibleElement("", {role:"menu"});
  menu.id = "effort-menu";
  const form = visibleElement();
  form.querySelectorAll = () => [control];
  composer.closest = selector => selector === "form" ? form : null;
  menu.querySelectorAll = selector => {
    if (selector === "[role='menuitemradio']") return [model, ...decoys];
    if (modelOnly) return [];
    return { "[role='slider']":[slider], "[role='status']":[status], "[role='menuitem'][aria-label='Power']":[power] }[selector] || [];
  };
  function setOpen(open) {
    attrs["aria-expanded"] = String(open);
    h.setSelector("[role='menu'], [role='listbox']", open ? [menu] : []);
    control.innerText = open ? "Thinking effort" : status.innerText.split(",")[0];
  }
  control.click = () => { events.push("open"); setOpen(true); };
  model.click = () => {
    events.push("select-model");
    modelAttrs["aria-checked"] = "true";
    modelOnly = false;
    if (dismissOnSelect) setOpen(false);
  };
  slider.focus = () => { events.push("focus"); };
  slider.dispatchEvent = event => {
    if (event.key !== "End") throw Error("Unexpected slider key");
    events.push(event.type);
    if (event.type === "keydown") {
      sliderAttrs["aria-valuenow"] = "1";
      status.innerText = "Pro, 2 of 2.";
    }
  };
  menu.dispatchEvent = event => {
    if (event.key !== "Escape") throw Error("Unexpected menu key");
    events.push("escape");
    setOpen(false);
  };
  return {control, model, modelAttrs, slider, sliderAttrs, status, menu, attrs, form, events, setOpen};
}
module.exports = { installPicker };
