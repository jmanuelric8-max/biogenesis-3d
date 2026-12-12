/**
 * biogenesis-3d / ecosystem.js
 * Orquestador poblacional, simulación de nutrientes y selección natural darwiniana.
 */

import * as THREE from 'three';
import { Creature } from './creature.js';

export class EcosystemManager {
  constructor(scene) {
    this.scene = scene;
    this.boundsRadius = 35.0; // Radio del abismo marino
    this.creatures = [];
    this.foodParticles = [];
    this.maxFood = 140;
    this.nextCreatureId = 1;
    this.mutationRate = 0.15;
    this.maxGeneration = 1;

    this._initFoodSystem();
    this._seedInitialPopulation(30);
  }

  _initFoodSystem() {
    // Partículas de nutrientes bioluminiscentes (Instanced / Points)
    this.foodGeo = new THREE.BufferGeometry();
    this.foodPositions = new Float32Array(this.maxFood * 3);

    for (let i = 0; i < this.maxFood; i++) {
      const pos = this._getRandomPointInSphere(this.boundsRadius * 0.95);
      this.foodParticles.push(pos);
      this.foodPositions[i * 3] = pos.x;
      this.foodPositions[i * 3 + 1] = pos.y;
      this.foodPositions[i * 3 + 2] = pos.z;
    }

    this.foodGeo.setAttribute('position', new THREE.BufferAttribute(this.foodPositions, 3));

    const foodMat = new THREE.PointsMaterial({
      color: 0x00ffaa,
      size: 0.35,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.85
    });

    this.foodMesh = new THREE.Points(this.foodGeo, foodMat);
    this.scene.add(this.foodMesh);
  }

  _getRandomPointInSphere(radius) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const r = Math.cbrt(Math.random()) * radius;
    const sinPhi = Math.sin(phi);
    return new THREE.Vector3(
      r * sinPhi * Math.cos(theta),
      r * sinPhi * Math.sin(theta),
      r * Math.cos(phi)
    );
  }

  _seedInitialPopulation(count) {
    for (let i = 0; i < count; i++) {
      const pos = this._getRandomPointInSphere(this.boundsRadius * 0.7);
      const creature = new Creature(this.nextCreatureId++, pos, this.scene, null, 1);
      this.creatures.push(creature);
    }
  }

  spawnNutrientStorm(count = 30) {
    for (let i = 0; i < count; i++) {
      if (this.foodParticles.length < this.maxFood * 1.5) {
        const pos = this._getRandomPointInSphere(this.boundsRadius * 0.9);
        this.foodParticles.push(pos);
      }
    }
    this._syncFoodGeometry();
  }

  _syncFoodGeometry() {
    const posArray = new Float32Array(this.foodParticles.length * 3);
    for (let i = 0; i < this.foodParticles.length; i++) {
      posArray[i * 3] = this.foodParticles[i].x;
      posArray[i * 3 + 1] = this.foodParticles[i].y;
      posArray[i * 3 + 2] = this.foodParticles[i].z;
    }
    this.foodGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    this.foodGeo.attributes.position.needsUpdate = true;
  }

  update(delta) {
    // 1. Actualización de criaturas
    const toSpawn = [];
    const eatThresholdSq = 0.85 * 0.85;

    for (let i = this.creatures.length - 1; i >= 0; i--) {
      const c = this.creatures[i];
      c.brain.mutateRate = this.mutationRate;
      c.update(delta, this.foodParticles, this.boundsRadius);

      // Comprobación de ingesta de nutrientes
      for (let f = this.foodParticles.length - 1; f >= 0; f--) {
        if (c.pos.distanceToSquared(this.foodParticles[f]) < eatThresholdSq) {
          c.consumeFood();
          // Reubicar nutriente en otra zona
          this.foodParticles[f] = this._getRandomPointInSphere(this.boundsRadius * 0.95);
          this._syncFoodGeometry();
          break;
        }
      }

      // Reproducción asexual por energía óptima
      if (c.canReproduce() && this.creatures.length < 55) {
        c.energy -= 0.45; // Coste reproductivo
        const childGen = c.generation + 1;
        if (childGen > this.maxGeneration) this.maxGeneration = childGen;

        const childPos = c.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5));
        toSpawn.push(new Creature(this.nextCreatureId++, childPos, this.scene, c.brain, childGen));
      }

      // Muerte natural por inanición
      if (!c.alive) {
        c.dispose();
        this.creatures.splice(i, 1);
      }
    }

    // Agregar crías nacidas
    for (let baby of toSpawn) {
      this.creatures.push(baby);
    }

    // Garantizar mínimo poblacional para evitar extinción total
    if (this.creatures.length < 12) {
      this._seedInitialPopulation(6);
    }
  }

  getCreatureById(id) {
    return this.creatures.find(c => c.id === id);
  }
}