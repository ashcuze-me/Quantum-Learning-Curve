import { addCrispText } from "../ui";

const letters = ["A", "B", "C", "D"];

export function drawNodes(scene, onSelect) {
  return letters.map((letter, index) => {
    const circle = scene.add.circle(0, 0, 32, 0x27b879)
      .setStrokeStyle(3, 0xffffff)
      .setInteractive({ useHandCursor: true })
      .setDepth(3);

    const label = addCrispText(scene, 0, 0, `${letter}\n0`, {
      fontFamily: "Arial, sans-serif",
      fontSize: "18px",
      fontStyle: "bold",
      color: "#ffffff",
      align: "center",
      lineSpacing: -2
    }).setOrigin(0.5).setDepth(4);

    circle.on("pointerdown", () => onSelect(index));
    return { circle, label };
  });
}
