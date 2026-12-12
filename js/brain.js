/**
 * biogenesis-3d / brain.js
 * Red neuronal artificial multicapa (MLP) continua para agentes biológicos autónomos.
 * Controla la neuroevolución con mutación gaussiana sin librerías externas.
 */

export class NeuralBrain {
  constructor(inputCount = 6, hiddenCount = 8, outputCount = 3, existingWeights = null) {
    this.inputCount = inputCount;
    this.hiddenCount = hiddenCount;
    this.outputCount = outputCount;

    // Estados de activación guardados para visualización en el Inspector
    this.lastInputs = new Float32Array(inputCount);
    this.lastHidden = new Float32Array(hiddenCount);
    this.lastOutputs = new Float32Array(outputCount);

    if (existingWeights) {
      // Clonación de genoma para descendencia
      this.weightsIH = new Float32Array(existingWeights.weightsIH);
      this.biasH = new Float32Array(existingWeights.biasH);
      this.weightsHO = new Float32Array(existingWeights.weightsHO);
      this.biasO = new Float32Array(existingWeights.biasO);
    } else {
      // Inicialización aleatoria (Xavier / He normalizada)
      this.weightsIH = new Float32Array(inputCount * hiddenCount);
      this.biasH = new Float32Array(hiddenCount);
      this.weightsHO = new Float32Array(hiddenCount * outputCount);
      this.biasO = new Float32Array(outputCount);
      this._initRandom();
    }
  }

  _initRandom() {
    for (let i = 0; i < this.weightsIH.length; i++) {
      this.weightsIH[i] = (Math.random() * 2 - 1) * Math.sqrt(2 / this.inputCount);
    }
    for (let i = 0; i < this.biasH.length; i++) {
      this.biasH[i] = (Math.random() * 2 - 1) * 0.1;
    }
    for (let i = 0; i < this.weightsHO.length; i++) {
      this.weightsHO[i] = (Math.random() * 2 - 1) * Math.sqrt(2 / this.hiddenCount);
    }
    for (let i = 0; i < this.biasO.length; i++) {
      this.biasO[i] = (Math.random() * 2 - 1) * 0.1;
    }
  }

  /**
   * Función de activación Tanh para neuronas
   */
  _tanh(x) {
    return Math.tanh(x);
  }

  /**
   * Función de activación Sigmoide para salidas reguladas [0, 1]
   */
  _sigmoid(x) {
    return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, x))));
  }

  /**
   * Propagación hacia adelante (Feedforward Inference)
   * Entradas esperadas (6):
   * 0: Distancia al nutriente más cercano [0, 1]
   * 1: Desviación angular horizontal hacia el nutriente [-1, 1]
   * 2: Desviación angular vertical hacia el nutriente [-1, 1]
   * 3: Nivel de energía vital de la criatura [0, 1]
   * 4: Velocidad actual [0, 1]
   * 5: Ritmo biológico interno (onda senoidal sin(t)) [-1, 1]
   */
  forward(inputs) {
    for (let i = 0; i < this.inputCount; i++) {
      this.lastInputs[i] = inputs[i];
    }

    // Capa oculta: Tanh(W_ih * X + B_h)
    for (let h = 0; h < this.hiddenCount; h++) {
      let sum = this.biasH[h];
      for (let i = 0; i < this.inputCount; i++) {
        sum += inputs[i] * this.weightsIH[i * this.hiddenCount + h];
      }
      this.lastHidden[h] = this._tanh(sum);
    }

    // Capa de salida:
    // Salida 0: Empuje de propulsión hacia adelante [0, 1] (Sigmoide)
    // Salida 1: Giro en guiñada (Yaw) [-1, 1] (Tanh)
    // Salida 2: Alabeo / Cabeceo vertical (Pitch) [-1, 1] (Tanh)
    for (let o = 0; o < this.outputCount; o++) {
      let sum = this.biasO[o];
      for (let h = 0; h < this.hiddenCount; h++) {
        sum += this.lastHidden[h] * this.weightsHO[h * this.outputCount + o];
      }
      if (o === 0) {
        this.lastOutputs[o] = this._sigmoid(sum);
      } else {
        this.lastOutputs[o] = this._tanh(sum);
      }
    }

    return this.lastOutputs;
  }

  /**
   * Aplica mutación genética darwiniana al reproducirse
   * @param {number} rate Tasa de probabilidad de mutación (ej. 0.15)
   */
  mutate(rate = 0.15) {
    const perturb = (val) => {
      if (Math.random() < rate) {
        // Perturbación aleatoria gaussiana
        return val + (Math.random() * 2 - 1) * 0.45;
      }
      return val;
    };

    for (let i = 0; i < this.weightsIH.length; i++) this.weightsIH[i] = perturb(this.weightsIH[i]);
    for (let i = 0; i < this.biasH.length; i++) this.biasH[i] = perturb(this.biasH[i]);
    for (let i = 0; i < this.weightsHO.length; i++) this.weightsHO[i] = perturb(this.weightsHO[i]);
    for (let i = 0; i < this.biasO.length; i++) this.biasO[i] = perturb(this.biasO[i]);
  }

  /**
   * Clona la arquitectura y el genoma actual
   */
  clone() {
    return new NeuralBrain(this.inputCount, this.hiddenCount, this.outputCount, {
      weightsIH: this.weightsIH,
      biasH: this.biasH,
      weightsHO: this.weightsHO,
      biasO: this.biasO
    });
  }
}