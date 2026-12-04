// A tiny, reproducible generator. Rendering and simulation never need a clock seed.
export function createRng(seed = 1) {
  let state = (Number(seed) >>> 0) || 1;
  return function next() {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomBetween(rng, low, high) {
  return low + (high - low) * rng();
}
