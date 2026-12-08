// Preloaded before every `bun test` run (see bunfig.toml).
//
// Bun has no built-in DOM, so React Testing Library needs one. Test files used
// to copy a handful of jsdom globals (window, document, HTMLElement, ...) by
// hand, which broke whenever React or Testing Library started touching another
// one (SVGElement, Element, Node, ...). This exposes every jsdom window global
// that Bun doesn't already define, so tests see a complete browser environment.

import { afterEach } from "bun:test";
// @ts-expect-error: jsdom ships without bundled types in this workspace
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost",
  pretendToBeVisual: true,
});

const win = dom.window as any;
const target = globalThis as any;

for (const key of Object.getOwnPropertyNames(win)) {
  // Keep Bun's own implementations (fetch, URL, setTimeout, crypto, ...).
  if (key in target) continue;
  try {
    target[key] = win[key];
  } catch {
    // Some window properties are read-only accessors; skip them.
  }
}

win.fetch = fetch;
target.window = win;
target.document = win.document;
target.navigator = win.navigator;
target.IS_REACT_ACT_ENVIRONMENT = true;

// Unmount whatever each test rendered so the shared document starts empty for
// the next one. Testing Library does this automatically under Jest/Vitest, but
// not under bun:test. Imported only after the globals above exist.
const { cleanup } = await import("@testing-library/react");
afterEach(() => {
  cleanup();
});
