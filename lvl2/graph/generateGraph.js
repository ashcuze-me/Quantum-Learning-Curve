
function shuffle(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

function chooseRandom(array, count) {
  return shuffle(array).slice(0, count);
}

export function generateGraph() {
  // Create 16 scattered positions using a shuffled 4 x 4 layout
  const cells = shuffle(
    Array.from({ length: 16 }, (_, i) => i)
  );

  const colors = shuffle([
    ...Array(8).fill("red"),
    ...Array(8).fill("green")
  ]);

  const nodes = cells.map((cell, i) => {
    const col = cell % 4;
    const row = Math.floor(cell / 4);

    return {
      id: i,
      name: `Q${i}`,
      color: colors[i],
      x: 150 + col * 300 + (Math.random() * 100 - 50),
      y: 165 + row * 150 + (Math.random() * 60 - 30)
    };
  });

  const red = nodes.filter(n => n.color === "red");
  const green = nodes.filter(n => n.color === "green");

  function combinations(groupA, groupB, sameGroup = false) {
    const result = [];

    if (sameGroup) {
      for (let i = 0; i < groupA.length; i++) {
        for (let j = i + 1; j < groupA.length; j++) {
          result.push([groupA[i], groupA[j]]);
        }
      }
    } else {
      for (const a of groupA) {
        for (const b of groupB) {
          result.push([a, b]);
        }
      }
    }

    return result;
  }

  const redRed = chooseRandom(combinations(red, red, true), 12);
  const greenGreen = chooseRandom(combinations(green, green, true), 12);
  const mixed = chooseRandom(combinations(red, green), 16);

  const allPairs = shuffle([
    ...redRed.map(pair => ({ pair, type: "red-red" })),
    ...greenGreen.map(pair => ({ pair, type: "green-green" })),
    ...mixed.map(pair => ({ pair, type: "mixed" }))
  ]);

  const edges = allPairs.map((item, i) => ({
    id: i,
    from: item.pair[0].id,
    to: item.pair[1].id,
    type: item.type,
    cut: false
  }));

  return { nodes, edges };
}
