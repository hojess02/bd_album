'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..', '..');

/**
 * Loads index.html into jsdom, runs config.js and script.js in the page's
 * global context (so top-level `const CONFIG` is shared), and returns the window.
 * Audio playback is stubbed; localStorage is in-memory.
 */
function loadPage() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
    .replace(/<script[^>]*src=[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' });
  const { window } = dom;

  // In-memory localStorage
  const mem = new Map();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: k => (mem.has(String(k)) ? mem.get(String(k)) : null),
      setItem: (k, v) => { mem.set(String(k), String(v)); },
      removeItem: k => { mem.delete(String(k)); },
      clear: () => mem.clear(),
      key: i => Array.from(mem.keys())[i] ?? null,
      get length() { return mem.size; }
    }
  });

  // Stub media playback (jsdom does not implement it)
  const proto = window.HTMLMediaElement.prototype;
  const paused = new WeakMap();
  Object.defineProperty(proto, 'paused', { configurable: true, get() { return paused.get(this) !== false; } });
  proto.play = function () {
    paused.set(this, false);
    this.dispatchEvent(new window.Event('play'));
    return Promise.resolve();
  };
  proto.pause = function () {
    paused.set(this, true);
    this.dispatchEvent(new window.Event('pause'));
  };
  proto.load = function () {};

  // Record Audio instances so tests can reach the player's element
  const RealAudio = window.Audio;
  window.__audios = [];
  window.Audio = function (src) {
    const a = new RealAudio(src);
    window.__audios.push(a);
    return a;
  };

  const context = dom.getInternalVMContext();
  for (const file of ['config.js', 'script.js']) {
    new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file }).runInContext(context);
  }
  return window;
}

module.exports = { loadPage, root };
