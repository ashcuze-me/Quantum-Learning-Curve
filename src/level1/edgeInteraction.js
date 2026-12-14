
export function drawEdges(scene, people, edges, onCut) {
  edges.forEach((edge) => {
    const a = people[edge.from];
    const b = people[edge.to];

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const glow = scene.add.line(
      a.x, a.y, 0, 0, dx, dy, 0xffbd59, 0.12
    );
    glow.setOrigin(0);
    glow.setLineWidth(13);

    const line = scene.add.line(
      a.x, a.y, 0, 0, dx, dy, 0xffbd59, 0.8
    );
    line.setOrigin(0);
    line.setLineWidth(3);

    const hitArea = scene.add.rectangle(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      Math.sqrt(dx * dx + dy * dy),
      24,
      0xffffff,
      0
    );

    hitArea.setRotation(Math.atan2(dy, dx));
    hitArea.setInteractive();

    const show = () => {
      if (edge.cut) return;
      line.setLineWidth(5);
      line.setAlpha(1);
      glow.setAlpha(0.55);
    };

    const hide = () => {
      if (edge.cut) return;
      line.setLineWidth(3);
      line.setAlpha(0.8);
      glow.setAlpha(0.12);
    };

    hitArea.on("pointerover", show);
    hitArea.on("pointerout", hide);

    hitArea.on("pointerdown", () => {
      if (edge.cut) return;

      edge.cut = true;
      line.setVisible(false);
      glow.setVisible(false);
      hitArea.disableInteractive();

      onCut(edge);
    });

    edge.show = () => {
      edge.cut = false;
      line.setVisible(true);
      glow.setVisible(true);
      hitArea.setInteractive();
    };

    edge.hide = () => {
      edge.cut = true;
      line.setVisible(false);
      glow.setVisible(false);
      hitArea.disableInteractive();
    };
  });
}
