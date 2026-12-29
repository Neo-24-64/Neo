import * as THREE from 'three';
import { createMaterials } from './textures.js';
import { createWorld, updateWorld } from './world.js';
import { Character, Drone } from './characters.js';
import { Vehicle } from './vehicles.js';
import { Effects, createPostprocessing } from './effects.js';
import { GameAudio } from './audio.js';
import { createWeapon } from './weapon.js';
import { UI } from './ui.js';
import { clamp, distance2D, resolveCollisions, validateSave } from './logic.js';

const SAVE_KEY = 'rivages-ambre-save-v48';

async function init() {
  const canvas = document.querySelector('#game');
  const landing = document.querySelector('#landing');
  const hud = document.querySelector('#hud');
  const pauseMenu = document.querySelector('#pauseMenu');
  const sleepScreen = document.querySelector('#sleepScreen');
  const loading = document.querySelector('#loading');
  const ui = new UI();
  const audio = new GameAudio();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 720);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  let quality = localStorage.getItem('rivages-quality') || 'medium';
  if (!['low', 'medium', 'high'].includes(quality)) quality = 'medium';
  const materials = createMaterials();
  const world = createWorld(scene, materials, quality, renderer);
  const effects = new Effects(scene, quality);
  let postprocessing = createPostprocessing(renderer, scene, camera, quality);
  const weapon = createWeapon(camera, materials);
  const player = new Character(scene, materials, { isPlayer: true, name: 'Voyageur', x: -165, z: 8 });
  player.group.visible = false;
  const characters = [player];
  const drones = [];
  const vehicles = [];
  const keys = {};
  const raycaster = new THREE.Raycaster();
  const center = new THREE.Vector2(0, 0);
  const state = {
    started: false,
    paused: false,
    sleeping: false,
    health: 100,
    money: 250,
    ammo: 24,
    kills: 0,
    driving: false,
    currentVehicle: null,
    vehicleSpeed: 0,
    flashlight: false,
    cameraMode: 'exterior',
    time: 16,
    playerY: 0,
    verticalVelocity: 0,
    grounded: true,
    yaw: 0,
    pitch: 0,
    sensitivity: 1,
    recoil: 0,
    shotCooldown: 0,
    noisePosition: null,
    noiseTimer: 0,
    elapsed: 0,
    uiTimer: 0,
    viewReward: false,
  };

  function registerEntity(entity) {
    entity.group.userData.entity = entity;
    entity.group.traverse((object) => {
      object.userData.entity = entity;
    });
  }

  function addDrone(x, y, z) {
    const drone = new Drone(scene, materials, { x, y, z });
    registerEntity(drone);
    drones.push(drone);
  }

  function addVehicle(type, x, z, heading = 0, driver = null, ai = false) {
    const vehicle = new Vehicle(scene, materials, { type, x, z, heading, ai });
    registerEntity(vehicle);
    vehicles.push(vehicle);
    if (driver) {
      registerEntity(driver);
      characters.push(driver);
      driver.homeVehicle = vehicle;
      vehicle.enter(driver, false);
    }
    return vehicle;
  }

  function addPedestrian(x, z, role = 'civil', name = 'Habitant') {
    const character = new Character(scene, materials, { x, z, role, name });
    registerEntity(character);
    characters.push(character);
    return character;
  }

  addDrone(-165, 4.5, -5);
  addDrone(-154, 5.2, 4);
  addDrone(-176, 4.1, 7);
  addVehicle('citadine', -145, 9, Math.PI / 2);
  addVehicle('sport', -151, -8, -Math.PI / 2);
  addVehicle('4x4', -178, 19, Math.PI);
  addVehicle('moto', -157, 18, 0);
  addVehicle('berline', 0, 40, 0, addPedestrian(0, 40, 'civil', 'Conducteur'), true);
  addVehicle('utilitaire', 80, -40, Math.PI / 2, addPedestrian(80, -40, 'civil', 'Livreur'), true);
  addVehicle('service', -80, 120, Math.PI, addPedestrian(-80, 120, 'civil', 'Agent municipal'), true);
  addVehicle('citadine', 160, 40, -Math.PI / 2, addPedestrian(160, 40, 'civil', 'Commute'), true);
  addVehicle('sport', 80, 200, Math.PI / 2, addPedestrian(80, 200, 'civil', 'Course'), true);
  addVehicle('police', 0, -40, 0, addPedestrian(0, -40, 'police', 'Police · Escouade Côtière'), true);
  addVehicle('police', 160, 120, Math.PI, addPedestrian(160, 120, 'police', 'Police · Escouade Est'), true);
  addVehicle('berline', 80, 40, Math.PI / 2);
  addVehicle('utilitaire', -80, -120, 0);
  addVehicle('4x4', 160, -120, Math.PI / 2);
  for (const [x, z] of [[-75, 30], [-5, 50], [75, 30], [155, 50], [-75, 110], [5, 130], [85, 110], [155, 130], [-75, -30], [5, -50], [85, -30], [155, -50], [20, 170], [75, 190], [-90, -190], [50, -190]]) {
    addPedestrian(x, z, 'civil', 'Habitant de Port-Soleil');
  }

  function saveGame(showMessage = true) {
    const data = {
      position: { x: player.position.x, z: player.position.z },
      health: state.health,
      money: state.money,
      kills: state.kills,
      time: state.time,
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      if (showMessage) ui.toast('Partie sauvegardée dans ce navigateur.');
    } catch {
      if (showMessage) ui.toast('La sauvegarde locale est indisponible.');
    }
  }

  function loadGame() {
    try {
      const saved = validateSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'));
      if (!saved) return false;
      player.group.position.set(saved.position.x, 0, saved.position.z);
      state.health = saved.health;
      state.money = saved.money;
      state.kills = saved.kills;
      state.time = saved.time;
      return true;
    } catch {
      return false;
    }
  }

  function damagePlayer(amount) {
    if (!state.started || state.paused || state.sleeping) return;
    state.health = Math.max(0, state.health - amount);
    ui.damage();
    if (state.health <= 0) {
      if (state.driving && state.currentVehicle) state.currentVehicle.exit(player);
      state.driving = false;
      state.currentVehicle = null;
      player.group.position.set(-165, 0, 8);
      state.health = 100;
      state.money = Math.max(0, state.money - 50);
      state.yaw = 0;
      state.pitch = 0;
      state.playerY = 0;
      state.verticalVelocity = 0;
      state.grounded = true;
      ui.toast('Vous vous réveillez au hangar. Perte de 50 $.');
    }
  }

  function showHit() {
    ui.hit();
  }

  function shoot() {
    if (!state.started || state.paused || state.sleeping || state.driving || state.shotCooldown > 0) return;
    if (state.ammo <= 0) {
      ui.toast('Chargeur vide. Rechargez avec R.');
      return;
    }
    state.ammo -= 1;
    state.shotCooldown = 0.13;
    state.recoil = 0.14;
    state.noisePosition = { x: player.position.x, z: player.position.z };
    state.noiseTimer = 2.5;
    audio.shoot();
    const direction = camera.getWorldDirection(new THREE.Vector3());
    const muzzlePosition = weapon.muzzle.getWorldPosition(new THREE.Vector3());
    effects.muzzle(muzzlePosition, direction);
    weapon.flash.intensity = 24;
    raycaster.setFromCamera(center, camera);
    const targets = [world.group, ...characters.filter((character) => character !== player).map((character) => character.group), ...drones.map((drone) => drone.group), ...vehicles.map((vehicle) => vehicle.group)];
    const hits = raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      if (hit.object.isLine || hit.object.isPoints) continue;
      let entity = hit.object.userData.entity;
      if (!entity) {
        let parent = hit.object.parent;
        while (parent && !entity) {
          entity = parent.userData.entity;
          parent = parent.parent;
        }
      }
      if (entity instanceof Drone) {
        const destroyed = entity.hit(34);
        effects.impact(hit.point, direction);
        showHit();
        if (destroyed) {
          state.kills += 1;
          state.money += 100;
          effects.explosion(entity.position);
          audio.explosion();
          ui.toast(`Drone abattu · +100 $ · ${Math.min(state.kills, 3)}/3`);
          if (state.kills === 3) ui.toast('Mission terminée : les drones du hangar sont neutralisés.');
        }
        break;
      }
      if (entity instanceof Character && entity !== player) {
        const killed = entity.hit(34, player.position);
        effects.impact(hit.point, direction);
        showHit();
        if (killed) {
          state.money += 25;
          ui.toast(`${entity.name} est hors de combat · +25 $`);
        }
        break;
      }
      if (entity instanceof Vehicle) {
        effects.impact(hit.point, direction);
        showHit();
        break;
      }
      effects.impact(hit.point, direction);
      break;
    }
  }

  function reload() {
    if (state.driving) return;
    state.ammo = 24;
    ui.toast('Chargeur rechargé.');
    audio.ui();
  }

  function sleep() {
    if (state.sleeping) return;
    state.sleeping = true;
    state.time = 6;
    state.health = 100;
    sleepScreen.classList.remove('hidden');
    saveGame(false);
    window.setTimeout(() => {
      sleepScreen.classList.add('hidden');
      state.sleeping = false;
      ui.toast('Matin à Port-Soleil. Santé restaurée et partie sauvegardée.');
    }, 1800);
  }

  function interact() {
    if (!state.started || state.paused || state.sleeping) return;
    if (state.driving && state.currentVehicle) {
      const vehicle = state.currentVehicle;
      vehicle.exit(player);
      state.driving = false;
      state.currentVehicle = null;
      state.playerY = 0;
      state.verticalVelocity = 0;
      state.grounded = true;
      state.yaw = vehicle.heading + Math.PI;
      ui.toast('Vous sortez du véhicule.');
      return;
    }
    let nearestVehicle = null;
    let nearestDistance = 3.4;
    for (const vehicle of vehicles) {
      const distance = distance2D(player.position, vehicle.position);
      if (distance < nearestDistance) {
        nearestVehicle = vehicle;
        nearestDistance = distance;
      }
    }
    if (nearestVehicle) {
      if (nearestVehicle.driver) {
        const driverName = nearestVehicle.driver.name;
        nearestVehicle.steal(player);
        ui.toast(`Véhicule volé ! ${driverName} en sort.`);
      } else {
        nearestVehicle.enter(player, true);
        ui.toast(`${nearestVehicle.label} prismé. ZQSD pour conduire.`);
      }
      state.driving = true;
      state.currentVehicle = nearestVehicle;
      state.playerY = 0;
      state.verticalVelocity = 0;
      state.grounded = true;
      state.yaw = nearestVehicle.heading + Math.PI;
      state.pitch = 0;
      audio.ui();
      return;
    }
    let nearestInteraction = null;
    let interactionDistance = Infinity;
    for (const interaction of world.interactables) {
      const distance = distance2D(player.position, interaction);
      if (distance < interaction.radius && distance < interactionDistance) {
        nearestInteraction = interaction;
        interactionDistance = distance;
      }
    }
    if (nearestInteraction?.type === 'sleep') sleep();
    if (nearestInteraction?.type === 'view' && !state.viewReward) {
      state.viewReward = true;
      state.money += 50;
      ui.toast('Point de vue découvert · +50 $');
      saveGame(false);
    }
  }

  function updateInteractionPrompt() {
    if (state.driving && state.currentVehicle) {
      ui.interactionLabel(`Sortir de ${state.currentVehicle.label}`);
      return;
    }
    let label = null;
    let nearest = 3.4;
    for (const vehicle of vehicles) {
      const distance = distance2D(player.position, vehicle.position);
      if (distance < nearest) {
        nearest = distance;
        label = vehicle.driver ? `Voler ${vehicle.label} · ${vehicle.driver.name} en sortira` : `Conduire ${vehicle.label}`;
      }
    }
    if (!label) {
      for (const interaction of world.interactables) {
        if (distance2D(player.position, interaction) < interaction.radius) label = interaction.label;
      }
    }
    ui.interactionLabel(label);
  }

  function updateOnFoot(delta) {
    const forwardInput = (keys.KeyW || keys.KeyZ ? 1 : 0) - (keys.KeyS ? 1 : 0);
    const sideInput = (keys.KeyD ? 1 : 0) - (keys.KeyA || keys.KeyQ ? 1 : 0);
    const length = Math.hypot(forwardInput, sideInput) || 1;
    const forward = forwardInput / length;
    const side = sideInput / length;
    const running = keys.ShiftLeft || keys.ShiftRight;
    const speed = running ? 6.4 : 3.4;
    const dx = (-Math.sin(state.yaw) * forward + Math.cos(state.yaw) * side) * speed * delta;
    const dz = (-Math.cos(state.yaw) * forward - Math.sin(state.yaw) * side) * speed * delta;
    const resolved = resolveCollisions({ x: player.position.x + dx, z: player.position.z + dz }, 0.38, world.colliders);
    player.position.x = resolved.x;
    player.position.z = resolved.z;
    if (keys.Space && state.grounded) {
      state.verticalVelocity = 5.8;
      state.grounded = false;
    }
    if (!state.grounded) {
      state.verticalVelocity -= 15 * delta;
      state.playerY += state.verticalVelocity * delta;
      if (state.playerY <= 0) {
        state.playerY = 0;
        state.verticalVelocity = 0;
        state.grounded = true;
      }
    }
    player.position.y = state.playerY;
    player.group.rotation.y = state.yaw + Math.PI;
    const moving = Math.abs(forwardInput) + Math.abs(sideInput) > 0;
    const bob = moving && state.grounded ? Math.sin(state.elapsed * (running ? 14 : 9)) * 0.035 : 0;
    camera.position.set(player.position.x, state.playerY + 1.65 + bob, player.position.z);
    camera.rotation.set(state.pitch - state.recoil * 0.35, state.yaw, 0);
  }

  function updateDriving(delta) {
    const vehicle = state.currentVehicle;
    if (!vehicle) {
      state.driving = false;
      return;
    }
    const throttle = keys.KeyW || keys.KeyZ ? 1 : 0;
    const brake = keys.KeyS ? 1 : 0;
    const steer = (keys.KeyA || keys.KeyQ ? 1 : 0) - (keys.KeyD ? 1 : 0);
    vehicle.update(delta, { input: { throttle, brake, steer }, colliders: world.colliders, playerPosition: player.position, elapsed: state.elapsed });
    state.vehicleSpeed = vehicle.speed;
    player.position.copy(vehicle.position);
    const forward = new THREE.Vector3(Math.sin(vehicle.heading), 0, Math.cos(vehicle.heading));
    if (state.cameraMode === 'interior') {
      camera.position.copy(vehicle.position).add(new THREE.Vector3(0, 1.45, 0)).addScaledVector(forward, 0.25);
      camera.lookAt(vehicle.position.clone().addScaledVector(forward, 12).add(new THREE.Vector3(0, 1.2, 0)));
    } else {
      camera.position.copy(vehicle.position).addScaledVector(forward, -7).add(new THREE.Vector3(0, 3.4, 0));
      camera.lookAt(vehicle.position.clone().addScaledVector(forward, 5).add(new THREE.Vector3(0, 1.1, 0)));
    }
    audio.setEngine(vehicle.speed, true);
  }

  function updatePolice(delta) {
    for (const character of characters) {
      if (character.role !== 'police' || !character.alive) continue;
      character.exitCooldown = Math.max(0, (character.exitCooldown || 0) - delta);
      character.returnTimer = Math.max(0, (character.returnTimer || 0) - delta);
      const distance = distance2D(character.vehicle ? character.vehicle.position : character.position, player.position);
      if (character.vehicle && distance < 19 && character.exitCooldown <= 0) {
        const vehicle = character.vehicle;
        vehicle.exit(character);
        character.state = 'chase';
        character.homeVehicle = vehicle;
        character.exitCooldown = 18;
        character.returnTimer = 10;
        ui.toast('Un policier sort de son véhicule.');
      } else if (!character.vehicle && character.state === 'chase' && (distance > 34 || character.returnTimer <= 0)) {
        character.state = 'returning';
      }
    }
  }

  function update(delta) {
    state.elapsed += delta;
    state.time = (state.time + delta * 0.008) % 24;
    state.shotCooldown = Math.max(0, state.shotCooldown - delta);
    state.recoil = Math.max(0, state.recoil - delta * 0.8);
    state.noiseTimer = Math.max(0, state.noiseTimer - delta);
    if (state.noiseTimer <= 0) state.noisePosition = null;
    weapon.flash.intensity = Math.max(0, weapon.flash.intensity - delta * 180);
    weapon.group.position.y = -0.34 - state.recoil * 0.3;
    weapon.group.rotation.x = -0.04 + state.recoil * 0.5;
    weapon.flashlight.intensity = state.flashlight ? 32 : 0;
    weapon.beam.visible = state.flashlight;
    if (state.driving) updateDriving(delta);
    else updateOnFoot(delta);
    const context = {
      playerPosition: player.position,
      colliders: world.colliders,
      damagePlayer,
      noisePosition: state.noisePosition,
      elapsed: state.elapsed,
    };
    for (const character of characters) character.update(delta, context);
    for (const drone of drones) drone.update(delta, context);
    for (const vehicle of vehicles) {
      if (vehicle !== state.currentVehicle) vehicle.update(delta, { ...context, input: { throttle: 0, brake: 0, steer: 0 } });
    }
    updatePolice(delta);
    updateWorld(world, delta, state.elapsed, state.time);
    effects.update(delta, state.elapsed);
    audio.setEngine(state.vehicleSpeed, state.driving);
    state.uiTimer -= delta;
    if (state.uiTimer <= 0) {
      state.uiTimer = 0.1;
      ui.update(state, player, vehicles, drones, world);
      updateInteractionPrompt();
    }
  }

  function setPaused(paused) {
    if (!state.started) return;
    state.paused = paused;
    pauseMenu.classList.toggle('hidden', !paused);
    if (paused) {
      document.exitPointerLock?.();
      audio.setEngine(0, false);
    } else {
      canvas.requestPointerLock?.();
    }
  }

  function applyQuality() {
    localStorage.setItem('rivages-quality', quality);
    renderer.setPixelRatio(quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.5));
    renderer.shadowMap.enabled = quality !== 'low';
    world.sun.castShadow = quality !== 'low';
    if (world.reflection) world.reflection.visible = quality !== 'low';
    if (postprocessing) postprocessing.composer.dispose();
    postprocessing = createPostprocessing(renderer, scene, camera, quality);
    effects.quality = quality;
    ui.toast(`Qualité graphique : ${quality === 'low' ? 'Fluide' : quality === 'medium' ? 'Équilibrée' : 'Cinéma'}.`);
  }

  document.querySelector('#startButton').addEventListener('click', () => {
    audio.start();
    state.started = true;
    landing.classList.add('hidden');
    hud.classList.remove('hidden');
    if (loadGame()) ui.toast('Sauvegarde locale chargée.');
    else ui.toast('Bienvenue à Port-Soleil. Abats les trois drones.');
    canvas.requestPointerLock?.();
  });
  document.querySelector('#resumeButton').addEventListener('click', () => setPaused(false));
  document.querySelector('#pauseButton').addEventListener('click', () => setPaused(true));
  document.querySelector('#saveButton').addEventListener('click', () => saveGame());
  document.querySelector('#saveMenuButton').addEventListener('click', () => saveGame());
  document.querySelector('#restartButton').addEventListener('click', () => {
    localStorage.removeItem(SAVE_KEY);
    window.location.reload();
  });
  document.querySelector('#qualitySelect').value = quality;
  document.querySelector('#qualitySelect').addEventListener('change', (event) => {
    quality = event.target.value;
    applyQuality();
  });
  document.querySelector('#sensitivityInput').addEventListener('input', (event) => {
    state.sensitivity = Number(event.target.value);
    document.querySelector('#sensitivityValue').value = state.sensitivity.toFixed(1);
  });

  window.addEventListener('keydown', (event) => {
    keys[event.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (event.code === 'KeyE' && !event.repeat) interact();
    if (event.code === 'KeyR' && !event.repeat) reload();
    if (event.code === 'KeyF' && !event.repeat && !state.driving) {
      state.flashlight = !state.flashlight;
      ui.toast(state.flashlight ? 'Lampe du fusil allumée.' : 'Lampe du fusil éteinte.');
    }
    if (event.code === 'KeyV' && !event.repeat && state.driving) {
      state.cameraMode = state.cameraMode === 'exterior' ? 'interior' : 'exterior';
      ui.toast(`Caméra ${state.cameraMode === 'interior' ? 'intérieure' : 'extérieure'}.`);
    }
    if (event.code === 'Escape' && state.started) setPaused(true);
  });
  window.addEventListener('keyup', (event) => {
    keys[event.code] = false;
  });
  window.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== canvas || state.paused || state.driving) return;
    state.yaw -= event.movementX * 0.0022 * state.sensitivity;
    state.pitch = clamp(state.pitch - event.movementY * 0.0022 * state.sensitivity, -1.35, 1.35);
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0 || !state.started) return;
    if (document.pointerLockElement !== canvas) {
      canvas.requestPointerLock?.();
      return;
    }
    shoot();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('pointerlockchange', () => {
    if (state.started && !state.paused && document.pointerLockElement !== canvas && !state.sleeping) setPaused(true);
  });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    postprocessing?.setSize(window.innerWidth, window.innerHeight);
  });

  camera.position.set(-165, 1.65, 8);
  camera.rotation.set(0, 0, 0);
  loading.classList.add('hidden');
  let previous = performance.now();
  function frame(now) {
    const delta = Math.min(0.05, Math.max(0, (now - previous) / 1000));
    previous = now;
    if (state.started && !state.paused && !state.sleeping) update(delta);
    else {
      updateWorld(world, delta, state.elapsed, state.time);
      effects.update(delta, state.elapsed);
    }
    postprocessing?.update(state.elapsed, Math.abs(state.vehicleSpeed));
    if (postprocessing) postprocessing.render(delta);
    else renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

init().catch((error) => {
  console.error(error);
  const loading = document.querySelector('#loading');
  loading.classList.remove('hidden');
  loading.innerHTML = `<div class="loader"><span class="brand-mark">◆</span><p>Impossible de démarrer Port-Soleil.</p><p>${error.message}</p></div>`;
});
