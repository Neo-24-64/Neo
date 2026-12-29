import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Vehicle, VEHICLE_TYPES } from '../src/vehicles.js';

function materials() {
  const material = () => new THREE.MeshStandardMaterial();
  return {
    glass: material(),
    black: material(),
    darkMetal: material(),
    metal: material(),
    cyan: material(),
    red: material(),
  };
}

function driver(isPlayer = false) {
  return {
    isPlayer,
    role: 'civil',
    name: 'Test',
    enterVehicle(vehicle) {
      this.vehicle = vehicle;
    },
    exitVehicle(x, z) {
      this.vehicle = null;
      this.position = { x, z };
    },
  };
}

function context(playerPosition = { x: 100, z: 100 }) {
  return { input: { throttle: 0, brake: 0, steer: 0 }, colliders: [], playerPosition, elapsed: 1 };
}

test('un véhicule sans conducteur reste stationnaire', () => {
  const vehicle = new Vehicle(new THREE.Scene(), materials(), { x: 0, z: 0 });
  vehicle.update(1, context());
  assert.equal(vehicle.speed, 0);
  assert.equal(vehicle.position.x, 0);
  assert.equal(vehicle.position.z, 0);
});

test('le conducteur peut accélérer et changer de position', () => {
  const vehicle = new Vehicle(new THREE.Scene(), materials(), { type: 'sport', x: 0, z: 0 });
  const player = driver(true);
  vehicle.enter(player, true);
  const input = context();
  input.input.throttle = 1;
  for (let i = 0; i < 20; i += 1) vehicle.update(0.05, input);
  assert.ok(vehicle.speed > 0);
  assert.ok(vehicle.position.z > 0);
});

test('voler un véhicule fait sortir son conducteur', () => {
  const vehicle = new Vehicle(new THREE.Scene(), materials(), { type: 'police', x: 0, z: 0 });
  const police = driver(false);
  police.role = 'police';
  vehicle.enter(police);
  const thief = driver(true);
  vehicle.steal(thief);
  assert.equal(vehicle.driver, thief);
  assert.equal(police.vehicle, null);
  assert.equal(vehicle.playerControlled, true);
});

test('chaque catégorie de véhicule a des caractéristiques distinctes', () => {
  assert.ok(VEHICLE_TYPES.sport.maxSpeed > VEHICLE_TYPES.citadine.maxSpeed);
  assert.ok(VEHICLE_TYPES['4x4'].width > VEHICLE_TYPES.moto.width);
  assert.ok(VEHICLE_TYPES.utilitaire.acceleration < VEHICLE_TYPES.sport.acceleration);
});
