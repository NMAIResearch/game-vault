// Cuts the makes of the models beside the game (see makes.js). A new world ends the work on the one before.
import { townModel } from './town-models.js';
import { cut } from './makes.js';

let now = 0;
globalThis.onmessage = async ({ data: { key, jobs } }) => {
  const mine = ++now;
  try {
    const look = key === 'town' ? null : (await import(`./look-${key}.js`)).look, model = look ? id => look.model(id) : townModel;
    for (const [i, n, id, tall] of jobs) {
      if (mine !== now) return; const form = cut(model, id, tall, n);
      globalThis.postMessage({ key, i, n, form }, Object.values(form.arrays).map(a => a.buffer)); await new Promise(f => setTimeout(f, 0));
    }
  } catch { globalThis.postMessage({ key, failed: true }); } // the game does not hear of it otherwise, and would wait for ever
};
