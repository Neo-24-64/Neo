import { formatMoney, MAP_SIZE, zoneAt } from './logic.js';

export class UI {
  constructor() {
    this.zone = document.querySelector('#zoneLabel');
    this.coordinates = document.querySelector('#coordinates');
    this.healthBar = document.querySelector('#healthBar');
    this.healthValue = document.querySelector('#healthValue');
    this.ammo = document.querySelector('#ammoValue');
    this.money = document.querySelector('#moneyValue');
    this.vehicleLabel = document.querySelector('#vehicleLabel');
    this.weaponHint = document.querySelector('#weaponHint');
    this.missionTitle = document.querySelector('#missionTitle');
    this.missionText = document.querySelector('#missionText');
    this.missionCount = document.querySelector('#missionCount');
    this.missionProgress = document.querySelector('#missionProgress');
    this.interaction = document.querySelector('#interaction');
    this.interactionLabel = this.interaction.querySelector('span');
    this.toastElement = document.querySelector('#toast');
    this.hitMarker = document.querySelector('#hitMarker');
    this.damageElement = document.querySelector('#damage');
    this.minimap = document.querySelector('#minimap');
    this.context = this.minimap.getContext('2d');
    this.toastTimer = null;
    this.hitTimer = null;
    this.damageTimer = null;
  }

  toast(message) {
    this.toastElement.textContent = message;
    this.toastElement.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastElement.classList.remove('show'), 2300);
  }

  hit() {
    this.hitMarker.classList.add('show');
    clearTimeout(this.hitTimer);
    this.hitTimer = setTimeout(() => this.hitMarker.classList.remove('show'), 110);
  }

  damage() {
    this.damageElement.classList.add('show');
    clearTimeout(this.damageTimer);
    this.damageTimer = setTimeout(() => this.damageElement.classList.remove('show'), 160);
  }

  interactionLabel(text) {
    if (!text) {
      this.interaction.classList.add('hidden');
      return;
    }
    this.interactionLabel.textContent = text;
    this.interaction.classList.remove('hidden');
  }

  update(state, player, vehicles, drones, world) {
    const zone = zoneAt(player.position.x, player.position.z);
    this.zone.textContent = zone;
    this.coordinates.textContent = `${Math.round(player.position.x)} · ${Math.round(player.position.z)}`;
    this.healthBar.style.width = `${state.health}%`;
    this.healthBar.style.background = state.health < 30 ? 'var(--danger)' : 'var(--cyan)';
    this.healthValue.textContent = Math.ceil(state.health);
    this.ammo.innerHTML = state.driving ? `${Math.round(Math.abs(state.vehicleSpeed) * 3.6)} <small>KM/H</small>` : `${state.ammo} <small>/ ∞</small>`;
    this.money.textContent = formatMoney(state.money);
    this.vehicleLabel.textContent = state.driving ? `${state.currentVehicle.label.toUpperCase()} · CONDUITE` : 'FUSIL · CALIBRE 6,5';
    this.weaponHint.textContent = state.driving ? 'ZQSD CONDUIRE · E SORTIR' : 'CLIC GAUCHE POUR TIRER · F LAMPE';
    this.missionCount.textContent = `${Math.min(state.kills, 3)} / 3 drones`;
    this.missionProgress.style.width = `${Math.min(100, state.kills / 3 * 100)}%`;
    if (state.kills >= 3) {
      this.missionTitle.textContent = 'Port-Soleil vous appartient';
      this.missionText.textContent = 'Explorez la ville, vole un véhicule ou dormez';
    }
    this.drawMinimap(player, vehicles, drones, world);
  }

  drawMinimap(player, vehicles, drones, world) {
    const context = this.context;
    const size = this.minimap.width;
    const scale = size / MAP_SIZE;
    const toMap = (x, z) => ({ x: (x + MAP_SIZE / 2) * scale, y: (z + MAP_SIZE / 2) * scale });
    context.clearRect(0, 0, size, size);
    context.fillStyle = '#142a30';
    context.fillRect(0, 0, size, size);
    context.fillStyle = '#1c4652';
    context.fillRect(0, 0, 65 * scale, size);
    context.strokeStyle = '#40575a';
    context.lineWidth = 5 * scale;
    for (const x of [-80, 0, 80, 160]) {
      const start = toMap(x, -MAP_SIZE / 2);
      const end = toMap(x, MAP_SIZE / 2);
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.stroke();
    }
    for (const z of [-120, -40, 40, 120, 200]) {
      const start = toMap(-MAP_SIZE / 2, z);
      const end = toMap(MAP_SIZE / 2, z);
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.stroke();
    }
    context.fillStyle = '#809087';
    for (const building of world.buildings) {
      const point = toMap(building.x - building.width / 2, building.z - building.depth / 2);
      context.fillRect(point.x, point.y, building.width * scale, building.depth * scale);
    }
    for (const vehicle of vehicles) {
      if (!vehicle.driver) continue;
      const point = toMap(vehicle.position.x, vehicle.position.z);
      context.fillStyle = vehicle.type === 'police' ? '#8ed6d0' : '#d7b276';
      context.fillRect(point.x - 1.5, point.y - 1.5, 3, 3);
    }
    for (const drone of drones) {
      if (!drone.alive) continue;
      const point = toMap(drone.position.x, drone.position.z);
      context.strokeStyle = '#f2b66d';
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(point.x, point.y, 4, 0, Math.PI * 2);
      context.stroke();
    }
    const point = toMap(player.position.x, player.position.z);
    context.save();
    context.translate(point.x, point.y);
    context.rotate(-player.group.rotation.y);
    context.fillStyle = '#b8f1e7';
    context.beginPath();
    context.moveTo(0, -6);
    context.lineTo(4, 5);
    context.lineTo(-4, 5);
    context.closePath();
    context.fill();
    context.restore();
    context.strokeStyle = '#ffffff22';
    context.lineWidth = 1;
    context.strokeRect(0.5, 0.5, size - 1, size - 1);
  }
}
