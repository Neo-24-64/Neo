export const MAP_SIZE = 560;
export const WORLD_LIMIT = MAP_SIZE / 2 - 8;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(current, target, amount) {
  return current + (target - current) * amount;
}

export function distance2D(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function angleDelta(target, current) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

export function seededRandom(seed = 1) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function zoneAt(x, z) {
  if (x < -205) return 'CÔTE & PLAGES';
  if (x < -105 && Math.abs(z) < 75) return 'HANGAR DE LA CÔTE';
  if (z < -150 && x < 40) return 'ZONE RURALE';
  if (z < -150) return 'COLLINES';
  if (x < -40 && z > 100) return 'QUARTIER PORTUAIRE';
  if (x > 120 && z > 80) return 'QUARTIER TOURISTIQUE';
  if (x > 80 && z < -20) return 'ZONE COMMERCIALE';
  if (z > 120 && x < 120) return 'QUARTIER RÉSIDENTIEL';
  if (x > 20 && z > 20) return 'CENTRE-VILLE';
  return 'RUES DE PORT-SOLEIL';
}

export function circleIntersectsBox(x, z, radius, box) {
  const nearestX = clamp(x, box.minX, box.maxX);
  const nearestZ = clamp(z, box.minZ, box.maxZ);
  return (x - nearestX) ** 2 + (z - nearestZ) ** 2 < radius ** 2;
}

export function resolveCollisions(position, radius, colliders) {
  const resolved = { x: position.x, z: position.z };
  for (const box of colliders) {
    if (!circleIntersectsBox(resolved.x, resolved.z, radius, box)) continue;
    const left = Math.abs(resolved.x - box.minX);
    const right = Math.abs(box.maxX - resolved.x);
    const top = Math.abs(resolved.z - box.minZ);
    const bottom = Math.abs(box.maxZ - resolved.z);
    const smallest = Math.min(left, right, top, bottom);
    if (smallest === left) resolved.x = box.minX - radius;
    else if (smallest === right) resolved.x = box.maxX + radius;
    else if (smallest === top) resolved.z = box.minZ - radius;
    else resolved.z = box.maxZ + radius;
  }
  resolved.x = clamp(resolved.x, -WORLD_LIMIT, WORLD_LIMIT);
  resolved.z = clamp(resolved.z, -WORLD_LIMIT, WORLD_LIMIT);
  return resolved;
}

export function formatMoney(value) {
  return `$ ${Math.max(0, Math.round(value)).toLocaleString('fr-FR')}`;
}

export function validateSave(value) {
  if (!value || typeof value !== 'object') return null;
  const position = value.position;
  if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return null;
  return {
    position: {
      x: clamp(position.x, -WORLD_LIMIT, WORLD_LIMIT),
      z: clamp(position.z, -WORLD_LIMIT, WORLD_LIMIT),
    },
    health: clamp(Number(value.health) || 100, 1, 100),
    money: clamp(Number(value.money) || 0, 0, 1000000),
    kills: clamp(Number(value.kills) || 0, 0, 100000),
    time: clamp(Number(value.time) || 16, 0, 24),
  };
}
