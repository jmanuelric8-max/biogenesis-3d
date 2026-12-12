/**
 * biogenesis-3d / ui.js
 * Gestión de la interfaz HUD y renderizado del Conectoma Neural en Canvas 2D.
 */

export class UIManager {
  constructor(ecosystem, audio) {
    this.ecosystem = ecosystem;
    this.audio = audio;
    this.inspectedCreature = null;
    this.followingCreature = false;

    this.lblPop = document.getElementById('lbl-pop');
    this.lblGen = document.getElementById('lbl-gen');
    this.lblFood = document.getElementById('lbl-food');
    this.lblFps = document.getElementById('lbl-fps');

    this.drawer = document.getElementById('inspector-drawer');
    this.inspName = document.getElementById('insp-name');
    this.inspEnergy = document.getElementById('insp-energy');
    this.barEnergy = document.getElementById('bar-energy');
    this.inspGen = document.getElementById('insp-gen');
    this.inspFoodCount = document.getElementById('insp-food-count');
    this.inspSpeed = document.getElementById('insp-speed');
    this.btnTrack = document.getElementById('btn-track-creature');

    this.brainCanvas = document.getElementById('brain-canvas');
    this.bCtx = this.brainCanvas.getContext('2d');

    this._initEvents();
  }

  _initEvents() {
    document.getElementById('btn-close-insp').addEventListener('click', () => {
      this.closeInspector();
    });

    document.getElementById('btn-feed').addEventListener('click', () => {
      this.ecosystem.spawnNutrientStorm(35);
    });

    const rngMutation = document.getElementById('rng-mutation');
    const valMutation = document.getElementById('val-mutation');
    rngMutation.addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      valMutation.textContent = `${val}%`;
      this.ecosystem.mutationRate = val / 100.0;
    });

    const rngSpeed = document.getElementById('rng-speed');
    const valSpeed = document.getElementById('val-speed');
    rngSpeed.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      valSpeed.textContent = `${val.toFixed(1)}x`;
      window.__SIM_SPEED__ = val;
      this.audio.setSpeed(val);
    });

    this.btnTrack.addEventListener('click', () => {
      this.followingCreature = !this.followingCreature;
      this.btnTrack.textContent = this.followingCreature ? 'Dejar de Seguir 🛑' : 'Seguir con Cámara 🎥';
      this.btnTrack.classList.toggle('primary', !this.followingCreature);
    });
  }

  inspect(creature) {
    this.inspectedCreature = creature;
    this.drawer.classList.add('active');
    this.inspName.textContent = `Especimen #${creature.id}`;
  }

  closeInspector() {
    this.inspectedCreature = null;
    this.followingCreature = false;
    this.drawer.classList.remove('active');
  }

  update(fps) {
    // Telemetría global
    this.lblPop.textContent = this.ecosystem.creatures.length;
    this.lblGen.textContent = `Gen ${this.ecosystem.maxGeneration}`;
    this.lblFood.textContent = this.ecosystem.foodParticles.length;
    this.lblFps.textContent = `${fps} FPS`;

    // Si hay una criatura en inspección
    if (this.inspectedCreature) {
      if (!this.inspectedCreature.alive) {
        this.inspName.textContent = `Especimen #${this.inspectedCreature.id} (Fallecido)`;
        this.inspEnergy.textContent = '0%';
        this.barEnergy.style.width = '0%';
        return;
      }

      const c = this.inspectedCreature;
      const pct = Math.round(c.energy * 100);
      this.inspEnergy.textContent = `${pct}%`;
      this.barEnergy.style.width = `${pct}%`;
      this.inspGen.textContent = `Gen ${c.generation}`;
      this.inspFoodCount.textContent = c.foodConsumed;
      this.inspSpeed.textContent = `${c.vel.length().toFixed(2)} m/s`;

      this._renderBrainGraph(c.brain);
    }
  }

  /**
   * Renderizado en tiempo real del conectoma neural en el Canvas 2D
   */
  _renderBrainGraph(brain) {
    const ctx = this.bCtx;
    const w = this.brainCanvas.width;
    const h = this.brainCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const layerX = [30, w / 2, w - 30];
    const inputsY = [];
    const hiddenY = [];
    const outputsY = [];

    for (let i = 0; i < brain.inputCount; i++) {
      inputsY.push(20 + i * ((h - 40) / (brain.inputCount - 1)));
    }
    for (let i = 0; i < brain.hiddenCount; i++) {
      hiddenY.push(15 + i * ((h - 30) / (brain.hiddenCount - 1)));
    }
    for (let i = 0; i < brain.outputCount; i++) {
      outputsY.push(35 + i * ((h - 70) / (brain.outputCount - 1)));
    }

    // Dibujar sinapsis (pesos) Entrada -> Oculta
    for (let i = 0; i < brain.inputCount; i++) {
      for (let j = 0; j < brain.hiddenCount; j++) {
        const weight = brain.weightsIH[i * brain.hiddenCount + j];
        ctx.beginPath();
        ctx.moveTo(layerX[0], inputsY[i]);
        ctx.lineTo(layerX[1], hiddenY[j]);
        ctx.strokeStyle = weight > 0 ? `rgba(0, 240, 255, ${Math.min(0.6, Math.abs(weight) * 0.4)})` : `rgba(255, 0, 127, ${Math.min(0.6, Math.abs(weight) * 0.4)})`;
        ctx.lineWidth = Math.min(2.0, Math.abs(weight));
        ctx.stroke();
      }
    }

    // Dibujar sinapsis Oculta -> Salida
    for (let i = 0; i < brain.hiddenCount; i++) {
      for (let j = 0; j < brain.outputCount; j++) {
        const weight = brain.weightsHO[i * brain.outputCount + j];
        ctx.beginPath();
        ctx.moveTo(layerX[1], hiddenY[i]);
        ctx.lineTo(layerX[2], outputsY[j]);
        ctx.strokeStyle = weight > 0 ? `rgba(0, 255, 170, ${Math.min(0.6, Math.abs(weight) * 0.4)})` : `rgba(255, 183, 3, ${Math.min(0.6, Math.abs(weight) * 0.4)})`;
        ctx.lineWidth = Math.min(2.0, Math.abs(weight));
        ctx.stroke();
      }
    }

    // Dibujar neuronas (nodos) con brillo de activación
    const drawNodes = (x, yArray, activations, color) => {
      for (let i = 0; i < yArray.length; i++) {
        const val = activations[i] || 0;
        ctx.beginPath();
        ctx.arc(x, yArray[i], 4.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = Math.abs(val) * 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    };

    drawNodes(layerX[0], inputsY, brain.lastInputs, '#00f0ff');
    drawNodes(layerX[1], hiddenY, brain.lastHidden, '#ffffff');
    drawNodes(layerX[2], outputsY, brain.lastOutputs, '#00ffaa');
  }
}