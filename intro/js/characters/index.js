import { Jack } from './jack.js';
import { Mushu, Gajeel, Castiel, BabyKitten } from './cats.js';
import { HadesSoldier } from './soldiers.js';

const registry = {
  jack: () => new Jack(),
  mushu: () => new Mushu(),
  gajeel: () => new Gajeel(),
  castiel: () => new Castiel(),
  babyMushu: () => new BabyKitten('mushu'),
  babyGajeel: () => new BabyKitten('gajeel'),
  elite: () => new HadesSoldier('elite'),
  raso: () => new HadesSoldier('raso', 0),
};

export function registerCharacter(name, fn) { registry[name] = fn; }

export function makeCharacter(name) {
  const f = registry[name];
  if (!f) throw new Error('Personaje desconocido: ' + name);
  return f();
}
