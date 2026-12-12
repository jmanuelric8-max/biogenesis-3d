/**
 * biogenesis-3d / creature.js
 * Criatura bioluminiscente con física de tentáculos blandos Verlet e integración sensorial.
 */

import * as THREE from 'three';
import { NeuralBrain } from './brain.js';

export class Creature {
  constructor(id, position, scene, parentGenome = null, generation = 1) {
    this.id = id;
    this.scene = scene;
    this.generation = generation;
    this.alive = true;
    this.age = 0;
    this.foodConsumed = 0;
    this.energy = 1.0; // [0.0 a 1.0]

    // Genoma neural
    this.brain = parentGenome ? parentGenome.clone() : new NeuralBrain();
    if (parentGenome) {
      this.brain.mutate(0.15);
    }

    // Color genético heredado
    this.hue = parentGenome ? (parentGenome.hue + (Math.random() * 0.1 - 0.05)) % 1.0 : Math.random();
    this.color = new THREE.Color().setHSL(this.hue, 0.9, 0.55);

    // Cinemática de la cabeza (cuerpo rígido)
    this.pos = position.clone();
    this.vel = new THREE.Vector3((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2);
    this.heading = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI * 2);

    // --- FÍSICA DE CUERPOS BLANDOS (VERLET CHAIN) ---
    // El tentáculo trasero se compone de 6 eslabones flexibles
    this.numSegments = 6;
    this.segmentDist = 0.45;
    this.verletNodes = [];
    for (let i = 0; i < this.numSegments; i++) {
      this.verletNodes.push({
        pos: this.pos.clone().sub(this.heading.clone().multiplyScalar(i * this.segmentDist)),
        oldPos: this.pos.clone().sub(this.heading.clone().multiplyScalar(i * this.segmentDist))
      });
    }

    this._buildMesh();
  }

  _buildMesh() {
    this.group = new THREE.Group();

    // 1. Núcleo cefálico bioluminiscente
    const headGeo = new THREE.SphereGeometry(0.5, 16, 16);
    this.headMat = new THREE.MeshStandardMaterial({
      color: this.color,
      emissive: this.color,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.8
    });
    this.headMesh = new THREE.Mesh(headGeo, this.headMat);
    this.headMesh.userData = { creatureId: this.id };
    this.group.add(this.headMesh);

    // 2. Sensores oculares bioluminiscentes
    const eyeGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.25, 0.15, 0.35);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.25, 0.15, 0.35);
    this.headMesh.add(eyeL);
    this.headMesh.add(eyeR);

    // 3. Malla flexible del tentáculo (Spline Curve)
    const points = this.verletNodes.map(n => n.pos);
    this.curve = new THREE.CatmullRomCurve3(points);
    this.tubeGeo = new THREE.TubeGeometry(this.curve, 24, 0.18, 8, false);
    this.tubeMat = new THREE.MeshStandardMaterial({
      color: this.color,
      emissive: this.color,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.85
    });
    this.tubeMesh = new THREE.Mesh(this.tubeGeo, this.tubeMat);
    this.group.add(this.tubeMesh);

    this.scene.add(this.group);
  }

  /**
   * Actualiza la red neuronal, sensores e integración física de Verlet
   */
  update(delta, foodList, bounds) {
    if (!this.alive) return;

    this.age += delta;
    // Consumo metabólico basal continuo
    this.energy -= delta * 0.028;
    if (this.energy <= 0) {
      this.energy = 0;
      this.alive = false;
      return;
    }

    // 1. LECTURA DE SENSORES SENSORIALES
    let nearestFood = null;
    let minDistSq = Infinity;
    for (let f of foodList) {
      const dSq = this.pos.distanceToSquared(f);
      if (dSq < minDistSq) {
        minDistSq = dSq;
        nearestFood = f;
      }
    }

    const sensorInputs = [0, 0, 0, 0, 0, 0];
    if (nearestFood) {
      const toFood = nearestFood.clone().sub(this.pos);
      const dist = Math.sqrt(minDistSq);
      sensorInputs[0] = Math.max(0, 1 - dist / bounds);

      toFood.normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(this.heading).normalize();
      sensorInputs[1] = toFood.dot(right); // Desviación lateral
      sensorInputs[2] = toFood.y;          // Desviación vertical
    }

    sensorInputs[3] = this.energy;
    sensorInputs[4] = Math.min(1.0, this.vel.length() / 4.0);
    sensorInputs[5] = Math.sin(this.age * 3.5); // Ritmo biológico interno

    // 2. INFERENCIA NEURONAL EN TIEMPO REAL
    const outputs = this.brain.forward(sensorInputs);
    const thrust = outputs[0] * 5.2; // Empuje
    const yaw = outputs[1] * 2.8;     // Giro horizontal
    const pitch = outputs[2] * 2.2;   // Inclinación vertical

    // 3. CINEMÁTICA Y ORIENTACIÓN
    this.heading.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw * delta);
    const pitchAxis = new THREE.Vector3(0, 1, 0).cross(this.heading).normalize();
    this.heading.applyAxisAngle(pitchAxis, pitch * delta);
    this.heading.normalize();

    // Aplicación de empuje hidrodinámico
    const force = this.heading.clone().multiplyScalar(thrust * delta);
    this.vel.add(force);
    this.vel.multiplyScalar(0.965); // Fricción viscosa del agua
    this.pos.add(this.vel);

    // Contención esférica en el abismo
    const distFromOrigin = this.pos.length();
    if (distFromOrigin > bounds) {
      this.pos.clampLength(0, bounds);
      this.vel.negate().multiplyScalar(0.5);
    }

    // 4. FÍSICA VERLET EN EL TENTÁCULO
    this.verletNodes[0].pos.copy(this.pos);
    for (let i = 1; i < this.numSegments; i++) {
      const node = this.verletNodes[i];
      const temp = node.pos.clone();
      // Integración Verlet: pos += (pos - oldPos) + fuerza de arrastre
      const velVerlet = node.pos.clone().sub(node.oldPos).multiplyScalar(0.92);
      node.pos.add(velVerlet);
      node.oldPos.copy(temp);
    }

    // Restricciones de distancia (Distance Constraints relaxation)
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < this.numSegments - 1; i++) {
        const p1 = this.verletNodes[i].pos;
        const p2 = this.verletNodes[i + 1].pos;
        const deltaVec = p2.clone().sub(p1);
        const dist = deltaVec.length();
        if (dist > 0.001) {
          const diff = (dist - this.segmentDist) / dist;
          if (i === 0) {
            p2.sub(deltaVec.multiplyScalar(diff));
          } else {
            p1.add(deltaVec.clone().multiplyScalar(diff * 0.5));
            p2.sub(deltaVec.multiplyScalar(diff * 0.5));
          }
        }
      }
    }

    // 5. SINCRONIZACIÓN DE LA MALLA 3D
    this.headMesh.position.copy(this.pos);
    this.headMesh.lookAt(this.pos.clone().add(this.heading));

    // Reconstrucción del tubo del tentáculo
    const pathPoints = this.verletNodes.map(n => n.pos);
    this.curve.points = pathPoints;
    this.tubeGeo.dispose();
    this.tubeGeo = new THREE.TubeGeometry(this.curve, 20, 0.14, 6, false);
    this.tubeMesh.geometry = this.tubeGeo;

    // Pulso bioluminiscente reactivo a la energía
    this.headMat.emissiveIntensity = 0.3 + 0.7 * this.energy;
  }

  consumeFood() {
    this.energy = Math.min(1.0, this.energy + 0.35);
    this.foodConsumed++;
  }

  canReproduce() {
    return this.energy > 0.85 && this.age > 8.0;
  }

  dispose() {
    this.scene.remove(this.group);
    this.headGeo?.dispose();
    this.headMat?.dispose();
    this.tubeGeo?.dispose();
    this.tubeMat?.dispose();
  }
}