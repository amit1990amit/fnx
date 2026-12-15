/** window.__ENV__ is set by public/environment/env.js; unknown until functions/env.ts checks it. */
declare global {
  interface Window {
    __ENV__?: unknown;
  }
}

export {};
