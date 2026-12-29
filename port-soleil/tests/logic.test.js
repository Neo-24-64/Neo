import test from 'node:test';
import assert from 'node:assert/strict';
import { angleDelta, clamp, formatMoney, resolveCollisions, validateSave, zoneAt } from '../src/logic.js';

test('clamp borne les valeurs', () => {
  assert.equal(clamp(12, 0, 10), 10);
  assert.equal(clamp(-2, 0, 10), 0);
});

test('angleDelta suit le plus court chemin', () => {
  assert.ok(Math.abs(angleDelta(-Math.PI + 0.1, Math.PI - 0.1) - 0.2) < 0.0001);
});

test('zoneAt nomme les quartiers de la carte', () => {
  assert.equal(zoneAt(-165, 0), 'HANGAR DE LA CÔTE');
  assert.equal(zoneAt(40, 160), 'QUARTIER RÉSIDENTIEL');
  assert.equal(zoneAt(220, 160), 'QUARTIER TOURISTIQUE');
  assert.equal(zoneAt(-230, 0), 'CÔTE & PLAGES');
});

test('resolveCollisions éloigne du mur et respecte les limites', () => {
  const result = resolveCollisions({ x: 0.2, z: 0 }, 0.5, [{ minX: -1, maxX: 1, minZ: -1, maxZ: 1 }]);
  assert.equal(result.x, 1.5);
  assert.equal(result.z, 0);
  const edge = resolveCollisions({ x: 1000, z: 0 }, 0.5, []);
  assert.ok(edge.x <= 272);
});

test('validateSave rejette les données invalides et borne les valeurs', () => {
  assert.equal(validateSave(null), null);
  assert.equal(validateSave({ position: { x: 'bad', z: 0 } }), null);
  const save = validateSave({ position: { x: 1000, z: -1000 }, health: 500, money: -20, kills: 4, time: 22 });
  assert.equal(save.position.x, 272);
  assert.equal(save.position.z, -272);
  assert.equal(save.health, 100);
  assert.equal(save.money, 0);
  assert.equal(save.kills, 4);
});

test('formatMoney utilise le format français', () => {
  assert.equal(formatMoney(1250), '$ 1\u202f250');
});
