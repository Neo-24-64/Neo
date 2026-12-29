import * as THREE from 'three';
import { angleDelta, clamp, distance2D, resolveCollisions, seededRandom } from './logic.js';

export const VEHICLE_TYPES = {
  citadine: { label: 'Citadine', maxSpeed: 25, acceleration: 8, handling: 1.65, width: 1.8, length: 4.1, color: 0xb7664f },
  berline: { label: 'Berline', maxSpeed: 32, acceleration: 10, handling: 1.35, width: 1.9, length: 4.8, color: 0x49677a },
  sport: { label: 'Sport', maxSpeed: 43, acceleration: 15, handling: 1.8, width: 1.85, length: 4.4, color: 0xd19b45 },
  '4x4': { label: '4x4', maxSpeed: 29, acceleration: 11, handling: 1.25, width: 2.1, length: 4.7, color: 0x596b4c },
  moto: { label: 'Moto', maxSpeed: 37, acceleration: 17, handling: 2.1, width: 0.75, length: 2.15, color: 0x8e3f35 },
  utilitaire: { label: 'Utilitaire', maxSpeed: 21, acceleration: 6, handling: 1.1, width: 2.15, length: 5.3, color: 0xb7b2a0 },
  service: { label: 'Service', maxSpeed: 19, acceleration: 5, handling: 1.05, width: 2, length: 4.5, color: 0xd0c6a5 },
  police: { label: 'Police', maxSpeed: 35, acceleration: 12, handling: 1.5, width: 1.9, length: 4.7, color: 0x263e59 },
};

function mesh(parent, geometry, material, x, y, z) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

export class Vehicle {
  constructor(scene, materials, options = {}) {
    this.scene = scene;
    this.materials = materials;
    this.type = options.type || 'citadine';
    this.spec = VEHICLE_TYPES[this.type] || VEHICLE_TYPES.citadine;
    this.group = new THREE.Group();
    this.group.position.set(options.x || 0, 0, options.z || 0);
    this.heading = options.heading || 0;
    this.group.rotation.y = this.heading;
    this.speed = 0;
    this.driver = null;
    this.playerControlled = false;
    this.ai = options.ai !== false;
    this.random = seededRandom(Math.floor((options.x || 0) * 13 + (options.z || 0) * 7 + 500));
    this.routeTarget = null;
    this.stuckTimer = 0;
    this.build(options.color || this.spec.color);
    scene.add(this.group);
    this.chooseRoute();
  }

  build(color) {
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.48 });
    const glass = this.materials.glass;
    const width = this.spec.width;
    const length = this.spec.length;
    const bodyHeight = this.type === 'moto' ? 0.42 : 0.65;
    mesh(this.group, new THREE.BoxGeometry(width, bodyHeight, length), paint, 0, 0.72, 0);
    if (this.type !== 'moto') {
      mesh(this.group, new THREE.BoxGeometry(width * 0.82, 0.62, length * 0.46), paint, 0, 1.25, -0.15);
      mesh(this.group, new THREE.BoxGeometry(width * 0.86, 0.42, length * 0.31), glass, 0, 1.38, 0.55);
      mesh(this.group, new THREE.BoxGeometry(width * 0.86, 0.42, 0.08), glass, 0, 1.38, -0.92);
    } else {
      mesh(this.group, new THREE.BoxGeometry(0.22, 0.35, 1.1), this.materials.black, 0, 1.02, -0.25);
      mesh(this.group, new THREE.BoxGeometry(0.65, 0.12, 0.35), paint, 0, 1.0, 0.45);
    }
    mesh(this.group, new THREE.BoxGeometry(width * 0.92, 0.16, 0.18), this.materials.darkMetal, 0, 0.48, length / 2 + 0.05);
    mesh(this.group, new THREE.BoxGeometry(width * 0.92, 0.16, 0.18), this.materials.darkMetal, 0, 0.48, -length / 2 - 0.05);
    this.wheels = [];
    const wheelGeometry = new THREE.CylinderGeometry(this.type === 'moto' ? 0.36 : 0.43, this.type === 'moto' ? 0.36 : 0.43, 0.24, 12);
    const wheelPositions = this.type === 'moto'
      ? [[0, 0.42, length / 2 - 0.25], [0, 0.42, -length / 2 + 0.25]]
      : [[-width / 2, 0.43, length * 0.32], [width / 2, 0.43, length * 0.32], [-width / 2, 0.43, -length * 0.32], [width / 2, 0.43, -length * 0.32]];
    for (const [x, y, z] of wheelPositions) {
      const wheel = mesh(this.group, wheelGeometry, this.materials.black, x, y, z);
      wheel.rotation.z = Math.PI / 2;
      this.wheels.push(wheel);
    }
    const headlightMaterial = new THREE.MeshStandardMaterial({ color: 0xffe0a3, emissive: 0xffb45e, emissiveIntensity: 1.5, roughness: 0.25 });
    const tailMaterial = new THREE.MeshStandardMaterial({ color: 0xb84b3e, emissive: 0x8b1d16, emissiveIntensity: 1.1, roughness: 0.3 });
    for (const x of [-width * 0.32, width * 0.32]) {
      mesh(this.group, new THREE.BoxGeometry(0.28, 0.2, 0.08), headlightMaterial, x, 0.78, length / 2 + 0.06);
      mesh(this.group, new THREE.BoxGeometry(0.25, 0.18, 0.08), tailMaterial, x, 0.78, -length / 2 - 0.06);
    }
    if (this.type === 'police') {
      this.policeLights = [
        mesh(this.group, new THREE.BoxGeometry(width * 0.65, 0.16, 0.45), this.materials.cyan.clone(), 0, 1.75, -0.15),
        mesh(this.group, new THREE.BoxGeometry(width * 0.65, 0.16, 0.45), this.materials.red.clone(), 0, 1.92, -0.15),
      ];
    }
    this.headlight = new THREE.SpotLight(0xffd29a, 0, 32, Math.PI / 5, 0.45, 1.4);
    this.headlight.position.set(0, 1, length / 2);
    this.headlight.target.position.set(0, 0, length / 2 + 15);
    this.group.add(this.headlight, this.headlight.target);
  }

  get position() {
    return this.group.position;
  }

  get label() {
    return this.spec.label;
  }

  chooseRoute() {
    const roads = [-80, 0, 80, 160];
    const crossRoads = [-120, -40, 40, 120, 200];
    const onX = this.random() > 0.5;
    if (onX) {
      this.routeTarget = { x: roads[Math.floor(this.random() * roads.length)], z: crossRoads[Math.floor(this.random() * crossRoads.length)] };
    } else {
      this.routeTarget = { x: roads[Math.floor(this.random() * roads.length)], z: crossRoads[Math.floor(this.random() * crossRoads.length)] };
    }
    if (distance2D(this.position, this.routeTarget) < 8) this.chooseRoute();
  }

  enter(character, playerControlled = false) {
    if (this.driver && this.driver !== character) this.driver.exitVehicle(this.position.x + 2, this.position.z + 2, this.driver.role === 'police' ? 'chase' : 'flee');
    this.driver = character;
    this.playerControlled = playerControlled;
    this.headlight.intensity = playerControlled ? 35 : this.ai ? 18 : 0;
    character.enterVehicle(this);
  }

  exit(character = this.driver) {
    if (!character) return null;
    const side = this.heading + Math.PI / 2;
    const x = this.position.x + Math.sin(side) * (this.spec.width / 2 + 0.8);
    const z = this.position.z + Math.cos(side) * (this.spec.width / 2 + 0.8);
    character.exitVehicle(x, z, character.role === 'police' ? 'chase' : 'idle');
    this.driver = null;
    this.playerControlled = false;
    this.headlight.intensity = 0;
    return { x, z };
  }

  steal(character) {
    if (this.driver) {
      const driver = this.driver;
      this.exit(driver);
      driver.state = driver.role === 'police' ? 'chase' : 'flee';
    }
    this.enter(character, true);
  }

  update(delta, context) {
    const input = context.input || { throttle: 0, brake: 0, steer: 0 };
    let throttle = 0;
    let brake = 0;
    let steer = 0;
    if (this.playerControlled && this.driver?.isPlayer) {
      throttle = input.throttle;
      brake = input.brake;
      steer = input.steer;
    } else if (this.driver && this.ai && !this.driver.isPlayer) {
      if (!this.routeTarget || distance2D(this.position, this.routeTarget) < 7) this.chooseRoute();
      const dx = this.routeTarget.x - this.position.x;
      const dz = this.routeTarget.z - this.position.z;
      const desiredHeading = Math.atan2(dx, dz);
      steer = clamp(angleDelta(desiredHeading, this.heading) * 1.8, -1, 1);
      throttle = Math.abs(angleDelta(desiredHeading, this.heading)) > 1.2 ? 0.25 : 0.65;
      if (distance2D(this.position, context.playerPosition) < 5) brake = 1;
    } else {
      brake = 1;
    }

    if (throttle > 0) this.speed += this.spec.acceleration * throttle * delta;
    if (brake > 0) {
      if (this.speed > 0.1) this.speed = Math.max(0, this.speed - 18 * brake * delta);
      else if (this.playerControlled && this.driver?.isPlayer) this.speed = Math.max(-7, this.speed - 8 * brake * delta);
      else this.speed *= Math.max(0, 1 - delta * 4);
    }
    if (!throttle && !brake) this.speed *= Math.max(0, 1 - delta * 1.25);
    this.speed = clamp(this.speed, -7, this.spec.maxSpeed);
    if (Math.abs(this.speed) > 0.2) {
      const direction = this.speed >= 0 ? 1 : -1;
      this.heading += steer * this.spec.handling * delta * direction * Math.min(1, Math.abs(this.speed) / 5);
    }
    const next = {
      x: this.position.x + Math.sin(this.heading) * this.speed * delta,
      z: this.position.z + Math.cos(this.heading) * this.speed * delta,
    };
    const resolved = resolveCollisions(next, Math.max(0.65, this.spec.width * 0.42), context.colliders);
    if (Math.abs(resolved.x - next.x) + Math.abs(resolved.z - next.z) > 0.01) this.speed *= 0.35;
    this.group.position.x = resolved.x;
    this.group.position.z = resolved.z;
    this.group.rotation.y = this.heading;
    for (const wheel of this.wheels) wheel.rotation.x += this.speed * delta * 2.5;
    this.group.position.y = this.type === 'moto' ? Math.sin(context.elapsed * 8) * 0.025 : 0;
    if (this.driver && this.ai && !this.playerControlled) this.headlight.intensity = 18;
    if (!this.driver) this.headlight.intensity = 0;
    if (this.policeLights) {
      const flash = Math.sin(context.elapsed * 12) > 0;
      this.policeLights[0].material.emissiveIntensity = flash ? 2.5 : 0.25;
      this.policeLights[1].material.emissiveIntensity = flash ? 0.25 : 2.5;
    }
  }
}
