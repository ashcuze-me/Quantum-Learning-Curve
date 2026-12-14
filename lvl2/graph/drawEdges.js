
export function drawEdges(scene, nodes, edges) {
  edges.forEach(edge => {
    const a = nodes[edge.from];
    const b = nodes[edge.to];

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const glow = scene.add.line(
      a.x, a.y, 0, 0, dx, dy, 0x32e6d0, 0.12
    );

    glow.setOrigin(0);
    glow.setLineWidth(10);
    glow.setDepth(1);

    const line = scene.add.line(
      a.x, a.y, 0, 0, dx, dy, 0x7893b2, 0.7
    );

    line.setOrigin(0);
    line.setLineWidth(2);
    line.setDepth(2);

    edge.cut = false;

    // Remove a connection with a small fade animation
    edge.remove = (delay = 0) => {
      if (edge.cut) return;

      edge.cut = true;

      scene.tweens.add({
        targets: [line, glow],
        alpha: 0,
        duration: 180,
        delay,
        onComplete: () => {
          line.setVisible(false);
          glow.setVisible(false);
        }
      });
    };

    // Restore a connection when Undo is pressed
    edge.restore = () => {
      scene.tweens.killTweensOf(line);
      scene.tweens.killTweensOf(glow);

      edge.cut = false;

      line.setVisible(true);
      glow.setVisible(true);

      line.setAlpha(0.7);
      glow.setAlpha(0.12);
    };
  });
}
