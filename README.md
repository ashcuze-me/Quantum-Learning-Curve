# Qubits: An Interactive Study on Classical and Quantum Computing

Qubits is a browser-based learning game that introduces graph optimization and quantum-computing ideas through short, interactive levels. Solve classical Max-Cut puzzles, explore QAOA simulations, and inspect qubit states on interactive Bloch spheres.

The quantum algorithms in this project are educational simulations that run in your browser; they do not connect to quantum hardware.

## Getting started

### Requirements

- Node.js 20.19+ or 22.12+
- npm
- A modern browser with WebGL support for the Level 4 Bloch-sphere visualization

### Install and run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Choose **Play** to begin at Level 1.

### Build and preview

```bash
npm run build
npm run preview
```

The production build is written to `dist/`.

## Levels

### Level 1 — The dinner-party puzzle

Toggle the four guests between green `0` and red `1`. Each edge represents a connection; an edge is cut when its endpoints have different values. Reach the target cut to continue. Click the underlined green/red instruction for a short bit-and-qubit coin demonstration.

### Level 2 — Max-Cut

Toggle nodes in a randomly generated 16-node graph to find a maximum cut. A round lasts eight seconds. Use **Undo** to reverse a move; after two unsuccessful attempts, an optional simulated quantum solver is available.

### Level 3 — The QAOA loop

Adjust the four QAOA angle sliders and run 100 measurement shots to explore the average cut and result distribution. **Auto-Optimize** searches for useful angles. Reach an average cut of `3.50 / 4` to unlock Level 4.

### Level 4 — Qubit states

Explore a two-qubit QAOA circuit using the `gamma` cost angle and `beta` mixer angle. Rotate the Bloch-sphere view, animate the circuit, reset its angles, and compare the probabilities of the four measurement outcomes. Level 4 is loaded when unlocked from Level 3.

## Project structure

```text
src/
  scenes/       Phaser scenes for the intro and Levels 1–4
  level1/       Level 1 graph, node, edge, and coin logic
  level2/       Max-Cut and simulated Grover-search logic
  level3/       QAOA state-vector simulation and optimization
  styles/       Game styles
lvl2/           Level 2 graph-generation reference and UI helpers
lvl4/           Level 4 QAOA and Three.js Bloch-sphere implementation
```

Level 4 is dynamically imported from Level 3 so its Three.js visualization is loaded only when the player opens that level.

## Technology

- [Phaser](https://phaser.io/) for the game scenes and interactive UI
- [Three.js](https://threejs.org/) for the Level 4 Bloch spheres and orbit controls
- [Vite](https://vite.dev/) for local development and production builds
