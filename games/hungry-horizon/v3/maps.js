// New maps for the worlds beyond Downtown. A map number from FIRST_TOWN up builds one map, the same every time;
// lower numbers keep the original layouts, so older saves and best times still fit.
import { FIRST_TOWN, HOME_TOWN, SKIES, isNewTown, townInfo } from './town.js';
import { layout } from './layout.js';
import { harbour } from './place-harbour.js';
import { farm } from './place-farm.js';
import { moonbase } from './place-moonbase.js';
import { jurassic } from './place-jurassic.js';
import { alien } from './place-alien.js';
import { atlantis } from './place-atlantis.js';

export const PLACES = Object.fromEntries([harbour, farm, moonbase, jurassic, alien, atlantis].map(p => [p.id, p]));
export const NEW_TYPES = Object.values(PLACES).flatMap(p => [...p.types, ...p.curios.map(c => ({ id: `curio-${c.id}`, label: 'a curio', s: 2.4, h: 5.4, curio: c.id }))]);
export const changes = id => id === 'downtown' || Object.hasOwn(PLACES, id);
const mix = seed => { let t = Math.imul(seed ^ 0x51ab37d1, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); return (t ^ (t >>> 16)) >>> 0; };

// The name, character, sky and curio of a map, without building it.
export function placeInfo(id, seed) {
  if (id === 'downtown') { const i = townInfo(seed); return { ...i, noun: 'town', skyName: SKIES[i.sky], about: `${i.plan}, ${SKIES[i.sky]}` }; }
  const p = PLACES[id]; if (!p) return null;
  if (!isNewTown(seed)) return { seed, noun: p.noun, name: seed === HOME_TOWN ? `Home ${p.noun}` : `Old route ${seed}`, plan: 'the original layout', sky: p.homeSky, skyName: p.skies[p.homeSky], about: `the original layout, ${p.skies[p.homeSky]}`, curio: null };
  const h = mix(seed), skies = Object.keys(p.skies), plans = Object.keys(p.plans), planId = plans[(h >>> 10) % plans.length], sky = skies[(h >>> 14) % skies.length];
  return { seed, noun: p.noun, name: `${p.first[h % p.first.length]} ${p.second[(h >>> 5) % p.second.length]}`, planId, plan: p.plans[planId].name, sky, skyName: p.skies[sky], about: `${p.plans[planId].name}, ${p.skies[sky]}`, curio: p.curios[(h >>> 18) % p.curios.length].id };
}

export function generateMapOf(id, seed, def, TYPES, makeRnd, insideSolid) {
  const p = PLACES[id], info = placeInfo(id, seed);
  for (let attempt = 0; attempt < 40; attempt++) {
    const rnd = makeRnd((seed * 43 + attempt * 7919 + id.length * 101) >>> 0), R = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
    const geo = p.shape(R, pick), land = (x, z) => p.land(geo, x, z), start = p.start(geo);
    const L = layout(TYPES, rnd, { land, start }), extra = p.build(L, geo, p.plans[info.planId], info, start);
    const o = L.objects, near = t => o.filter(q => q.type === L.index[t] && !q.wake && Math.hypot(q.x - start.x, q.z - start.z) <= 115).length;
    const gold = p.gold.map(pick), curio = o.findIndex(q => TYPES[q.type].curio), solids = o.filter(q => TYPES[q.type].solid);
    const food = o.reduce((a, q) => a + (q.s <= 9.2 ? 0.1 * q.s * q.s : 0), 0.3);
    if (curio < 0 || gold.some(t => !near(t)) || Math.sqrt(food) < 14 * 1.12 || o.length < 2100 || o.filter(q => q.s <= 0.55 && !q.wake && Math.hypot(q.x - start.x, q.z - start.z) < 6).length < 12) continue;
    if (o.some(q => solids.some(b => b !== q && insideSolid(b, q.x, q.z)))) continue;
    const fx = geo.fx, fz = geo.fz; L.mirror(fx, fz);
    return { id, name: def.name, seed, half: 135, edge: 140, lines: [], centres: [], blocks: [], objects: o, pitch: 54, road: 10, start: { x: start.x * fx, z: start.z * fz }, shaped: true,
      geo, gold, happenings: extra.happenings, ...(extra.current && { current: true }), curio, land: (x, z) => land(x * fx, z * fz), tone: (x, z) => p.tone(geo, x * fx, z * fz) };
  }
  throw new Error(`${id} ${seed} could not be built`);
}
