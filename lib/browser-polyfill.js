/*
 * Minimal cross-browser WebExtension polyfill.
 * Exposes `browser` as a Promise-based wrapper over `chrome.*` when needed.
 * Firefox already provides `browser`, so we no-op there.
 */
(function (global) {
  "use strict";
  if (typeof global.browser !== "undefined" && global.browser && global.browser.runtime) {
    return;
  }
  if (typeof global.chrome === "undefined" || !global.chrome.runtime) {
    return;
  }

  const chrome = global.chrome;

  function promisify(fn, ctx) {
    return function (...args) {
      return new Promise((resolve, reject) => {
        try {
          fn.call(ctx, ...args, (result) => {
            const err = chrome.runtime.lastError;
            if (err) reject(new Error(err.message));
            else resolve(result);
          });
        } catch (e) {
          reject(e);
        }
      });
    };
  }

  const browser = {
    runtime: {
      sendMessage: promisify(chrome.runtime.sendMessage, chrome.runtime),
      onMessage: chrome.runtime.onMessage,
      getURL: chrome.runtime.getURL.bind(chrome.runtime),
      id: chrome.runtime.id,
      connect: chrome.runtime.connect.bind(chrome.runtime),
      onConnect: chrome.runtime.onConnect
    },
    storage: {
      local: {
        get: promisify(chrome.storage.local.get, chrome.storage.local),
        set: promisify(chrome.storage.local.set, chrome.storage.local),
        remove: promisify(chrome.storage.local.remove, chrome.storage.local),
        clear: promisify(chrome.storage.local.clear, chrome.storage.local)
      },
      onChanged: chrome.storage.onChanged
    },
    tabs: chrome.tabs
      ? {
          query: promisify(chrome.tabs.query, chrome.tabs),
          sendMessage: promisify(chrome.tabs.sendMessage, chrome.tabs)
        }
      : undefined,
    action: chrome.action
  };

  global.browser = browser;
})(typeof globalThis !== "undefined" ? globalThis : this);
