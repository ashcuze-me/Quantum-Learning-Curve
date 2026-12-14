const qubitCount = 4;
const stateCount = 1 << qubitCount;
const pi = Math.PI;

export const level3Graph = {
  edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]],
  positions: [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 }
  ]
};

export function scoreCut(mask, edges = level3Graph.edges) {
  return edges.reduce((score, [from, to]) =>
    score + (((mask >> from) & 1) !== ((mask >> to) & 1) ? 1 : 0), 0);
}

function getProbabilities(parameters, edges) {
  const real = new Float64Array(stateCount).fill(1 / Math.sqrt(stateCount));
  const imaginary = new Float64Array(stateCount);

  for (let layer = 0; layer < 2; layer++) {
    const gamma = parameters[layer];
    const beta = parameters[layer + 2];

    for (let state = 0; state < stateCount; state++) {
      const angle = -gamma * scoreCut(state, edges);
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const oldReal = real[state];
      const oldImaginary = imaginary[state];
      real[state] = oldReal * cosine - oldImaginary * sine;
      imaginary[state] = oldReal * sine + oldImaginary * cosine;
    }

    const cosine = Math.cos(beta);
    const sine = -Math.sin(beta);
    for (let qubit = 0; qubit < qubitCount; qubit++) {
      const bit = 1 << qubit;
      for (let state = 0; state < stateCount; state++) {
        if (state & bit) continue;

        const pairedState = state | bit;
        const realZero = real[state];
        const imaginaryZero = imaginary[state];
        const realOne = real[pairedState];
        const imaginaryOne = imaginary[pairedState];
        real[state] = cosine * realZero - sine * imaginaryOne;
        imaginary[state] = cosine * imaginaryZero + sine * realOne;
        real[pairedState] = cosine * realOne - sine * imaginaryZero;
        imaginary[pairedState] = cosine * imaginaryOne + sine * realZero;
      }
    }
  }

  return real.map((value, state) =>
    value * value + imaginary[state] * imaginary[state]);
}

export function expectedCut(parameters, edges = level3Graph.edges) {
  const probabilities = getProbabilities(parameters, edges);
  return probabilities.reduce((expectation, probability, state) =>
    expectation + probability * scoreCut(state, edges), 0);
}

export function runShots(parameters, shots = 100, edges = level3Graph.edges) {
  const probabilities = getProbabilities(parameters, edges);
  const counts = new Array(stateCount).fill(0);
  let totalCut = 0;

  for (let shot = 0; shot < shots; shot++) {
    const randomValue = Math.random();
    let cumulativeProbability = 0;
    let measuredState = stateCount - 1;
    for (let state = 0; state < stateCount; state++) {
      cumulativeProbability += probabilities[state];
      if (randomValue <= cumulativeProbability) {
        measuredState = state;
        break;
      }
    }
    counts[measuredState]++;
    totalCut += scoreCut(measuredState, edges);
  }

  let bestState = 0;
  for (let state = 1; state < stateCount; state++) {
    if (counts[state] > counts[bestState]) bestState = state;
  }

  return {
    counts,
    averageCut: totalCut / shots,
    bestState,
    bestCut: scoreCut(bestState, edges)
  };
}

export function optimizeAngles(edges = level3Graph.edges) {
  const divisions = 8;
  let bestParameters = [0, 0, 0, 0];
  let bestScore = -Infinity;

  for (let firstGamma = 0; firstGamma <= divisions; firstGamma++) {
    for (let secondGamma = 0; secondGamma <= divisions; secondGamma++) {
      for (let firstBeta = 0; firstBeta <= divisions; firstBeta++) {
        for (let secondBeta = 0; secondBeta <= divisions; secondBeta++) {
          const parameters = [firstGamma, secondGamma, firstBeta, secondBeta]
            .map(value => value * pi / divisions);
          const score = expectedCut(parameters, edges);
          if (score > bestScore) {
            bestScore = score;
            bestParameters = parameters;
          }
        }
      }
    }
  }

  for (let step = pi / (divisions * 2); step > 0.0005; step /= 2) {
    let improved = true;
    while (improved) {
      improved = false;
      for (let index = 0; index < bestParameters.length; index++) {
        for (const direction of [-1, 1]) {
          const candidate = [...bestParameters];
          candidate[index] = Math.max(0, Math.min(pi, candidate[index] + direction * step));
          const score = expectedCut(candidate, edges);
          if (score > bestScore) {
            bestScore = score;
            bestParameters = candidate;
            improved = true;
          }
        }
      }
    }
  }

  return { parameters: bestParameters, expectedCut: bestScore };
}
