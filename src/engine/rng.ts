// Générateur pseudo-aléatoire à graine fixe (mulberry32). L'état (entier 32 bits) vit dans GameState.rng :
// le moteur reste pur et la partie est rejouable à l'identique.

export function nextRandom(state: number): { value: number; state: number } {
  const s = (state + 0x6d2b79f5) >>> 0;
  let x = s;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  const value = ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  return { value, state: s };
}

export const seedState = (seed: number): number => (seed >>> 0) ^ 0x9e3779b9;
