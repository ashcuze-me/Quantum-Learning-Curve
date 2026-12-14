
export function drawNodes(scene, nodes, onNodeClick) {
  nodes.forEach(node => {
    const isRed = node.color === "red";

    const color = isRed ? 0xff5268 : 0x24d995;
    const darkColor = isRed ? 0x8c263c : 0x126b4b;

    const glow = scene.add.circle(
      node.x, node.y, 30, color, 0.13
    );

    glow.setDepth(4);

    const circle = scene.add.circle(
      node.x, node.y, 21, darkColor, 1
    );

    circle.setStrokeStyle(3, color, 1);
    circle.setDepth(5);

    circle.setInteractive({
      useHandCursor: true
    });

    const label = scene.add.text(
      node.x,
      node.y,
      `${node.name}\n|0⟩`,
      {
        fontFamily: "monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        align: "center",
        lineSpacing: 2
      }
    );

    label.setOrigin(0.5);
    label.setDepth(6);

    scene.tweens.add({
      targets: glow,
      scale: 1.25,
      alpha: 0.25,
      duration: 1200,
      yoyo: true,
      repeat: -1
    });

    circle.on("pointerover", () => {
      circle.setScale(1.15);
      circle.setStrokeStyle(4, 0xffffff, 1);
      glow.setAlpha(0.6);
    });

    circle.on("pointerout", () => {
      circle.setScale(1);
      circle.setStrokeStyle(3, color, 1);
      glow.setAlpha(0.13);
    });

    circle.on("pointerdown", () => {
      onNodeClick(node);
    });
  });
}
