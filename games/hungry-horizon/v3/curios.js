// Every curio in the game. One is hidden in each new map. The collection is kept with the other progress.
import { TOWN_CURIOS } from './curios-town.js';
import { PLACES } from './maps.js';

export const CURIOS = [...TOWN_CURIOS.map(c => ({ ...c, world: 'downtown' })), ...Object.values(PLACES).flatMap(p => p.curios.map(c => ({ ...c, world: p.id })))];
