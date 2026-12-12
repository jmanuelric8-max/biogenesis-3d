/**
 * biogenesis-3d / main.js
 * Orquestador principal Three.js, partículas abisales, interacción y bucle a 60 FPS.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EcosystemManager } from './ecosystem.js';
import { AbyssalAudioEngine } from './audio.js';
import { UIManager } from './ui.js';

window.__SIM_SPEED__ = 1.0;

class BioGenesisApp {
  constructor() {
    this.canvas = document.getElementById('abyss-canvas');
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    this.fpsCount = 0;
    this.fpsTimer = performance.now();
    this.currentFps = 60;

    this._initThree();
    this._initAbyssEnvironment();

    this.audio = new AbyssalAudioEngine();
    this.ecosystem = new EcosystemManager(this.scene);
    this.ui = new UIManager(this.ecosystem, this.audio);

    this._initInteractions();

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x02050c);
    this.scene.fog = new THREE.FogExp2(0x02050c, 0.018);

    this.camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    this.defaultCamPos = new THREE.Vector3(0, 18, 48);
    this.camera.position.copy(this.defaultCamPos);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxDistance = 90;
    this.controls.minDistance = 3;

    // Iluminación ambiental y luz puntual suave
    const amb = new THREE.AmbientLight(0x091426, 1.2);
    this.scene.add(amb);

    const point = new THREE.PointLight(0x00f0ff, 2.0, 60);
    point.position.set(0, 0, 0);
    this.scene.add(point);
  }

  /**
   * Nieve marina (marine snow) y contención abisal holográfica
   */
  _initAbyssEnvironment() {
    // Contención esférica translúcida
    const sphereGeo = new THREE.SphereGeometry(35, 32, 32);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.035
    });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    this.scene.add(sphereMesh);

    // Partículas de nieve marina (residuos orgánicos flotantes)
    const snowCount = 450;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount * 3; i++) {
      snowPos[i] = (Math.random() - 0.5) * 80;
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));

    const snowMat = new THREE.PointsMaterial({
      color: 0x336699,
      size: 0.18,
      transparent: true,
      opacity: 0.4
    });
    this.marineSnow = new THREE.Points(snowGeo, snowMat);
    this.scene.add(this.marineSnow);
  }

  _initInteractions() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Modal de inicio de Audio
    const overlay = document.getElementById('audio-overlay');
    document.getElementById('btn-start-sim').addEventListener('click', async () => {
      await this.audio.init();
      overlay.classList.add('hidden');
    });

    document.getElementById('btn-reset-cam').addEventListener('click', () => {
      this.ui.followingCreature = false;
      this.camera.position.copy(this.defaultCamPos);
      this.controls.target.set(0, 0, 0);
    });

    // Clic en pantalla: Raycasting sobre criaturas o agua
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.clientY < 80 || e.clientX > window.innerWidth - 320) return; // Fuera del área de dibujo

      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

      this.raycaster.setFromCamera(this.mouse, this.camera);
      const intersects = this.raycaster.intersectObjects(this.scene.children, true);

      let foundCreature = null;
      for (let hit of intersects) {
        if (hit.object.userData && hit.object.userData.creatureId) {
          foundCreature = this.ecosystem.getCreatureById(hit.object.userData.creatureId);
          break;
        }
      }

      if (foundCreature) {
        this.ui.inspect(foundCreature);
      }
    });
  }

  animate() {
    requestAnimationFrame(this.animate);

    const rawDelta = Math.min(this.clock.getDelta(), 0.1);
    const simDelta = rawDelta * window.__SIM_SPEED__;

    this.ecosystem.update(simDelta);

    // Cámara de seguimiento
    if (this.ui.followingCreature && this.ui.inspectedCreature && this.ui.inspectedCreature.alive) {
      const cPos = this.ui.inspectedCreature.pos;
      this.controls.target.lerp(cPos, 0.08);
    }

    this.controls.update();

    // Movimiento sutil de nieve marina
    if (this.marineSnow) {
      this.marineSnow.rotation.y += 0.0004;
      this.marineSnow.rotation.x += 0.0002;
    }

    this.renderer.render(this.scene, this.camera);

    // Cálculo de FPS
    this.fpsCount++;
    const now = performance.now();
    if (now - this.fpsTimer >= 500) {
      this.currentFps = Math.round((this.fpsCount * 1000) / (now - this.fpsTimer));
      this.fpsCount = 0;
      this.fpsTimer = now;
    }

    this.ui.update(this.currentFps);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new BioGenesisApp();
});