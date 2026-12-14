export function drawEdges(graphics, positions, edgeStates) {
  graphics.clear();

  edgeStates.forEach(({ u, v, isCut }) => {
    const start = positions[u];
    const end = positions[v];
    graphics.lineStyle(isCut ? 5 : 2, isCut ? 0x00d6b2 : 0x526477, 1);
    graphics.beginPath();
    graphics.moveTo(start.x, start.y);
    graphics.lineTo(end.x, end.y);
    graphics.strokePath();
  });
}
