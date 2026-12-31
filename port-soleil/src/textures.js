import * as THREE from 'three';
import { seededRandom } from './logic.js';

const SIZE = 256;

function hash(x, y, seed) {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

function noise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  const top = a + (b - a) * ux;
  const bottom = c + (d - c) * ux;
  return top + (bottom - top) * uy;
}

function fbm(x, y, seed) {
  return noise(x, y, seed) * 0.55 + noise(x * 2.03, y * 2.03, seed + 4) * 0.28 + noise(x * 4.07, y * 4.07, seed + 9) * 0.17;
}

function makeCanvas(width = SIZE, height = SIZE) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function canvasTexture(canvas, color = false) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 4;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function normalFromHeight(heightCanvas, strength = 2.2) {
  const source = heightCanvas.getContext('2d').getImageData(0, 0, SIZE, SIZE).data;
  const canvas = makeCanvas();
  const context = canvas.getContext('2d');
  const image = context.createImageData(SIZE, SIZE);
  const at = (x, y) => source[(((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)) * 4] / 255;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const length = Math.hypot(dx, dy, 1);
      const index = (y * SIZE + x) * 4;
      image.data[index] = (dx / length * 0.5 + 0.5) * 255;
      image.data[index + 1] = (dy / length * 0.5 + 0.5) * 255;
      image.data[index + 2] = (1 / length * 0.5 + 0.5) * 255;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvasTexture(canvas);
}

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function createSurface(kind, seed = 1) {
  const colorCanvas = makeCanvas();
  const heightCanvas = makeCanvas();
  const roughnessCanvas = makeCanvas();
  const aoCanvas = makeCanvas();
  const colorContext = colorCanvas.getContext('2d');
  const heightContext = heightCanvas.getContext('2d');
  const roughnessContext = roughnessCanvas.getContext('2d');
  const aoContext = aoCanvas.getContext('2d');
  const colorImage = colorContext.createImageData(SIZE, SIZE);
  const heightImage = heightContext.createImageData(SIZE, SIZE);
  const roughnessImage = roughnessContext.createImageData(SIZE, SIZE);
  const aoImage = aoContext.createImageData(SIZE, SIZE);
  const random = seededRandom(seed);
  const brickVariation = Array.from({ length: 128 }, () => random());

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const index = (y * SIZE + x) * 4;
      const fine = hash(x, y, seed);
      const broad = fbm(x / 34, y / 34, seed);
      let red;
      let green;
      let blue;
      let height = broad * 120 + fine * 25;
      let roughness = 210 + fine * 35;
      let ao = 225 + broad * 25;

      if (kind === 'brick') {
        const row = Math.floor(y / 32);
        const offset = (row % 2) * 32;
        const bx = (x + offset) % 64;
        const by = y % 32;
        const mortar = bx < 4 || by < 4;
        const brick = Math.floor((x + offset) / 64) + row * 3;
        const variation = brickVariation[brick % brickVariation.length];
        if (mortar) {
          red = 67 + fine * 14;
          green = 65 + fine * 12;
          blue = 59 + fine * 10;
          height = 35 + fine * 20;
          roughness = 245;
          ao = 145 + fine * 35;
        } else {
          red = 92 + variation * 50 + broad * 30;
          green = 48 + variation * 28 + broad * 18;
          blue = 35 + variation * 20 + broad * 12;
          height = 165 + fine * 55;
          roughness = 205 + fine * 40;
          ao = 220 + variation * 30;
          if (hash(Math.floor(x / 8), Math.floor(y / 8), seed + 20) > 0.94) {
            red *= 0.55;
            green *= 0.55;
            blue *= 0.55;
            height -= 65;
          }
        }
      } else if (kind === 'rust') {
        const patch = fbm(x / 22, y / 22, seed + 8);
        red = 75 + broad * 70 + patch * 65;
        green = 35 + patch * 65 + fine * 12;
        blue = 22 + patch * 30;
        height = patch * 150 + fine * 45;
        roughness = 175 + patch * 70;
        ao = 175 + patch * 70;
      } else if (kind === 'fabric') {
        const weave = (Math.sin(x * Math.PI / 2) + Math.sin(y * Math.PI / 2)) * 0.5;
        red = 38 + weave * 12 + broad * 12;
        green = 48 + weave * 10 + broad * 14;
        blue = 46 + weave * 8 + broad * 12;
        height = 90 + weave * 65 + fine * 20;
        roughness = 235 + fine * 20;
        ao = 190 + weave * 50;
      } else if (kind === 'metal') {
        const brush = hash(x, Math.floor(y / 3), seed + 3);
        red = 68 + brush * 30;
        green = 79 + brush * 35 + broad * 12;
        blue = 83 + brush * 38 + broad * 12;
        height = 110 + brush * 35;
        roughness = 55 + brush * 70 + broad * 35;
        ao = 220 + fine * 30;
      } else if (kind === 'road') {
        const patch = Math.sin(x * 0.09) * Math.cos(y * 0.08) * 0.5 + 0.5;
        red = 48 + broad * 18 + fine * 12 + patch * 8;
        green = 52 + broad * 22 + fine * 10;
        blue = 54 + broad * 22 + fine * 10;
        height = broad * 45 + fine * 25;
        roughness = 225 + fine * 25;
        ao = 205 + broad * 45;
      } else if (kind === 'sand') {
        red = 150 + broad * 55 + fine * 20;
        green = 125 + broad * 45 + fine * 18;
        blue = 85 + broad * 35 + fine * 15;
        height = broad * 60 + fine * 35;
        roughness = 235;
        ao = 220 + fine * 30;
      } else {
        const stain = fbm(x / 70 + 10, y / 70, seed + 12);
        red = 92 + broad * 42 + stain * 28;
        green = 98 + broad * 38 + stain * 22;
        blue = 98 + broad * 35 + stain * 20;
        height = broad * 95 + fine * 35;
        roughness = 215 + fine * 35;
        ao = 195 + broad * 55;
        const crack = Math.abs(Math.sin(x * 0.055 + broad * 8) + Math.cos(y * 0.037));
        if (crack < 0.075 && fine > 0.35) {
          red *= 0.45;
          green *= 0.45;
          blue *= 0.45;
          height -= 70;
          ao -= 55;
        }
      }

      colorImage.data[index] = clampByte(red);
      colorImage.data[index + 1] = clampByte(green);
      colorImage.data[index + 2] = clampByte(blue);
      colorImage.data[index + 3] = 255;
      const heightByte = clampByte(height);
      heightImage.data[index] = heightImage.data[index + 1] = heightImage.data[index + 2] = heightByte;
      heightImage.data[index + 3] = 255;
      const roughnessByte = clampByte(roughness);
      roughnessImage.data[index] = roughnessImage.data[index + 1] = roughnessImage.data[index + 2] = roughnessByte;
      roughnessImage.data[index + 3] = 255;
      const aoByte = clampByte(ao);
      aoImage.data[index] = aoImage.data[index + 1] = aoImage.data[index + 2] = aoByte;
      aoImage.data[index + 3] = 255;
    }
  }

  colorContext.putImageData(colorImage, 0, 0);
  heightContext.putImageData(heightImage, 0, 0);
  roughnessContext.putImageData(roughnessImage, 0, 0);
  aoContext.putImageData(aoImage, 0, 0);
  const aoMap = canvasTexture(aoCanvas);
  aoMap.channel = 0;
  return {
    map: canvasTexture(colorCanvas, true),
    normalMap: normalFromHeight(heightCanvas, kind === 'brick' ? 3.4 : 1.8),
    roughnessMap: canvasTexture(roughnessCanvas),
    aoMap,
  };
}

function standardMaterial(kind, options = {}) {
  const maps = createSurface(kind, options.seed || 1);
  return new THREE.MeshStandardMaterial({
    ...maps,
    color: options.color || 0xffffff,
    roughness: options.roughness ?? 1,
    metalness: options.metalness ?? 0,
    normalScale: new THREE.Vector2(options.normalScale ?? 0.8, options.normalScale ?? 0.8),
    side: options.side || THREE.FrontSide,
  });
}

export function createMaterials() {
  return {
    concrete: standardMaterial('concrete', { seed: 11, normalScale: 1 }),
    brick: standardMaterial('brick', { seed: 23, normalScale: 1.15 }),
    rust: standardMaterial('rust', { seed: 37, metalness: 0.35, normalScale: 1 }),
    fabric: standardMaterial('fabric', { seed: 41, normalScale: 0.75 }),
    metal: standardMaterial('metal', { seed: 53, metalness: 0.78, roughness: 0.42, normalScale: 0.45 }),
    road: standardMaterial('road', { seed: 67, normalScale: 0.55 }),
    sand: standardMaterial('sand', { seed: 71, normalScale: 0.65 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x202b30, roughness: 0.48, metalness: 0.72 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x8db5bd, roughness: 0.12, metalness: 0.1, transmission: 0.35, transparent: true, opacity: 0.58 }),
    leaf: new THREE.MeshPhysicalMaterial({ color: 0x49634a, roughness: 0.82, transmission: 0.18, thickness: 0.3, side: THREE.DoubleSide }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x315f68, roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.82 }),
    white: new THREE.MeshStandardMaterial({ color: 0xd8d6c8, roughness: 0.8 }),
    black: new THREE.MeshStandardMaterial({ color: 0x11191d, roughness: 0.75 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xe5a45c, emissive: 0x8b4b1e, emissiveIntensity: 0.45, roughness: 0.5 }),
    cyan: new THREE.MeshStandardMaterial({ color: 0x79c9c5, emissive: 0x286d70, emissiveIntensity: 0.6, roughness: 0.4 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb94c42, emissive: 0x5c1712, emissiveIntensity: 0.5, roughness: 0.5 }),
  };
}

export function createSky(renderer) {
  const canvas = makeCanvas(1024, 512);
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#283e55');
  gradient.addColorStop(0.42, '#758795');
  gradient.addColorStop(0.67, '#e6a56f');
  gradient.addColorStop(0.78, '#c17e62');
  gradient.addColorStop(1, '#53666d');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1024, 512);
  const sun = context.createRadialGradient(760, 220, 2, 760, 220, 105);
  sun.addColorStop(0, '#fff4cf');
  sun.addColorStop(0.12, '#ffd28c');
  sun.addColorStop(0.35, '#f5a56988');
  sun.addColorStop(1, '#f5a56900');
  context.fillStyle = sun;
  context.fillRect(620, 80, 280, 280);
  const random = seededRandom(84);
  for (let i = 0; i < 42; i += 1) {
    const x = random() * 1024;
    const y = 80 + random() * 210;
    const width = 35 + random() * 130;
    context.fillStyle = `rgba(35, 42, 48, ${0.025 + random() * 0.055})`;
    context.beginPath();
    context.ellipse(x, y, width, 5 + random() * 13, random() * 0.3, 0, Math.PI * 2);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(texture).texture;
  pmrem.dispose();
  return { texture, environment };
}

export function createSignTexture(text, background = '#17282d', foreground = '#e9c28b') {
  const canvas = makeCanvas(512, 128);
  const context = canvas.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, 512, 128);
  context.strokeStyle = foreground;
  context.lineWidth = 4;
  context.strokeRect(8, 8, 496, 112);
  context.fillStyle = foreground;
  context.font = '600 42px monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 256, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
