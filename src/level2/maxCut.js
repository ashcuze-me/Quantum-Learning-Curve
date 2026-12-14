export function findMaximumCut(nodeCount, edges) {
  let bestScore = -1;
  const optimalMasks = [];
  const maskLimit = 1 << nodeCount;

  for (let mask = 0; mask < maskLimit; mask += 2) {
    let score = 0;
    for (const edge of edges) {
      if (((mask >> edge.from) & 1) !== ((mask >> edge.to) & 1)) score++;
    }

    if (score > bestScore) {
      bestScore = score;
      optimalMasks.length = 0;
      optimalMasks.push(mask);
    } else if (score === bestScore) {
      optimalMasks.push(mask);
    }
  }

  return {
    score: bestScore,
    bits: Array.from({ length: nodeCount }, (_, index) => (optimalMasks[0] >> index) & 1),
    optimalMasks
  };
}

export function simulateGroverSearch(nodeCount, targetMasks) {
  if (targetMasks.length === 0) {
    throw new Error("Grover search requires at least one target state.");
  }

  const stateCount = 1 << nodeCount;
  const marked = new Uint8Array(stateCount);
  targetMasks.forEach(mask => { marked[mask] = 1; });

  const amplitudes = new Float64Array(stateCount);
  amplitudes.fill(1 / Math.sqrt(stateCount));
  const iterations = Math.floor(Math.PI / 4 * Math.sqrt(stateCount / targetMasks.length));

  for (let iteration = 0; iteration < iterations; iteration++) {
    let mean = 0;
    for (let mask = 0; mask < stateCount; mask++) {
      if (marked[mask]) amplitudes[mask] *= -1;
      mean += amplitudes[mask];
    }

    mean /= stateCount;
    for (let mask = 0; mask < stateCount; mask++) {
      amplitudes[mask] = 2 * mean - amplitudes[mask];
    }
  }

  let bestMask = targetMasks[0];
  for (const mask of targetMasks) {
    if (amplitudes[mask] ** 2 > amplitudes[bestMask] ** 2) bestMask = mask;
  }

  return Array.from({ length: nodeCount }, (_, index) => (bestMask >> index) & 1);
}
