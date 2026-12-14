
import Phaser from "phaser";
import { people, edges } from "../level1/graph";
import { drawDiningTable, drawPeople } from "../level1/diningTable";
import { drawEdges } from "../level1/edgeInteraction";

export default class Level1Scene extends Phaser.Scene {
  constructor() {
    super("Level1");
    this.cutHistory = [];
  }

  create() {
    this.cutHistory = [];

    // Reset connections whenever the level starts
    edges.forEach(edge => edge.cut = false);

    this.cameras.main.setBackgroundColor("#101827");

    this.add.text(450, 25, "THE PROBLEMATIC DINNER", {
      fontSize: "29px",
      fontStyle: "bold",
      color: "#f5d98b"
    }).setOrigin(0.5);

    this.add.text(450, 62,
      "Disconnect the red guests from one another.", {
        fontSize: "17px",
        color: "#b9c7d8"
      }).setOrigin(0.5);

    drawDiningTable(this);

    this.players = drawPeople(this, people);

    this.status = this.add.text(450, 555,
      "Red connections remaining: 3", {
        fontSize: "19px",
        color: "#ff8585",
        fontStyle: "bold"
      }).setOrigin(0.5);

    this.drawUndoButton();

    drawEdges(this, this.players, edges, (edge) => {
      this.cutHistory.push(edge);
      this.updateStatus();
    });

    this.updateStatus();
  }

  drawUndoButton() {
    const button = this.add.container(810, 555);

    const bg = this.add.rectangle(
      0, 0, 125, 42, 0x293b52, 1
    ).setStrokeStyle(1, 0x7186a0);

    const text = this.add.text(0, 0, "↶  UNDO", {
      fontSize: "16px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setOrigin(0.5);

    button.add([bg, text]);
    button.setSize(125, 42);
    button.setInteractive(
      new Phaser.Geom.Rectangle(-62, -21, 125, 42),
      Phaser.Geom.Rectangle.Contains
    );

    button.on("pointerover", () => {
      bg.setFillStyle(0x405979);
    });

    button.on("pointerout", () => {
      bg.setFillStyle(0x293b52);
    });

    button.on("pointerdown", () => {
      if (this.cutHistory.length === 0) return;

      const lastEdge = this.cutHistory.pop();
      lastEdge.show();

      this.updateStatus();
    });
  }

  updateStatus() {
    const remaining = edges.filter(edge => {
      const a = people[edge.from];
      const b = people[edge.to];

      return (
        a.color === "red" &&
        b.color === "red" &&
        !edge.cut
      );
    }).length;

    this.status.setText(
      `Red connections remaining: ${remaining}`
    );

    if (remaining === 0) {
      this.showCompletion();
    }
  }

  showCompletion() {
    if (this.completed) return;
    this.completed = true;

    this.add.rectangle(
      450, 310, 900, 620, 0x080f1d, 0.88
    ).setDepth(10);

    this.add.text(450, 255, "CONGRATULATIONS!", {
      fontSize: "39px",
      fontStyle: "bold",
      color: "#78e6ad"
    }).setOrigin(0.5).setDepth(11);

    this.add.text(450, 320,
      "No red guests are connected to one another!", {
        fontSize: "19px",
        color: "#ffffff"
      }).setOrigin(0.5).setDepth(11);

    this.add.text(450, 375,
      "You've successfully separated the problematic guests.", {
        fontSize: "15px",
        color: "#b9c7d8"
      }).setOrigin(0.5).setDepth(11);
  }
}
