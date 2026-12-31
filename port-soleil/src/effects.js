import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { seededRandom } from './logic.js';

const ColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new THREE.Vector2(1, 1) },
    time: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    uniform float time;
    varying vec2 vUv;
    void main() {
      vec4 source = texture2D(tDiffuse, vUv);
      float luma = dot(source.rgb, vec3(0.299, 0.587, 0.114));
      vec3 coolShadows = source.rgb * vec3(0.82, 0.92, 1.12);
      vec3 warmLights = source.rgb * vec3(1.12, 1.035, 0.88);
      vec3 graded = mix(coolShadows, warmLights, smoothstep(0.18, 0.82, luma));
      float distanceFromCenter = distance(vUv, vec2(0.5));
      float vignette = smoothstep(0.28, 0.78, distanceFromCenter);
      graded *= 1.0 - vignette * 0.38;
      float grain = fract(sin(dot(vUv * resolution + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      graded += grain * 0.012;
      gl_FragColor = vec4(graded, source.a);
    }
  `,
};

export class Effects {
  constructor(scene, quality = 'medium') {
    this.scene = scene;
    this.quality = quality;
    this.random = seededRandom(808);
    this.pool = [];
    this.active = [];
    this.tracers = [];
    this.geometries = {
      spark: new THREE.BoxGeometry(0.035, 0.035, 0.22),
      debris: new THREE.BoxGeometry(0.12, 0.12, 0.12),
      smoke: new THREE.SphereGeometry(0.18, 6, 4),
      shell: new THREE.CylinderGeometry(0.025, 0.025, 0.12, 6),
    };
    this.materials = {
      spark: new THREE.MeshBasicMaterial({ color: 0xffc06a, transparent: true }),
      debris: new THREE.MeshStandardMaterial({ color: 0x62594e, roughness: 0.9, transparent: true }),
      smoke: new THREE.MeshBasicMaterial({ color: 0x7d8581, transparent: true, opacity: 0.25, depthWrite: false }),
      shell: new THREE.MeshStandardMaterial({ color: 0xd5a34e, metalness: 0.8, roughness: 0.3, transparent: true }),
    };
    this.createDust();
  }

  createDust() {
    const count = this.quality === 'low' ? 80 : 240;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = -190 + this.random() * 80;
      positions[i * 3 + 1] = 0.5 + this.random() * 10;
      positions[i * 3 + 2] = -20 + this.random() * 40;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ color: 0xe8c99b, size: 0.035, transparent: true, opacity: 0.38, depthWrite: false });
    this.dust = new THREE.Points(geometry, material);
    this.scene.add(this.dust);
  }

  obtain(type) {
    let particle = this.pool.find((item) => !item.visible);
    if (!particle) {
      const material = this.materials[type].clone();
      particle = new THREE.Mesh(this.geometries[type], material);
      particle.userData.type = type;
      this.scene.add(particle);
      this.pool.push(particle);
    }
    particle.visible = true;
    particle.material.opacity = type === 'smoke' ? 0.28 : 1;
    particle.scale.setScalar(1);
    return particle;
  }

  spawn(type, position, count = 1, direction = null) {
    const amount = this.quality === 'low' ? Math.ceil(count / 2) : count;
    for (let i = 0; i < amount; i += 1) {
      const particle = this.obtain(type);
      particle.position.copy(position);
      particle.position.x += (this.random() - 0.5) * 0.25;
      particle.position.y += (this.random() - 0.5) * 0.25;
      particle.position.z += (this.random() - 0.5) * 0.25;
      const speed = type === 'smoke' ? 0.5 + this.random() : type === 'spark' ? 4 + this.random() * 7 : 1.5 + this.random() * 3;
      particle.userData.velocity = new THREE.Vector3(
        (this.random() - 0.5) * speed,
        (type === 'smoke' ? 0.5 : 1) * this.random() * speed,
        (this.random() - 0.5) * speed,
      );
      if (direction) particle.userData.velocity.addScaledVector(direction, speed * 0.45);
      particle.userData.life = type === 'smoke' ? 1.2 + this.random() : 0.35 + this.random() * 0.65;
      particle.userData.maxLife = particle.userData.life;
      particle.userData.gravity = type === 'smoke' ? -0.15 : type === 'spark' ? 7 : 9.8;
      particle.rotation.set(this.random() * Math.PI, this.random() * Math.PI, this.random() * Math.PI);
      if (!this.active.includes(particle)) this.active.push(particle);
    }
  }

  muzzle(position, direction) {
    this.spawn('spark', position, 8, direction);
    this.spawn('smoke', position, 3, direction);
    this.spawn('shell', position, 1);
    const geometry = new THREE.BufferGeometry().setFromPoints([position.clone(), position.clone().addScaledVector(direction, 32)]);
    const material = new THREE.LineBasicMaterial({ color: 0xffd18a, transparent: true, opacity: 0.65 });
    const tracer = new THREE.Line(geometry, material);
    this.scene.add(tracer);
    this.tracers.push({ line: tracer, life: 0.07 });
  }

  impact(position, direction = null) {
    this.spawn('spark', position, 7, direction);
    this.spawn('debris', position, 4, direction);
  }

  explosion(position) {
    this.spawn('spark', position, 24);
    this.spawn('smoke', position, 14);
    this.spawn('debris', position, 12);
    const light = new THREE.PointLight(0xff8b45, 30, 16, 2);
    light.position.copy(position);
    this.scene.add(light);
    this.tracers.push({ line: light, life: 0.18, light: true });
  }

  update(delta, elapsed) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const particle = this.active[i];
      const data = particle.userData;
      data.life -= delta;
      if (data.life <= 0) {
        particle.visible = false;
        this.active.splice(i, 1);
        continue;
      }
      data.velocity.y -= data.gravity * delta;
      particle.position.addScaledVector(data.velocity, delta);
      particle.rotation.x += delta * 5;
      particle.rotation.z += delta * 3;
      particle.material.opacity = Math.max(0, data.life / data.maxLife) * (data.type === 'smoke' ? 0.28 : 1);
      if (data.type === 'smoke') particle.scale.addScalar(delta * 0.8);
      if (particle.position.y < 0.04 && data.type !== 'smoke') {
        particle.position.y = 0.04;
        data.velocity.multiplyScalar(0.35);
      }
    }
    for (let i = this.tracers.length - 1; i >= 0; i -= 1) {
      const tracer = this.tracers[i];
      tracer.life -= delta;
      if (tracer.life <= 0) {
        this.scene.remove(tracer.line);
        if (!tracer.light) {
          tracer.line.geometry.dispose();
          tracer.line.material.dispose();
        }
        this.tracers.splice(i, 1);
      } else if (!tracer.light) {
        tracer.line.material.opacity = tracer.life / 0.07 * 0.65;
      } else {
        tracer.line.intensity = tracer.life / 0.18 * 30;
      }
    }
    if (this.dust) {
      this.dust.rotation.y = elapsed * 0.006;
      this.dust.position.y = Math.sin(elapsed * 0.15) * 0.15;
    }
  }
}

export function createPostprocessing(renderer, scene, camera, quality = 'medium') {
  if (quality === 'low') return null;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const afterimage = new AfterimagePass(quality === 'high' ? 0.76 : 0.58);
  composer.addPass(afterimage);
  let bloom = null;
  if (quality === 'high') {
    bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.24, 0.45, 0.88);
    composer.addPass(bloom);
  }
  const grade = new ShaderPass(ColorGradeShader);
  grade.uniforms.resolution.value.set(window.innerWidth, window.innerHeight);
  composer.addPass(grade);
  composer.addPass(new OutputPass());
  return {
    composer,
    afterimage,
    grade,
    setSize(width, height) {
      composer.setSize(width, height);
      grade.uniforms.resolution.value.set(width, height);
    },
    update(elapsed, speed = 0) {
      grade.uniforms.time.value = elapsed;
      afterimage.damp = quality === 'high' ? 0.72 + Math.min(0.08, speed * 0.002) : 0.58;
    },
    render(delta) {
      composer.render(delta);
    },
  };
}
