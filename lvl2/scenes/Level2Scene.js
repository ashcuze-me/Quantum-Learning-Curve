
import Phaser from "phaser";
import { generateGraph } from "../graph/generateGraph";
import { drawEdges } from "../graph/drawEdges";
import { drawNodes } from "../graph/drawNodes";

export default class Level2Scene extends Phaser.Scene {
  constructor() {
    super("Level2");
  }

  create() {
    this.started = false;
    this.finished = false;
    this.remaining = 6;
    this.history = [];
    this.clickedNodes = new Set();
    const graph = generateGraph();

    this.nodes = graph.nodes;
    this.edges = graph.edges;

    this.targetEdges = this.edges.filter(
      edge => edge.type === "red-red"
    );

    this.addGrid();
    this.addHeader();
    this.addControls();

    // Draw connections first so nodes appear above them
    drawEdges(this, this.nodes, this.edges);

    drawNodes(this, this.nodes, node => {
    this.handleNodeClick(node);
    });

    this.updateScore();
  }

  addGrid() {
    const graphics = this.add.graphics();
    graphics.lineStyle(1, 0x142237, 0.5);

    for (let x = 20; x < 1200; x += 40) {
      graphics.lineBetween(x, 100, x, 740);
    }

    for (let y = 100; y < 760; y += 40) {
      graphics.lineBetween(0, y, 1200, y);
    }

    graphics.setDepth(0);
  }
  handleNodeClick(node) {
  if (!this.started || this.finished) return;

  // Don't allow the same node to be clicked repeatedly
  if (this.clickedNodes.has(node.id)) return;

  // Find all connections attached to this node
  const connectedEdges = this.edges.filter(edge =>
    !edge.cut &&
    (edge.from === node.id || edge.to === node.id)
  );

  if (connectedEdges.length === 0) return;

  this.clickedNodes.add(node.id);

  // Save this entire action for Undo
  this.history.push({
    nodeId: node.id,
    edges: connectedEdges
  });

  // Remove connections one after another
  connectedEdges.forEach((edge, index) => {
    edge.remove(index * 120);
  });

  this.updateScore();

  if (this.getRemainingTargets() === 0) {
    this.endGame(true);
  }
}

  addHeader() {
    this.add.text(600, 25, "LEVEL 2: THE COMPLEX GRAPH", {
      fontFamily: "monospace",
      fontSize: "24px",
      fontStyle: "bold",
      color: "#32e6d0"
    }).setOrigin(0.5);

    this.add.text(
      600,
      62,
      "REMOVE EVERY CONNECTION BETWEEN TWO RED NODES",
      {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#b6c7df"
      }
    ).setOrigin(0.5);

    this.timerText = this.add.text(
      1080, 30, "00:06",
      {
        fontFamily: "monospace",
        fontSize: "27px",
        fontStyle: "bold",
        color: "#f5c66c"
      }
    ).setOrigin(0.5);
  }

  addControls() {
    this.scoreText = this.add.text(
      600, 700, "",
      {
        fontFamily: "monospace",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#32e6d0"
      }
    ).setOrigin(0.5);

    this.undoButton = this.createButton(
      420, 740, "↶ UNDO", 0x20344e
    );

    this.startButton = this.createButton(
      780, 740, "START", 0x087d70
    );

    this.undoButton.bg.on("pointerdown", () => {
        if (!this.started || this.finished) return;
        if (this.history.length === 0) return;

        const lastAction = this.history.pop();

        lastAction.edges.forEach(edge => {
            edge.restore();
        });

        this.clickedNodes.delete(lastAction.nodeId);

      this.updateScore();
    });

    this.startButton.bg.on("pointerdown", () => {
      if (this.finished) {
        this.scene.restart();
        return;
      }

      if (!this.started) {
        this.started = true;
        this.startButton.label.setText("IN PROGRESS");
      }
    });
  }

  createButton(x, y, text, color) {
    const bg = this.add.rectangle(
      x, y, 150, 38, color, 1
    );

    bg.setStrokeStyle(2, 0x32e6d0, 0.8);
    bg.setDepth(10);
    bg.setInteractive({ useHandCursor: true });

    const label = this.add.text(x, y, text, {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setOrigin(0.5);

    label.setDepth(11);

    bg.on("pointerover", () => {
      bg.setAlpha(0.75);
    });

    bg.on("pointerout", () => {
      bg.setAlpha(1);
    });

    return { bg, label };
  }

  getRemainingTargets() {
    return this.targetEdges.filter(edge => !edge.cut).length;
  }

  updateScore() {
    const removed = this.targetEdges.length -
      this.getRemainingTargets();

    this.scoreText.setText(
      `RED CONNECTIONS REMOVED: ${removed} / ${this.targetEdges.length}`
    );
  }

  update(time, delta) {
    if (!this.started || this.finished) return;

    this.remaining -= delta / 1000;

    if (this.remaining <= 0) {
      this.remaining = 0;
      this.timerText.setText("00:00");
      this.endGame(false);
      return;
    }

    const seconds = Math.ceil(this.remaining);
    this.timerText.setText(`00:${String(seconds).padStart(2, "0")}`);

    if (seconds <= 3) {
      this.timerText.setColor("#ff5268");
    }
  }

  endGame(success) {
    if (this.finished) return;

    this.finished = true;

    this.add.rectangle(
      600, 380, 1200, 760, 0x050a13, 0.88
    ).setDepth(20);

    const title = success ? "CONGRATULATIONS!" : "TIME'S UP!";

    const message = success
      ? "You successfully removed every red-to-red connection!"
      : "Oh well, you tried! Hard to keep track of all those connections, isn't it?";

    this.add.text(600, 315, title, {
      fontFamily: "monospace",
      fontSize: "38px",
      fontStyle: "bold",
      color: success ? "#32e6d0" : "#ff687c"
    }).setOrigin(0.5).setDepth(21);

    this.add.text(600, 385, message, {
      fontFamily: "monospace",
      fontSize: "17px",
      color: "#ffffff",
      align: "center",
      wordWrap: { width: 850 }
    }).setOrigin(0.5).setDepth(21);

    this.add.text(
      600, 445,
      `RED CONNECTIONS LEFT: ${this.getRemainingTargets()}`,
      {
        fontFamily: "monospace",
        fontSize: "19px",
        color: "#f5c66c"
      }
    ).setOrigin(0.5).setDepth(21);

    this.startButton.label.setText("PLAY AGAIN");
  }
}
