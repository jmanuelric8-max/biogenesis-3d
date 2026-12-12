/**
 * biogenesis-3d / audio.js
 * Síntesis DSP de audio abisal marino con Web Audio API.
 * Modela resonancia hidrostática a 38 Hz y burbujeo termal sin archivos externos.
 */

export class AbyssalAudioEngine {
  constructor() {
    this.ctx = null;
    this.subOsc = null;
    this.subGain = null;
    this.noiseNode = null;
    this.noiseFilter = null;
    this.isReady = false;
  }

  async init() {
    if (this.isReady) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass({ latencyHint: 'interactive' });

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    // 1. Zumbido hidrostático abisal de baja frecuencia (38 Hz)
    this.subOsc = this.ctx.createOscillator();
    this.subOsc.type = 'sine';
    this.subOsc.frequency.setValueAtTime(38.0, this.ctx.currentTime);

    this.subGain = this.ctx.createGain();
    this.subGain.gain.setValueAtTime(0.14, this.ctx.currentTime);

    this.subOsc.connect(this.subGain);
    this.subGain.connect(this.ctx.destination);
    this.subOsc.start();

    // 2. Ruido rosa filtrado para simular corrientes de fondo marino
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      data[i] = (b0 + b1 + b2) * 0.18;
    }

    this.noiseNode = this.ctx.createBufferSource();
    this.noiseNode.buffer = noiseBuffer;
    this.noiseNode.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'lowpass';
    this.noiseFilter.frequency.setValueAtTime(140, this.ctx.currentTime);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, this.ctx.currentTime);

    this.noiseNode.connect(this.noiseFilter);
    this.noiseFilter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);
    this.noiseNode.start();

    this.isReady = true;
  }

  /**
   * Modula la presión de sonido según la velocidad de la simulación
   */
  setSpeed(multiplier) {
    if (!this.isReady) return;
    this.subOsc.frequency.setTargetAtTime(38.0 * multiplier, this.ctx.currentTime, 0.1);
  }
}