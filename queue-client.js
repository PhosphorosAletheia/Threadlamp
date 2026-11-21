/* Copyright (c) 2026 Phosphoros Research and contributors.
 * SPDX-License-Identifier: MPL-2.0 */
/* Content-side sequencing; a failed save fences sending until a page reload. */
globalThis.ThreadlampQueueStore = class {
  constructor(onLoad, onError) {
    this.url = window.location.href;
    this.version = 0; this.loaded = false; this.error = null;
    this.onError = onError; this.onLoad = onLoad;
    this.chain = Promise.resolve();
    this.ready = this.enqueue(async () => {
      if (!/\/c\/[^/]+|\/g\/g-p-[a-f0-9]{32}|^\/$/i.test(new URL(this.url).pathname)) {
        this.loaded = true; return;
      }
      await this.loadCurrent();
    });
  }
  async loadCurrent() {
    // Reads are safe to repeat when ChatGPT changes its route during startup.
    // Never apply the old page's queue, and never retry mutations this way.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const destination = window.location.href;
      this.url = destination;
      let result;
      try {result = await this.request("Q_LOAD");}
      catch (error) {if (window.location.href !== destination) continue; throw error;}
      if (window.location.href !== destination) continue;
      this.loaded = true;
      this.reviewedId = result.pendingId || null;
      this.onLoad(result.items.map(item => ({...item, held:item.id === this.reviewedId, url:destination})));
      return;
    }
    throw Object.assign(new Error("The chat kept changing while restoring its queue. Wait for the destination to settle and reload before resuming."),
      {queueOperation:"Q_LOAD",queueFailure:"route"});
  }
  close() {this.closed = true; this.onLoad = this.onError = () => {};}
  async request(type, extra = {}) {
    if (this.closed) throw new Error("The old queue controller has stopped.");
    const result = await chrome.runtime.sendMessage({type, url:this.url, version:this.version, ...extra});
    if (!result?.ok || !Number.isInteger(result.version) || !Array.isArray(result.items)) throw Object.assign(new Error(result?.error || "The queue could not be saved. Reload the chat before resuming."),
      {queueOperation:type,queueFailure:result?.queueFailure || "storage",queueProof:result?.queueProof,
        queueRetrySafe:result?.ok === false && result?.queueRetrySafe === true});
    if (this.closed) throw new Error("The old queue controller has stopped.");
    this.version = result.version; return result;
  }
  enqueue(work) {
    this.chain = this.chain.then(() => {if (this.error) throw this.error; return work();}).catch(error => {
      if (!this.error) {this.error = error; this.onError(error);}
      throw error;
    });
    this.chain.catch(() => {}); return this.chain;
  }
  attach() {
    const destination = window.location.href;
    if (!this.loaded || this.error || destination === this.url) return this.chain;
    this.loaded = false;
    return this.enqueue(() => this.loadCurrent());
  }
  save(items) {
    const url = window.location.href, snapshot = items.map(({id,text}) => ({id,text}));
    return this.enqueue(async () => {
      if (url !== this.url || window.location.href !== url) throw new Error("The chat changed before its queue was saved.");
      return this.request("Q_SAVE", {items:snapshot, reviewedId:this.reviewedId});
    });
  }
  reserve(item) {
    return this.enqueue(async () => {
      if (item.url !== this.url || item.url !== window.location.href) throw new Error("The queue changed conversations before Send.");
      const result = await this.request("Q_RESERVE", {id:item.id});
      if (!result.token) throw new Error("Queue delivery was not reserved.");
      this.reviewedId = item.id;
      return result.token;
    });
  }
  settle(from, token, delivered) {
    return this.enqueue(async () => {
      const result = await chrome.runtime.sendMessage({type:"Q_SETTLE", url:window.location.href, from, token, delivered});
      if (!result?.ok) throw new Error(result?.error || "Queue delivery could not be confirmed. Inspect the original queue.");
      if (this.url === from) {
        if (this.version !== result.previousVersion) throw new Error("Another page changed this queue. Reload to see its latest state.");
        this.reviewedId = null;
        this.version = result.version;
      }
    });
  }
  move({validate, onRetry, retarget} = {}) {
    let destination = window.location.href;
    return this.enqueue(async () => {
      const previous = this.url;
      if (previous === destination) return;
      this.url = destination;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        // Before the first request, or after an explicit pre-storage rejection,
        // the owner may prove that a temporary chat has just acquired its saved
        // URL. Never reach this branch after a successful or uncertain write.
        const current = window.location.href;
        if (!this.closed && current !== destination && retarget?.(destination, current)) {
          destination = current; this.url = destination;
        }
        if (this.closed || window.location.href !== destination || validate && !validate()) {
          throw Object.assign(new Error("The chat or submitted prompt changed while transferring its queue. No further queue transfer was attempted."),
            {queueOperation:"Q_MOVE", queueFailure:window.location.href !== destination ? "route" : "ownership"});
        }
        try {await this.request("Q_MOVE", {from:previous});return;}
        catch (error) {
          // Refresh browser sender metadata only after an explicit rejection
          // before storage access. Keep the exact source and revision; changing
          // a temporary destination requires a fresh, explicit ownership proof.
          if (attempt === 2 || !validate || !error.queueRetrySafe || !["route", "document"].includes(error.queueFailure)) throw error;
          if (onRetry) onRetry(error, attempt + 1);
          await new Promise(resolve => setTimeout(resolve, 250));
        }
      }
    });
  }
  handoff(requestId, destination = window.location.href) {
    return this.enqueue(async () => {
      if (window.location.href !== destination) throw new Error("The handoff destination changed before queue transfer.");
      this.url = destination;
      return this.request("Q_HANDOFF", {requestId});
    });
  }
  flush() {return this.chain;}
};
