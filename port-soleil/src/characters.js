import * as THREE from 'three';
import { angleDelta, clamp, distance2D, resolveCollisions, seededRandom } from './logic.js';

function part(parent, material, width, height, depth, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export class Character {
  constructor(scene, materials, options = {}) {
    this.scene = scene;
    this.materials = materials;
    this.name = options.name || 'Habitant';
    this.role = options.role || 'civil';
    this.isPlayer = Boolean(options.isPlayer);
    this.group = new THREE.Group();
    this.group.position.set(options.x || 0, 0, options.z || 0);
    this.group.rotation.y = options.heading || 0;
    this.home = { x: this.group.position.x, z: this.group.position.z };
    this.health = 100;
    this.alive = true;
    this.state = 'idle';
    this.vehicle = null;
    this.speed = 0;
    this.phase = Math.random() * Math.PI * 2;
    this.deathProgress = 0;
    this.attackCooldown = 0;
    this.decisionTimer = 0;
    this.target = { ...this.home };
    this.random = seededRandom(Math.floor((options.x || 0) * 31 + (options.z || 0) * 17 + 100));
    this.build(options.color || (this.role === 'police' ? 0x263d52 : 0x9a6550));
    scene.add(this.group);
  }

  build(color) {
    const skin = new THREE.MeshStandardMaterial({ color: 0xb9876d, roughness: 0.88 });
    const shirt = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
    const pants = new THREE.MeshStandardMaterial({ color: this.role === 'police' ? 0x17232e : 0x303b42, roughness: 0.95 });
    const boot = this.materials.black;
    part(this.group, shirt, 0.68, 0.72, 0.36, 0, 1.18, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 8), skin);
    head.position.set(0, 1.76, 0);
    head.castShadow = true;
    this.group.add(head);
    part(this.group, this.materials.fabric, 0.56, 0.12, 0.38, 0, 1.52, 0);
    this.leftLeg = new THREE.Group();
    this.rightLeg = new THREE.Group();
    this.leftLeg.position.set(-0.19, 0.86, 0);
    this.rightLeg.position.set(0.19, 0.86, 0);
    part(this.leftLeg, pants, 0.23, 0.72, 0.26, 0, -0.36, 0);
    part(this.rightLeg, pants, 0.23, 0.72, 0.26, 0, -0.36, 0);
    part(this.leftLeg, boot, 0.25, 0.18, 0.42, 0, -0.77, 0.07);
    part(this.rightLeg, boot, 0.25, 0.18, 0.42, 0, -0.77, 0.07);
    this.group.add(this.leftLeg, this.rightLeg);
    this.leftArm = new THREE.Group();
    this.rightArm = new THREE.Group();
    this.leftArm.position.set(-0.46, 1.43, 0);
    this.rightArm.position.set(0.46, 1.43, 0);
    part(this.leftArm, shirt, 0.2, 0.62, 0.22, 0, -0.3, 0);
    part(this.rightArm, shirt, 0.2, 0.62, 0.22, 0, -0.3, 0);
    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), this.materials.fabric);
    const rightHand = leftHand.clone();
    leftHand.position.set(0, -0.66, 0);
    rightHand.position.set(0, -0.66, 0);
    this.leftArm.add(leftHand);
    this.rightArm.add(rightHand);
    this.group.add(this.leftArm, this.rightArm);
    if (this.role === 'police') {
      part(this.group, this.materials.darkMetal, 0.58, 0.12, 0.58, 0, 2.01, 0);
      part(this.group, this.materials.cyan, 0.18, 0.16, 0.04, -0.2, 1.28, 0.2);
    } else {
      part(this.group, this.materials.fabric, 0.72, 0.09, 0.39, 0, 0.91, 0);
    }
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ color: 0x071014, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    this.group.add(shadow);
  }

  get position() {
    return this.group.position;
  }

  enterVehicle(vehicle) {
    this.vehicle = vehicle;
    this.group.visible = false;
    this.state = 'driving';
  }

  exitVehicle(x, z, state = 'idle') {
    this.vehicle = null;
    this.group.visible = true;
    this.group.position.set(x, 0, z);
    this.state = state;
    this.deathProgress = 0;
  }

  hit(damage, fromPosition) {
    if (!this.alive) return false;
    this.health = Math.max(0, this.health - damage);
    if (fromPosition) {
      const dx = this.position.x - fromPosition.x;
      const dz = this.position.z - fromPosition.z;
      this.group.rotation.y = Math.atan2(dx, dz);
    }
    if (this.health <= 0) {
      this.die();
      return true;
    }
    if (!this.isPlayer) this.state = this.role === 'police' ? 'chase' : 'flee';
    return false;
  }

  die() {
    if (!this.alive) return;
    this.alive = false;
    this.state = 'dead';
    if (this.vehicle) {
      const vehicle = this.vehicle;
      this.exitVehicle(vehicle.position.x + 1.8, vehicle.position.z + 1.8, 'dead');
      vehicle.driver = null;
    }
  }

  update(delta, context) {
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);
    if (!this.alive) {
      this.deathProgress = Math.min(1, this.deathProgress + delta * 2.8);
      this.group.rotation.z = this.deathProgress * Math.PI * 0.48;
      this.group.position.y = this.deathProgress * 0.18;
      return;
    }
    if (this.vehicle || this.isPlayer) return;
    this.phase += delta * (2 + this.speed * 1.4);
    this.decisionTimer -= delta;
    const player = context.playerPosition;
    const distanceToPlayer = distance2D(this.position, player);
    let target = this.target;
    let moveSpeed = 0;

    if (this.state === 'flee' && distanceToPlayer < 32) {
      target = { x: this.position.x + (this.position.x - player.x) * 2, z: this.position.z + (this.position.z - player.z) * 2 };
      moveSpeed = 4.8;
    } else if (this.role === 'police' && this.state === 'returning') {
      if (this.homeVehicle && !this.homeVehicle.driver) {
        target = this.homeVehicle.position;
        moveSpeed = 4.2;
        if (distance2D(this.position, this.homeVehicle.position) < 2.5) {
          this.homeVehicle.enter(this);
          this.state = 'driving';
          return;
        }
      } else {
        this.state = 'idle';
      }
    } else if (this.role === 'police' && distanceToPlayer < 28) {
      this.state = 'chase';
      target = player;
      moveSpeed = distanceToPlayer > 5 ? 3.8 : 0;
      if (distanceToPlayer < 2.1 && this.attackCooldown <= 0) {
        context.damagePlayer(7);
        this.attackCooldown = 1.1;
      }
    } else if (this.role === 'police' && this.homeVehicle && !this.homeVehicle.driver) {
      this.state = 'returning';
      target = this.homeVehicle.position;
      moveSpeed = 3.2;
    } else {
      if (this.state === 'chase' || this.state === 'flee') this.state = 'idle';
      if (this.decisionTimer <= 0 || distance2D(this.position, this.target) < 1.5) {
        this.decisionTimer = 3 + this.random() * 5;
        const angle = this.random() * Math.PI * 2;
        const radius = 3 + this.random() * 10;
        this.target = { x: this.home.x + Math.cos(angle) * radius, z: this.home.z + Math.sin(angle) * radius };
      }
      target = this.target;
      moveSpeed = distance2D(this.position, target) > 1 ? 1.15 : 0;
    }

    if (context.noisePosition && distance2D(this.position, context.noisePosition) < 24 && this.role !== 'police') {
      this.state = 'flee';
      target = { x: this.position.x + (this.position.x - context.noisePosition.x) * 2, z: this.position.z + (this.position.z - context.noisePosition.z) * 2 };
      moveSpeed = 4.2;
    }

    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    this.speed = moveSpeed;
    if (distance > 0.15 && moveSpeed > 0) {
      const desiredHeading = Math.atan2(dx, dz);
      this.group.rotation.y += angleDelta(desiredHeading, this.group.rotation.y) * Math.min(1, delta * 7);
      const step = Math.min(distance, moveSpeed * delta);
      const next = resolveCollisions(
        { x: this.position.x + dx / distance * step, z: this.position.z + dz / distance * step },
        0.38,
        context.colliders,
      );
      this.group.position.x = next.x;
      this.group.position.z = next.z;
    }
    const swing = Math.sin(this.phase) * Math.min(0.65, this.speed * 0.14);
    this.leftLeg.rotation.x = swing;
    this.rightLeg.rotation.x = -swing;
    this.leftArm.rotation.x = -swing * 0.7;
    this.rightArm.rotation.x = swing * 0.7;
  }
}

export class Drone {
  constructor(scene, materials, options = {}) {
    this.scene = scene;
    this.materials = materials;
    this.group = new THREE.Group();
    this.group.position.set(options.x || 0, options.y || 4, options.z || 0);
    this.health = 60;
    this.alive = true;
    this.phase = Math.random() * Math.PI * 2;
    this.attackCooldown = 1 + Math.random() * 2;
    this.velocity = new THREE.Vector3();
    this.build();
    scene.add(this.group);
  }

  build() {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), this.materials.darkMetal);
    body.scale.set(1.25, 0.55, 1);
    body.castShadow = true;
    this.group.add(body);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6), this.materials.red);
    eye.position.set(0, -0.08, 0.57);
    this.group.add(eye);
    this.rotors = [];
    for (const x of [-0.85, 0.85]) {
      for (const z of [-0.65, 0.65]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.09, 0.12), this.materials.metal);
        arm.position.set(x * 0.55, 0, z * 0.55);
        arm.rotation.y = Math.atan2(z, x);
        this.group.add(arm);
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.035, 16), this.materials.darkMetal);
        rotor.position.set(x, 0.12, z);
        this.group.add(rotor);
        this.rotors.push(rotor);
      }
    }
    const light = new THREE.PointLight(0xff5544, 2, 5);
    light.position.set(0, -0.2, 0.5);
    this.group.add(light);
  }

  get position() {
    return this.group.position;
  }

  hit(damage) {
    if (!this.alive) return false;
    this.health -= damage;
    if (this.health <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  update(delta, context) {
    this.phase += delta * 12;
    for (const rotor of this.rotors) rotor.rotation.y += delta * 35;
    if (!this.alive) {
      this.velocity.y -= 9.8 * delta;
      this.group.position.addScaledVector(this.velocity, delta);
      this.group.rotation.z += delta * 4;
      if (this.group.position.y < 0.35) {
        this.group.position.y = 0.35;
        this.velocity.set(0, 0, 0);
      }
      return;
    }
    const player = context.playerPosition;
    const dx = player.x - this.group.position.x;
    const dz = player.z - this.group.position.z;
    const distance = Math.hypot(dx, dz);
    const desiredX = player.x - dx / Math.max(distance, 1) * 10 + Math.sin(this.phase * 0.17) * 4;
    const desiredZ = player.z - dz / Math.max(distance, 1) * 10 + Math.cos(this.phase * 0.13) * 4;
    this.group.position.x += (desiredX - this.group.position.x) * delta * 0.35;
    this.group.position.z += (desiredZ - this.group.position.z) * delta * 0.35;
    this.group.position.y = 3.8 + Math.sin(this.phase * 0.23) * 0.65;
    this.group.rotation.y = Math.atan2(dx, dz);
    this.attackCooldown -= delta;
    if (distance < 24 && this.attackCooldown <= 0) {
      context.damagePlayer(4);
      this.attackCooldown = 1.8 + Math.random();
    }
  }
}
