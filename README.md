# BioGenesis 3D | Artificial Life & Neural Soft-Body Ecosystem

Un simulador 3D de vida artificial abisal donde organismos bioluminiscentes con **cuerpos blandos (Verlet)** evolucionan mediante **redes neuronales continuas (MLP)** y selección natural darwiniana, con inspección del conectoma neural en vivo y audio DSP hidrofónico sintetizado en tiempo real.

Desplegado en vivo en: `https://jmanuelric8-max.github.io/biogenesis-3d/`

---

## 🧬 ¿Qué hace y para qué sirve?

1. **Explicación sencilla:**
   Es un acuario cósmico en 3D habitado por decenas de criaturas con tentáculos móviles. Cada una tiene su propio "cerebro" matemático que procesa lo que ve a su alrededor. Si una criatura aprende a nadar hacia la comida bioluminiscente, sobrevive y tiene crías con tentáculos y cerebros similares. Si no come, muere de hambre. Al pulsar sobre cualquier criatura, se abre un visor de rayos X que muestra sus neuronas encendiéndose en tiempo real mientras nada.

2. **Aplicación en la vida real:**
   - **Robótica Blanda (*Soft Robotics*):** Modelado de submarinos autónomos bioinspirados que sustituyen hélices ruidosas por flagelos undulatorios elásticos para explorar fondos marinos sin perturbar el ecosistema.
   - **Inteligencia Artificial Evolutiva (*Neuroevolution*):** Demostración de algoritmos genéticos aplicados a topologías neuronales que aprenden comportamientos complejos de navegación espacial sin intervención de humanos ni datasets etiquetados.
   - **Dinámica de Poblaciones y Biología Sintética:** Estudio de curvas de supervivencia presa-recurso, capacidad de carga de biomas y presiones de selección natural bajo leyes físicas estables.

3. **¿Por qué impresiona a cualquier ingeniero senior o reclutador?**
   - **Física de Cuerpos Blandos (*Verlet Integration*):** Los flagelos no usan mallas esqueletales preanimadas. Son cadenas dinámicas de eslabones acoplados con restricciones de distancia relajadas (*relaxation constraints*) que reaccionan a la hidrodinámica del empuje generado por la red.
   - **Inferencia Neuronal Continua a 60 FPS:** Cada agente evalúa en paralelo una red neuronal de 6 entradas sensoriales (distancias angulares, velocidad, energía, oscilador interno) a través de una capa oculta de 8 neuronas con activación $Tanh$, controlando empuje y rotación de alabeo/cabeceo de forma fluida.
   - **Visualizador de Conectoma Neural en Tiempo Real:** Interfaz HUD que dibuja en un Canvas 2D separado el flujo eléctrico de las sinapsis (pesos positivos en cian, pesos inhibidores en magenta) y las intensidades de activación de las neuronas en cada fotograma.
   - **Arquitectura Modular de Alto Nivel:** Código desacoplado en módulos ES6 puros (`brain.js`, `creature.js`, `ecosystem.js`, `audio.js`, `ui.js`, `main.js`) sin bundlers ni frameworks pesados.
   - **Síntesis Acústica Abisal Pura:** Generación procedimental de drones de presión a 38 Hz y corrientes de fondo con ruido rosa y filtros paso bajo en la Web Audio API, sin descargar archivos MP3.

---

## 🎮 Controles e Interacción

- **Cámara 3D:**
  - Clic izquierdo y arrastrar: Rotar órbita alrededor del abismo.
  - Rueda del ratón: Zoom in / Zoom out.
  - Clic derecho y arrastrar: Desplazamiento panorámico (*pan*).
- **Interacción con el Ecosistema:**
  - **Clic sobre una criatura:** Abre el **Inspector Neural** para visualizar su cerebro, energía vital, comida consumida y árbol genealógico.
  - Botón **Seguir con Cámara 🎥:** Fija la cámara en la criatura inspeccionada para acompañar su nado en primera persona.
  - Botón **✨ Generar Nutrientes:** Desata una tormenta de biomasa para alimentar a la población.
  - Slider **Tasa de Mutación (1% a 50%):** Controla la agresividad de las perturbaciones genéticas en las crías.
  - Slider **Velocidad del Tiempo (0.5x a 3.0x):** Acelera o ralentiza la simulación evolutiva.

---

## 🛠️ Tecnologías Empleadas

- **Three.js (ES Modules vía CDN):** Mallas procedimentales (Spline Catmull-Rom para tentáculos), partículas de nutrientes y nieve marina.
- **JavaScript Moderno (ES6+):** Programación orientada a objetos modular con arrays tipados (`Float32Array`) para alto rendimiento de matrices neuronales.
- **Web Audio API:** Síntesis sonora acústica de zumbidos hidrostáticos continuos y filtros Butterworth pasobanda.
- **CSS3 Cinemático:** Glassmorphism translúcido con desenfoque de fondo (*backdrop-filter*) e iluminación bioluminiscente.

---

## 🚀 Despliegue en GitHub Pages

1. Crea el repositorio `biogenesis-3d` en GitHub.
2. Sube la estructura de carpetas (`css/`, `js/`, `index.html`, `README.md`) a la rama `main`.
3. Ve a **Settings -> Pages -> Deploy from a branch -> main / (root)**.
4. Tu portafolio maestro `jmanuelric8-max.github.io` lo detectará y desplegará de forma automática.