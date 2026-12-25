// Each world's look sits in its own file, fetched when the world is first opened and in quiet moments after that.
const FILES = { harbour: () => import('./look-harbour.js'), farm: () => import('./look-farm.js'),
  moonbase: () => import('./look-moonbase.js'), jurassic: () => import('./look-jurassic.js'), alien: () => import('./look-alien.js'),
  atlantis: () => import('./look-atlantis.js') };
const ready = {}, asked = {}, tries = {};
export const hasLook = id => Object.hasOwn(FILES, id);
export const lookOf = id => ready[id];
// Resolves to whether the look is here. A browser may remember a failed import by its address, so later tries use a new one.
export function loadLook(id) {
  const n = tries[id] || 0;
  return asked[id] ??= (n ? import(`./look-${id}.js?try=${n}`) : FILES[id]()).then(m => { ready[id] = m.look; return true; }, () => { tries[id] = n + 1; asked[id] = undefined; return false; });
}
export async function loadRest(quiet = () => true) { for (const id of Object.keys(FILES)) if (ready[id] === undefined) { while (!quiet()) await new Promise(r => setTimeout(r, 1000)); await loadLook(id); await new Promise(r => setTimeout(r, 300)); } }
