
import Phaser from "phaser";

export function drawEdges(scene, people, edges, onCut) {
  edges.forEach((edge) => {
    const a = people[edge.from];
    const b = people[edge.to];

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    // Glowing line
    const glow = scene.add.line(
      a.x, a.y, 0, 0, dx, dy, 0xffd166, 0.2
    );
    glow.setOrigin(0);
    glow.setLineWidth(12);

    // Main connection line
    const line = scene.add.line(
      a.x, a.y, 0, 0, dx, dy, 0xffd166, 1
    );
    line.setOrigin(0);
    line.setLineWidth(3);

    // Create a larger invisible clickable area
    const hitArea = scene.add.rectangle(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      Math.sqrt(dx * dx + dy * dy),
      25,
      0xffffff,
      0
    );

    hitArea.setRotation(Math.atan2(dy, dx));
    hitArea.setInteractive();

    hitArea.on("pointerover", () => {
      line.setLineWidth(7);
      glow.setAlpha(0.65);
    });

    hitArea.on("pointerout", () => {
      line.setLineWidth(3);
      glow.setAlpha(0.2);
    });

    hitArea.on("pointerdown", () => {
      if (edge.cut) return;

      edge.cut = true;

      line.destroy();
      glow.destroy();
      hitArea.destroy();

      onCut();
    });
  });
}
