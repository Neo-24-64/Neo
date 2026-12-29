import * as THREE from 'three';

function weaponPart(parent, geometry, material, position, rotation = null) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createWeapon(camera, materials) {
  const group = new THREE.Group();
  group.position.set(0.42, -0.34, -0.62);
  group.rotation.set(-0.04, -0.08, 0);
  camera.add(group);

  weaponPart(group, new THREE.BoxGeometry(0.2, 0.2, 0.72), materials.metal, [0, 0, -0.28]);
  weaponPart(group, new THREE.BoxGeometry(0.16, 0.12, 0.42), materials.darkMetal, [0, -0.13, -0.12]);
  weaponPart(group, new THREE.CylinderGeometry(0.035, 0.035, 0.78, 10), materials.metal, [0, 0.025, -0.91], [Math.PI / 2, 0, 0]);
  weaponPart(group, new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10), materials.darkMetal, [0, 0.025, -1.34], [Math.PI / 2, 0, 0]);
  weaponPart(group, new THREE.BoxGeometry(0.12, 0.28, 0.18), materials.fabric, [0, -0.25, 0.02], [-0.25, 0, 0]);
  weaponPart(group, new THREE.BoxGeometry(0.06, 0.07, 0.28), materials.darkMetal, [0, 0.16, -0.3]);
  weaponPart(group, new THREE.BoxGeometry(0.04, 0.04, 0.04), materials.cyan, [0, 0.21, -0.42]);

  const leftHand = weaponPart(group, new THREE.SphereGeometry(0.13, 10, 7), materials.fabric, [-0.16, -0.18, -0.48]);
  leftHand.scale.set(0.85, 0.8, 1.25);
  const rightHand = weaponPart(group, new THREE.SphereGeometry(0.14, 10, 7), materials.fabric, [0.12, -0.23, 0.02]);
  rightHand.scale.set(0.85, 0.8, 1.2);
  weaponPart(group, new THREE.BoxGeometry(0.18, 0.18, 0.65), materials.fabric, [-0.28, -0.28, -0.05], [0.25, -0.35, 0]);
  weaponPart(group, new THREE.BoxGeometry(0.18, 0.18, 0.65), materials.fabric, [0.28, -0.32, 0.28], [0.25, 0.35, 0]);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.025, -1.46);
  group.add(muzzle);
  const flash = new THREE.PointLight(0xffc06a, 0, 7, 2);
  flash.position.copy(muzzle.position);
  group.add(flash);

  const flashlight = new THREE.SpotLight(0xd5e8e2, 0, 38, Math.PI / 7, 0.5, 1.3);
  flashlight.position.set(0.18, -0.08, 0);
  flashlight.target.position.set(0.18, -0.08, -30);
  camera.add(flashlight, flashlight.target);
  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0xc7e2dc, transparent: true, opacity: 0.028, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 1.45, 24, 16, 1, true), beamMaterial);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0.18, -0.08, -12);
  beam.visible = false;
  camera.add(beam);

  return { group, muzzle, flash, flashlight, beam };
}
