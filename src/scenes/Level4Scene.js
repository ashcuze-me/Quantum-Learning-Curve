import Phaser from "phaser";
import { mountLevel4 } from "../../lvl4/main.js";
import "../../lvl4/style.css";

const level4Markup = `
  <div id="level4-root">
    <main id="level4-content">
      <header class="top-header">
        <button id="intro" class="secondary-button intro-button" type="button">← INTRO</button>
        <p class="eyebrow">LEVEL 04 / QUANTUM STATES</p>
        <h1>INSIDE A QUBIT</h1>
        <p class="subtitle">Explore how QAOA changes two qubits and their measurement results.</p>
      </header>

      <section class="level-banner">
        <div>
          <span class="section-label">THE BLOCH SPHERE</span>
          <h2>See each qubit's state</h2>
          <p>Adjust the angles below. Drag to rotate the view and inspect the state vectors.</p>
        </div>
        <div class="status-indicator"><span class="status-dot"></span>LIVE SIMULATION</div>
      </section>

      <section class="visualization-panel">
        <div class="panel-heading">
          <h2>Two-qubit state</h2>
          <span class="panel-tag">DRAG TO ROTATE</span>
        </div>
        <div id="bloch-container" aria-label="Interactive Bloch sphere visualization"></div>
        <div class="sphere-legend">
          <span><i class="legend-dot teal"></i>QUBIT 1</span>
          <span><i class="legend-dot blue"></i>QUBIT 2</span>
          <span><i class="legend-dot gold"></i>QAOA interaction</span>
        </div>
        <p class="hint">Use a mouse or touch to rotate the spheres.</p>
      </section>

      <section class="controls-panel">
        <div class="panel-heading">
          <h2>Set circuit angles</h2>
          <span class="panel-tag">0 TO π RADIANS</span>
        </div>
        <div class="control-grid">
          <article class="control-card">
            <div class="control-top">
              <label for="gamma">GAMMA / COST</label>
              <output id="gamma-value" for="gamma">0.00</output>
            </div>
            <p class="control-description">Changes the phase based on whether the two bits are different.</p>
            <input id="gamma" type="range" min="0" max="${Math.PI}" step="0.01" value="0" aria-label="Gamma cost angle">
            <div class="range-labels"><span>0</span><span>π</span></div>
          </article>
          <article class="control-card">
            <div class="control-top">
              <label for="beta">BETA / MIXER</label>
              <output id="beta-value" for="beta">0.00</output>
            </div>
            <p class="control-description">Mixes the possible states before measurement.</p>
            <input id="beta" type="range" min="0" max="${Math.PI}" step="0.01" value="0" aria-label="Beta mixer angle">
            <div class="range-labels"><span>0</span><span>π</span></div>
          </article>
        </div>
        <div class="action-row">
          <button id="reset" class="secondary-button" type="button">RESET</button>
          <button id="animate" class="primary-button" type="button">ANIMATE</button>
        </div>
      </section>

      <div class="bottom-grid">
        <section class="info-panel">
          <h2>Measurement chances</h2>
          <p class="panel-description">If measured, the circuit returns one of these two-bit results.</p>
          <div id="probabilities" aria-live="polite"></div>
        </section>
        <section class="info-panel explanation-panel">
          <h2>What is happening?</h2>
          <p id="explanation" aria-live="polite"></p>
        </section>
      </div>

      <footer>
        <span>QUBITS / INTERACTIVE QUANTUM LEARNING</span>
        <span>FINAL LEVEL — EXPERIMENT FREELY</span>
      </footer>
    </main>
  </div>
`;

export default class Level4Scene extends Phaser.Scene {
  constructor() {
    super("Level4");
  }

  create() {
    this.cameras.main.setBackgroundColor("#090d16");
    this.domElement = this.add.dom(0, 0)
      .createFromHTML(level4Markup)
      .setOrigin(0)
      .setDepth(100);
    this.layout = (gameSize = this.scale) => {
      this.domElement.node.style.display = "block";
      this.domElement.node.style.width = `${gameSize.width}px`;
      this.domElement.node.style.height = `${gameSize.height}px`;
      this.domElement.updateSize();
    };
    this.scale.on("resize", this.layout);
    this.layout();

    const root = this.domElement.node.querySelector("#level4-root");
    if (!root) throw new Error("Level 4 interface root was not created.");

    this.cleanupLevel4 = mountLevel4(root, () => this.scene.start("Intro"));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize", this.layout);
      this.cleanupLevel4?.();
      this.cleanupLevel4 = null;
    });
  }
}
