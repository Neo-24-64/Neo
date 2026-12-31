import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createSignTexture, createSky } from './textures.js';
import { MAP_SIZE, seededRandom } from './logic.js';

const reflectionShader = {
  name: 'RipplingReflector',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    time: { value: 0 },
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec2 vPosition;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vPosition = position.xy;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }
  `,
  fragmentShader: `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float time;
    varying vec4 vUv;
    varying vec2 vPosition;
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec2 projected = vUv.xy / vUv.w;
      projected += vec2(sin(vPosition.x * 2.8 + time * 1.7), cos(vPosition.y * 3.4 + time * 1.3)) * 0.0035;
      vec4 base = texture2D(tDiffuse, projected);
      float shimmer = sin(vPosition.x * 5.0 + time * 2.0) * cos(vPosition.y * 4.0 - time) * 0.035;
      gl_FragColor = vec4(mix(base.rgb, color, 0.18 + shimmer), 0.88);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

function box(parent, material, width, height, depth, x, y, z, options = {}) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

function plane(parent, material, width, depth, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, material, radiusTop, radiusBottom, height, x, y, z, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCollider(world, x, z, width, depth) {
  world.colliders.push({
    minX: x - width / 2,
    maxX: x + width / 2,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
  });
}

function addSign(world, text, x, y, z, rotationY = 0, scale = 1) {
  const material = new THREE.MeshBasicMaterial({ map: createSignTexture(text), side: THREE.DoubleSide });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.5 * scale, 1.35 * scale), material);
  sign.position.set(x, y, z);
  sign.rotation.y = rotationY;
  world.group.add(sign);
  return sign;
}

function addCrate(world, x, z, size = 1.5, y = 0) {
  const crate = box(world.group, world.materials.rust, size, size, size, x, y + size / 2, z);
  crate.userData.surface = 'world';
  world.shootables.push(crate);
  addCollider(world, x, z, size, size);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 1.35, size * 1.35),
    new THREE.MeshBasicMaterial({ color: 0x071014, transparent: true, opacity: 0.32, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(x, 0.025, z);
  world.group.add(shadow);
}

function addTree(world, x, z, scale = 1) {
  const trunk = cylinder(world.group, world.materials.rust, 0.22 * scale, 0.35 * scale, 3.8 * scale, x, 1.9 * scale, z, 8);
  trunk.userData.surface = 'world';
  const crownMaterial = world.materials.leaf.clone();
  crownMaterial.color.setHSL(0.27 + (x + z) * 0.0001, 0.22, 0.28);
  crownMaterial.transmission = 0;
  for (let i = 0; i < 3; i += 1) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry((1.7 - i * 0.25) * scale, 1), crownMaterial);
    crown.position.set(x + (i - 1) * 0.55 * scale, (4.1 + i * 0.65) * scale, z + (i % 2) * 0.4 * scale);
    crown.castShadow = true;
    world.group.add(crown);
  }
  addCollider(world, x, z, 0.65 * scale, 0.65 * scale);
}

function addStreetLight(world, x, z, rotation = 0) {
  const pole = cylinder(world.group, world.materials.darkMetal, 0.09, 0.13, 6.5, x, 3.25, z, 8);
  pole.userData.surface = 'world';
  const arm = box(world.group, world.materials.darkMetal, 1.8, 0.12, 0.12, x + Math.cos(rotation) * 0.8, 6.35, z + Math.sin(rotation) * 0.8);
  arm.rotation.y = -rotation;
  const bulb = box(world.group, world.materials.amber, 0.65, 0.16, 0.35, x + Math.cos(rotation) * 1.55, 6.2, z + Math.sin(rotation) * 1.55);
  bulb.userData.surface = 'world';
  if (world.streetLights < 5) {
    const light = new THREE.PointLight(0xffc47d, 12, 18, 2);
    light.position.set(x, 5.8, z);
    world.group.add(light);
    world.streetLights += 1;
  }
}

function addBuilding(world, config) {
  const { x, z, width, depth, height, name, material = world.materials.brick, house = false } = config;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  world.group.add(group);
  const wall = 0.38;
  const doorWidth = 2.6;
  const frontZ = depth / 2;
  box(group, world.materials.concrete, width, 0.18, depth, 0, 0.09, 0, { castShadow: false });
  box(group, material, width, height, wall, 0, height / 2, -depth / 2);
  box(group, material, wall, height, depth, -width / 2, height / 2, 0);
  box(group, material, wall, height, depth, width / 2, height / 2, 0);
  const sideWidth = (width - doorWidth) / 2;
  box(group, material, sideWidth, height, wall, -width / 2 + sideWidth / 2, height / 2, frontZ);
  box(group, material, sideWidth, height, wall, width / 2 - sideWidth / 2, height / 2, frontZ);
  box(group, material, doorWidth, height - 3.1, wall, 0, 3.1 + (height - 3.1) / 2, frontZ);
  box(group, world.materials.darkMetal, width + 0.5, 0.28, depth + 0.5, 0, height + 0.14, 0);
  addCollider(world, x, z - depth / 2, width, wall);
  addCollider(world, x - width / 2, z, wall, depth);
  addCollider(world, x + width / 2, z, wall, depth);
  addCollider(world, x - width / 2 + sideWidth / 2, z + frontZ, sideWidth, wall);
  addCollider(world, x + width / 2 - sideWidth / 2, z + frontZ, sideWidth, wall);

  const windowMaterial = world.materials.glass;
  for (const side of [-1, 1]) {
    const windowFrame = box(group, world.materials.darkMetal, 0.12, 1.8, 2.2, side * (width / 2 + 0.02), height * 0.58, 0);
    windowFrame.userData.surface = 'world';
    const pane = box(group, windowMaterial, 0.08, 1.45, 1.85, side * (width / 2 + 0.09), height * 0.58, 0, { castShadow: false });
    pane.userData.surface = 'world';
  }
  const sign = addSign(world, name, x, 3.65, z + frontZ + 0.23, 0, Math.min(1, width / 10));
  sign.userData.surface = 'world';
  world.buildings.push({ name, x, z, width, depth, height, group });
  if (house) {
    box(group, world.materials.fabric, 2.3, 0.45, 4.2, -width * 0.22, 0.42, -depth * 0.15);
    box(group, world.materials.white, 1.8, 0.18, 1.1, -width * 0.22, 0.75, -depth * 0.15 - 1.25);
    world.interactables.push({ type: 'sleep', x: x - width * 0.22, z: z - depth * 0.15, radius: 2.8, label: 'Dormir jusqu’au matin' });
  } else {
    addCrate(world, x + width * 0.22, z - depth * 0.2, 1.25);
  }
  return group;
}

function addHangar(world) {
  const x = -165;
  const z = 0;
  const width = 38;
  const depth = 28;
  const height = 12;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  world.group.add(group);
  box(group, world.materials.concrete, width, 0.2, depth, 0, 0.1, 0, { castShadow: false });
  box(group, world.materials.concrete, width, height, 0.45, 0, height / 2, -depth / 2);
  box(group, world.materials.brick, 0.45, height, depth, -width / 2, height / 2, 0);
  box(group, world.materials.brick, 0.45, height, depth, width / 2, height / 2, 0);
  box(group, world.materials.concrete, width, 3.8, 0.45, 0, height - 1.9, depth / 2);
  box(group, world.materials.rust, 8, height - 3.8, 0.45, -15, (height - 3.8) / 2, depth / 2);
  box(group, world.materials.rust, 8, height - 3.8, 0.45, 15, (height - 3.8) / 2, depth / 2);
  box(group, world.materials.rust, width + 1, 0.35, depth + 1, 0, height + 0.18, 0);
  addCollider(world, x, z - depth / 2, width, 0.45);
  addCollider(world, x - width / 2, z, 0.45, depth);
  addCollider(world, x + width / 2, z, 0.45, depth);
  addCollider(world, x - 15, z + depth / 2, 8, 0.45);
  addCollider(world, x + 15, z + depth / 2, 8, 0.45);
  addCollider(world, x, z + depth / 2, 22, 0.45);
  world.colliders.pop();
  for (const side of [-1, 1]) {
    for (let i = -1; i <= 1; i += 1) {
      const wz = i * 7;
      box(group, world.materials.darkMetal, 0.16, 3.4, 4.8, side * (width / 2 + 0.03), 7.2, wz);
      box(group, world.materials.glass, 0.1, 3.0, 4.35, side * (width / 2 + 0.12), 7.2, wz, { castShadow: false });
      box(group, world.materials.darkMetal, 0.18, 0.16, 4.8, side * (width / 2 + 0.15), 7.2, wz);
    }
  }
  addSign(world, 'HANGAR 07', x, 5.2, z + depth / 2 + 0.28, 0, 1.35);
  for (let i = 0; i < 5; i += 1) addCrate(world, x - 12 + i * 5.5, z - 8 + (i % 2) * 3, 1.4 + (i % 3) * 0.25);
  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0xffd49a, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = -1; i <= 1; i += 1) {
    const start = new THREE.Vector3(x - width / 2, 8.5, i * 7);
    const end = new THREE.Vector3(x + 8, 0.3, i * 7 + 4);
    const direction = end.clone().sub(start);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.25, direction.length(), 12, 1, true), beamMaterial);
    beam.position.copy(start).add(end).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    world.group.add(beam);
  }
  const random = seededRandom(99);
  for (let i = 0; i < 32; i += 1) {
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.45 + random() * 0.5, 0.25 + random() * 0.45), world.materials.leaf);
    leaf.position.set(x - width / 2 - 0.3 + random() * 0.8, 2 + random() * 8, -depth / 2 + random() * depth);
    leaf.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
    world.group.add(leaf);
  }
  if (world.quality !== 'low') {
    const reflection = new Reflector(new THREE.PlaneGeometry(29, 20), {
      clipBias: 0.003,
      textureWidth: world.quality === 'high' ? 512 : 256,
      textureHeight: world.quality === 'high' ? 512 : 256,
      color: 0x789b9a,
      shader: reflectionShader,
      multisample: 0,
    });
    reflection.rotation.x = -Math.PI / 2;
    reflection.position.set(x, 0.23, z);
    world.group.add(reflection);
    world.reflection = reflection;
  } else {
    plane(world.group, world.materials.water, 29, 20, x, 0.23, z);
  }
  world.buildings.push({ name: 'HANGAR 07', x, z, width, depth, height, group });
}

function addRoads(world) {
  const roadMaterial = world.materials.road;
  const sidewalkMaterial = world.materials.concrete.clone();
  sidewalkMaterial.color.set(0xa3a39a);
  for (const x of [-80, 0, 80, 160]) {
    plane(world.group, sidewalkMaterial, 18, MAP_SIZE, x, 0.015, 0);
    plane(world.group, roadMaterial, 12, MAP_SIZE, x, 0.035, 0);
    for (let z = -260; z <= 260; z += 18) box(world.group, world.materials.white, 0.18, 0.025, 7, x, 0.065, z, { castShadow: false });
  }
  for (const z of [-120, -40, 40, 120, 200]) {
    plane(world.group, sidewalkMaterial, MAP_SIZE, 18, 0, 0.018, z);
    plane(world.group, roadMaterial, MAP_SIZE, 12, 0, 0.04, z);
    for (let x = -260; x <= 260; x += 18) box(world.group, world.materials.white, 7, 0.025, 0.18, x, 0.07, z, { castShadow: false });
  }
}

function addOcean(world) {
  const oceanMaterial = world.materials.water.clone();
  oceanMaterial.normalMap = world.materials.road.normalMap.clone();
  oceanMaterial.normalMap.needsUpdate = true;
  oceanMaterial.normalScale.set(0.35, 0.35);
  oceanMaterial.roughness = 0.22;
  oceanMaterial.opacity = 0.9;
  const ocean = plane(world.group, oceanMaterial, 220, 620, -330, -0.02, 0);
  ocean.receiveShadow = false;
  world.ocean = ocean;
  plane(world.group, world.materials.sand, 38, 620, -211, 0.02, 0);
  for (let i = 0; i < 3; i += 1) {
    const boat = new THREE.Group();
    const hull = box(boat, world.materials.rust, 3.2, 0.7, 7, 0, 0.35, 0);
    hull.geometry = new THREE.CylinderGeometry(1.6, 1.1, 7, 4, 1, false, Math.PI / 4);
    hull.rotation.x = Math.PI / 2;
    box(boat, world.materials.white, 2.1, 1.3, 2.4, 0, 1.25, -0.5);
    box(boat, world.materials.glass, 1.7, 0.65, 0.08, 0, 1.5, 0.75);
    cylinder(boat, world.materials.darkMetal, 0.06, 0.06, 4.5, 0, 3.4, -0.5, 8);
    boat.position.set(-275 - i * 25, -0.05, -100 + i * 105);
    boat.rotation.y = i * 1.7;
    world.group.add(boat);
    world.boats.push({ group: boat, phase: i * 2.1, baseX: boat.position.x, baseZ: boat.position.z });
  }
}

function isNearRoad(x, z) {
  return [-80, 0, 80, 160].some((road) => Math.abs(x - road) < 12) || [-120, -40, 40, 120, 200].some((road) => Math.abs(z - road) < 12);
}

function isInsideBuilding(world, x, z, margin = 2) {
  return world.buildings.some((building) => Math.abs(x - building.x) < building.width / 2 + margin && Math.abs(z - building.z) < building.depth / 2 + margin);
}

function addProps(world) {
  const random = seededRandom(123);
  for (let i = 0; i < 44; i += 1) {
    const x = -190 + random() * 420;
    const z = -250 + random() * 500;
    if (isNearRoad(x, z) || isInsideBuilding(world, x, z)) continue;
    addTree(world, x, z, 0.65 + random() * 0.75);
  }
  for (const x of [-80, 0, 80, 160]) {
    for (const z of [-120, 40, 200]) addStreetLight(world, x + 8, z + 8, Math.PI / 2);
  }
  for (let i = 0; i < 18; i += 1) {
    const x = -195 + random() * 390;
    const z = -230 + random() * 460;
    if (isNearRoad(x, z) || isInsideBuilding(world, x, z, 1)) continue;
    addCrate(world, x, z, 0.8 + random() * 1.2);
  }
  const viewpoint = new THREE.Group();
  viewpoint.position.set(220, 0, -220);
  box(viewpoint, world.materials.concrete, 12, 0.4, 12, 0, 0.2, 0);
  box(viewpoint, world.materials.darkMetal, 0.2, 2.2, 0.2, -4, 1.3, -4);
  box(viewpoint, world.materials.darkMetal, 0.2, 2.2, 0.2, 4, 1.3, -4);
  box(viewpoint, world.materials.darkMetal, 8.2, 0.2, 0.2, 0, 2.35, -4);
  world.group.add(viewpoint);
  world.interactables.push({ type: 'view', x: 220, z: -220, radius: 4, label: 'Admirer le panorama' });
  addSign(world, 'POINT DE VUE', 220, 3.2, -224, 0, 0.8);
}

export function createWorld(scene, materials, quality = 'medium', renderer) {
  const world = {
    scene,
    group: new THREE.Group(),
    materials,
    quality,
    colliders: [],
    shootables: [],
    interactables: [],
    buildings: [],
    boats: [],
    streetLights: 0,
    reflection: null,
    ocean: null,
  };
  scene.add(world.group);
  const groundMaterial = materials.concrete.clone();
  groundMaterial.color.set(0x64715a);
  groundMaterial.roughness = 1;
  plane(world.group, groundMaterial, MAP_SIZE, MAP_SIZE, 0, -0.08, 0);
  addOcean(world);
  world.colliders.push({ minX: -240, maxX: -205, minZ: -310, maxZ: 310 });
  addRoads(world);
  addHangar(world);

  const buildings = [
    { x: -140, z: 160, width: 24, depth: 18, height: 8, name: 'ENTREPÔT NORD', material: materials.rust },
    { x: -40, z: 160, width: 28, depth: 20, height: 10, name: 'FROID PORTUAIRE', material: materials.concrete },
    { x: -140, z: 240, width: 22, depth: 16, height: 7, name: 'ATELIER 12', material: materials.brick },
    { x: 40, z: 0, width: 20, depth: 18, height: 22, name: 'TOUR AMBRE', material: materials.concrete },
    { x: 120, z: 0, width: 22, depth: 20, height: 16, name: 'BUREAUX DU LARGE', material: materials.brick },
    { x: 40, z: 80, width: 24, depth: 20, height: 18, name: 'HÔTEL CIRCUIT', material: materials.concrete },
    { x: 120, z: 80, width: 18, depth: 18, height: 12, name: 'CAFÉ MARÉE', material: materials.brick },
    { x: 210, z: 0, width: 26, depth: 22, height: 14, name: 'CENTRE COMMERCIAL', material: materials.concrete },
    { x: 210, z: 80, width: 20, depth: 20, height: 10, name: 'STATION SOLIEL', material: materials.brick, house: true },
    { x: 120, z: -80, width: 24, depth: 18, height: 12, name: 'GARAGE EST', material: materials.rust },
    { x: 210, z: -80, width: 22, depth: 18, height: 9, name: 'MARKET 24', material: materials.concrete },
    { x: 40, z: 160, width: 18, depth: 16, height: 7, name: 'MAISON D’AMBRE', material: materials.brick, house: true },
    { x: 120, z: 160, width: 20, depth: 16, height: 8, name: 'VILLA ROSEAU', material: materials.concrete, house: true },
    { x: 40, z: 240, width: 18, depth: 16, height: 7, name: 'MAISON LUNE', material: materials.brick, house: true },
    { x: -40, z: 240, width: 22, depth: 18, height: 8, name: 'RÉSIDENCE EST', material: materials.concrete },
    { x: 210, z: 160, width: 24, depth: 18, height: 12, name: 'HÔTEL PALME', material: materials.concrete },
    { x: 210, z: 240, width: 20, depth: 18, height: 10, name: 'RESTAURANT BAIE', material: materials.brick },
    { x: 120, z: 240, width: 22, depth: 18, height: 9, name: 'HÔTEL DUNE', material: materials.concrete },
    { x: -140, z: -200, width: 22, depth: 16, height: 7, name: 'FERME OUEST', material: materials.rust, house: true },
    { x: -40, z: -220, width: 20, depth: 16, height: 8, name: 'GRANGE CLAIRE', material: materials.brick },
    { x: 40, z: -200, width: 24, depth: 18, height: 10, name: 'DOMAINE HAUT', material: materials.concrete, house: true },
    { x: 120, z: -200, width: 20, depth: 16, height: 8, name: 'REFUGE COLLINE', material: materials.brick, house: true },
    { x: 210, z: -200, width: 18, depth: 16, height: 7, name: 'CABANE SECRÈTE', material: materials.rust },
    { x: 210, z: -160, width: 18, depth: 16, height: 7, name: 'ABRI DU PHARE', material: materials.concrete, house: true },
  ];
  for (const building of buildings) addBuilding(world, building);
  addProps(world);

  const sky = createSky(renderer);
  scene.background = sky.texture;
  scene.environment = sky.environment;
  scene.fog = new THREE.FogExp2(0x8b8580, 0.0032);
  const hemisphere = new THREE.HemisphereLight(0xa9c4d0, 0x3c352c, 1.35);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xffc07a, 3.2);
  sun.position.set(-180, 95, 80);
  sun.castShadow = quality !== 'low';
  sun.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 450;
  sun.shadow.bias = -0.0004;
  sun.target.position.set(-80, 0, 0);
  scene.add(sun, sun.target);
  world.sun = sun;
  world.hemisphere = hemisphere;
  return world;
}

export function updateWorld(world, delta, elapsed, timeOfDay = 16) {
  const solarAngle = (timeOfDay - 6) / 12 * Math.PI;
  const daylight = Math.max(0, Math.sin(solarAngle));
  world.sun.position.set(180 * Math.cos(solarAngle), 20 + daylight * 110, 80);
  world.sun.intensity = 0.12 + daylight * 3.1;
  world.hemisphere.intensity = 0.25 + daylight * 1.1;
  world.scene.backgroundIntensity = 0.16 + daylight * 0.84;
  world.scene.environmentIntensity = 0.18 + daylight * 0.82;
  world.scene.fog.color.setHSL(0.58, 0.12, 0.24 + daylight * 0.28);
  if (world.reflection) world.reflection.material.uniforms.time.value = elapsed;
  if (world.ocean?.material.normalMap) {
    world.ocean.material.normalMap.offset.x = elapsed * 0.008;
    world.ocean.material.normalMap.offset.y = elapsed * 0.004;
  }
  for (const boat of world.boats) {
    boat.group.position.y = -0.05 + Math.sin(elapsed * 0.8 + boat.phase) * 0.18;
    boat.group.rotation.z = Math.sin(elapsed * 0.55 + boat.phase) * 0.035;
    boat.group.position.x = boat.baseX + Math.sin(elapsed * 0.08 + boat.phase) * 12;
    boat.group.position.z = boat.baseZ + Math.cos(elapsed * 0.06 + boat.phase) * 18;
  }
}
