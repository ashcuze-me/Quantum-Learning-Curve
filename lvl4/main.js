
import {
  createBlochScene,
  disposeBlochScene,
  updateBlochVectors,
  updateInteraction
} from "./bloch.js";

// Complex-number helpers: [real, imaginary]
const add = (a, b) => [
  a[0] + b[0],
  a[1] + b[1]
];

const multiply = (a, b) => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0]
];

const conjugate = a => [a[0], -a[1]];

const magnitudeSquared = a =>
  a[0] * a[0] + a[1] * a[1];

// Initial state: |++>
const initialState = () => {
  const value = 0.5;

  return Array.from(
    { length: 4 },
    () => [value, 0]
  );
};

// Apply the Max-Cut cost operation
function applyCost(state, gamma) {
  return state.map((amplitude, index) => {
    const bit1 = (index >> 1) & 1;
    const bit2 = index & 1;

    const cut = bit1 !== bit2 ? 1 : 0;
    const angle = -gamma * cut;

    const phase = [
      Math.cos(angle),
      Math.sin(angle)
    ];

    return multiply(amplitude, phase);
  });
}

// Apply Rx(2 beta) to one qubit
function applyMixer(state, beta, target) {
  const result = state.map(a => [...a]);

  const c = Math.cos(beta);
  const s = Math.sin(beta);

  // Rx(2 beta) = [[cos(beta), -i sin(beta)],
  //               [-i sin(beta), cos(beta)]]
  const diagonal = [c, 0];
  const offDiagonal = [0, -s];

  const applyPair = (index0, index1) => {
    const a = state[index0];
    const b = state[index1];

    result[index0] = add(
      multiply(diagonal, a),
      multiply(offDiagonal, b)
    );

    result[index1] = add(
      multiply(offDiagonal, a),
      multiply(diagonal, b)
    );
  };

  if (target === 0) {
    applyPair(0, 2);
    applyPair(1, 3);
  } else {
    applyPair(0, 1);
    applyPair(2, 3);
  }

  return result;
}

// Calculate each qubit's reduced Bloch vector
export function getBlochVector(state, target) {
  let rho00 = 0;
  let rho11 = 0;
  let rho01 = [0, 0];

  const pairs = target === 0
    ? [[0, 2], [1, 3]]
    : [[0, 1], [2, 3]];

  pairs.forEach(([i, j]) => {
    rho00 += magnitudeSquared(state[i]);
    rho11 += magnitudeSquared(state[j]);

    rho01 = add(
      rho01,
      multiply(state[i], conjugate(state[j]))
    );
  });

  return {
    x: 2 * rho01[0],
    y: -2 * rho01[1],
    z: rho00 - rho11
  };
}

// Run one QAOA layer
function runQAOA(gamma, beta) {
  let state = initialState();

  state = applyCost(state, gamma);
  state = applyMixer(state, beta, 0);
  state = applyMixer(state, beta, 1);

  return state;
}

export function mountLevel4(root, onIntro) {
  const container = root.querySelector("#bloch-container");
  const gammaSlider = root.querySelector("#gamma");
  const betaSlider = root.querySelector("#beta");
  const gammaValue = root.querySelector("#gamma-value");
  const betaValue = root.querySelector("#beta-value");
  const probabilityPanel = root.querySelector("#probabilities");
  const explanation = root.querySelector("#explanation");
  const resetButton = root.querySelector("#reset");
  const animateButton = root.querySelector("#animate");
  const introButton = root.querySelector("#intro");
  const requiredElements = [
    container, gammaSlider, betaSlider, gammaValue, betaValue,
    probabilityPanel, explanation, resetButton, animateButton, introButton
  ];

  if (requiredElements.some(element => !element)) {
    throw new Error("A required Level 4 element is missing from the scene.");
  }

  createBlochScene(container);
  const animationDuration = 1800;
  let animationId = null;
  let animationStartTime = null;
  let animationTargets = { gamma: 0, beta: 0 };

  function stopAnimation() {
    if (animationId !== null) cancelAnimationFrame(animationId);
    animationId = null;
    animationStartTime = null;
  }

  function update() {
    const gamma = Number(gammaSlider.value);
    const beta = Number(betaSlider.value);
    gammaValue.textContent = gamma.toFixed(2);
    betaValue.textContent = beta.toFixed(2);

    const state = runQAOA(gamma, beta);
    updateBlochVectors(getBlochVector(state, 0), getBlochVector(state, 1));
    updateInteraction(gamma);

    const probabilities = state.map(magnitudeSquared);
    const labels = ["00", "01", "10", "11"];
    probabilityPanel.innerHTML = probabilities.map((probability, index) => `
      <div class="probability-row">
        <span>|${labels[index]}⟩</span>
        <div class="probability-bar">
          <div class="probability-fill" style="width: ${probability * 100}%"></div>
        </div>
        <span>${(probability * 100).toFixed(1)}%</span>
      </div>
    `).join("");

    explanation.textContent = gamma === 0
      ? "No cost phase has been applied yet. The two qubits remain independent."
      : "The cost operation changes the relative phases and can entangle the qubits. Each Bloch vector shows one qubit's reduced state.";
  }

  function animateCircuit(timestamp) {
    if (animationStartTime === null) animationStartTime = timestamp;
    const progress = Math.min((timestamp - animationStartTime) / animationDuration, 1);
    const easedProgress = 0.5 - 0.5 * Math.cos(Math.PI * progress);
    gammaSlider.value = animationTargets.gamma * easedProgress;
    betaSlider.value = animationTargets.beta * easedProgress;
    update();

    if (progress < 1) {
      animationId = requestAnimationFrame(animateCircuit);
      return;
    }

    gammaSlider.value = animationTargets.gamma;
    betaSlider.value = animationTargets.beta;
    update();
    animationId = null;
    animationStartTime = null;
    animateButton.textContent = "ANIMATE AGAIN";
  }

  const onSliderInput = () => {
    stopAnimation();
    update();
    animateButton.textContent = "ANIMATE";
  };
  gammaSlider.addEventListener("input", onSliderInput);
  betaSlider.addEventListener("input", onSliderInput);
  resetButton.addEventListener("click", () => {
    stopAnimation();
    gammaSlider.value = 0;
    betaSlider.value = 0;
    update();
    animateButton.textContent = "ANIMATE";
  });
  animateButton.addEventListener("click", () => {
    stopAnimation();
    animationTargets = {
      gamma: Number(gammaSlider.value),
      beta: Number(betaSlider.value)
    };
    gammaSlider.value = 0;
    betaSlider.value = 0;
    update();
    animateButton.textContent = "ANIMATING...";
    animationId = requestAnimationFrame(animateCircuit);
  });
  introButton.addEventListener("click", onIntro);
  update();

  return () => {
    stopAnimation();
    gammaSlider.removeEventListener("input", onSliderInput);
    betaSlider.removeEventListener("input", onSliderInput);
    disposeBlochScene();
  };
}
