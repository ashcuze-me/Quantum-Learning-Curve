export const edges = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [0, 2]
];

const optimalCut = 4;

export class MaxCutState {
  constructor() {
    this.nodeBits = [0, 0, 0, 0];
  }

  toggleNode(index) {
    if (index < 0 || index >= this.nodeBits.length) return this.evaluate();
    this.nodeBits[index] = this.nodeBits[index] === 0 ? 1 : 0;
    return this.evaluate();
  }

  reset() {
    this.nodeBits.fill(0);
    return this.evaluate();
  }

  evaluate() {
    const edgeStates = edges.map(([u, v]) => ({
      u,
      v,
      isCut: this.nodeBits[u] !== this.nodeBits[v]
    }));
    const cutScore = edgeStates.filter(edge => edge.isCut).length;

    return {
      nodeBits: [...this.nodeBits],
      edgeStates,
      cutScore,
      totalEdges: edges.length,
      optimalCut,
      bitstring: this.nodeBits.join(""),
      isSolved: cutScore >= optimalCut
    };
  }
}
