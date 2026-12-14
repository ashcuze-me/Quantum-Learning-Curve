
import Phaser from "phaser";

import { people, edges } from "../level1/graph";
import { drawDiningTable, drawPeople } from "../level1/diningTable";
import { drawEdges } from "../level1/edgeInteraction";

export default class Level1Scene extends Phaser.Scene {
  constructor() {
    super("Level1");
    this.cutCount = 0;
  }

  create() {
    this.cutCount = 0;

    // Background
    this.cameras.main.setBackgroundColor("#0b1424");

    // Title
    this.add.text(450, 22, "THE PROBLEMATIC DINNER", {
      fontSize: "28px",
      fontStyle: "bold",
      color: "#f5d98b"
    }).setOrigin(0.5);

    this.add.text(450, 57,
      "Separate the guests by cutting their connections!",
      {
        fontSize: "15px",
        color: "#a9bdd1"
      }
    ).setOrigin(0.5);

    // Draw table
    drawDiningTable(this);

    // Draw people
    this.players = drawPeople(this, people);

    // Counter
    this.counter = this.add.text(
      450, 585,
      "Connections cut: 0 / 9",
      {
        fontSize: "21px",
        fontStyle: "bold",
        color: "#f5d98b"
      }
    ).setOrigin(0.5);

    // Draw clickable edges
    drawEdges(this, this.players, edges, () => {
      this.cutCount++;

      this.counter.setText(
        `Connections cut: ${this.cutCount} / 9`
      );

      if (this.cutCount === 9) {
        this.showCompletion();
      }
    });
  }

  showCompletion() {
    const overlay = this.add.rectangle(
      450, 300, 900, 600, 0x000000, 0.85
    ).setDepth(10);

    const message = this.add.text(
      450, 260,
      "DINNER PARTY SOLVED!",
      {
        fontSize: "34px",
        fontStyle: "bold",
        color: "#f5d98b"
      }
    ).setOrigin(0.5).setDepth(11);

    const next = this.add.text(
      450, 330,
      "You've disconnected all the guests!",
      {
        fontSize: "19px",
        color: "#ffffff"
      }
    ).setOrigin(0.5).setDepth(11);
  }
}
