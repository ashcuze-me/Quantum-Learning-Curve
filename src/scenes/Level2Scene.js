import Phaser from "phaser";
import { generateGraph } from "../../lvl2/graph/generateGraph";
import { findMaximumCut, simulateGroverSearch } from "../level2/maxCut";
import { addCrispText } from "../ui";

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const attemptTime = 8;

export default class Level2Scene extends Phaser.Scene {
  constructor() {
    super("Level2");
  }

  init(data = {}) {
    this.attempts = data.attempts ?? 0;
    this.graphData = data.graphData ?? null;
  }

  create() {
    this.cameras.main.setBackgroundColor("#080e1b");
    this.started = false;
    this.finished = false;
    this.remaining = attemptTime;
    this.history = [];
    this.clickedNodes = new Set();

    const graph = this.graphData
      ? {
          nodes: this.graphData.nodes.map(node => ({ ...node })),
          edges: this.graphData.edges.map(edge => ({ ...edge, cut: false }))
        }
      : generateGraph();
    this.nodes = graph.nodes;
    this.edges = graph.edges;
    this.nodes.forEach(node => {
      node.baseX = node.x;
      node.baseY = node.y;
    });
    this.graphData = {
      nodes: this.nodes.map(({ id, name, color, baseX, baseY }) => ({
        id,
        name,
        color,
        x: baseX,
        y: baseY
      })),
      edges: this.edges.map(({ id, from, to, type }) => ({ id, from, to, type }))
    };

    this.initialBits = this.nodes.map(node => node.color === "red" ? 1 : 0);
    this.nodeBits = [...this.initialBits];
    this.solution = findMaximumCut(this.nodes.length, this.edges);

    this.grid = this.add.graphics().setDepth(0);
    this.edgeGraphics = this.add.graphics().setDepth(1);
    this.title = addCrispText(this, 0, 0, "LEVEL 02: MAX-CUT", {
      fontFamily: "monospace",
      fontSize: "24px",
      fontStyle: "bold",
      color: "#32e6d0"
    }).setOrigin(0.5).setDepth(5);
    this.instructions = addCrispText(this, 0, 0,
      "Click START or any node to begin. Reach the maximum cut.", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#b6c7df",
        align: "center"
      }).setOrigin(0.5).setDepth(5);
    this.attemptText = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "13px",
      color: "#8da8c8"
    }).setOrigin(0.5).setDepth(5);
    this.timerText = addCrispText(this, 0, 0, "00:08", {
      fontFamily: "monospace",
      fontSize: "22px",
      fontStyle: "bold",
      color: "#f5c66c"
    }).setOrigin(0.5).setDepth(5);
    this.scoreText = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "17px",
      fontStyle: "bold",
      color: "#32e6d0"
    }).setOrigin(0.5).setDepth(5);
    this.solverStatus = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#b28cff",
      align: "center"
    }).setOrigin(0.5).setDepth(10).setVisible(false);

    this.undoButton = this.createButton("UNDO", 0x20344e);
    this.startButton = this.createButton("START", 0x087d70);
    this.undoButton.background.on("pointerdown", () => this.undo());
    this.startButton.background.on("pointerdown", () => {
      if (this.finished) {
        this.restartAttempt();
      } else {
        this.startAttempt();
      }
    });

    this.nodes.forEach(node => {
      node.glow = this.add.circle(0, 0, 30, 0x24d995, 0.13).setDepth(3);
      node.circle = this.add.circle(0, 0, 21, 0x126b4b)
        .setStrokeStyle(3, 0x24d995)
        .setInteractive({ useHandCursor: true })
        .setDepth(4);
      node.label = addCrispText(this, 0, 0, "", {
        fontFamily: "monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        align: "center",
        lineSpacing: 2
      }).setOrigin(0.5).setDepth(5);

      this.tweens.add({
        targets: node.glow,
        scale: 1.25,
        alpha: 0.25,
        duration: 1200,
        yoyo: true,
        repeat: -1
      });

      node.circle.on("pointerover", () => {
        node.circle.setScale(1.15).setStrokeStyle(4, 0xffffff);
        node.glow.setAlpha(0.6);
      });
      node.circle.on("pointerout", () => {
        node.circle.setScale(1);
        this.updateNodeAppearance(node);
      });
      node.circle.on("pointerdown", () => this.toggleNode(node));
    });

    this.scale.on("resize", gameSize => this.layout(gameSize.width, gameSize.height));
    this.layout(this.scale.width, this.scale.height);
    this.renderGraph();
  }

  layout(width, height) {
    const shortSide = Math.min(width, height);
    const nodeRadius = clamp(shortSide * 0.035, 14, 21);
    const sideMargin = nodeRadius + 8;
    const graphTop = 100 + nodeRadius;
    const graphBottom = height - 108 - nodeRadius;
    const graphWidth = Math.max(0, width - sideMargin * 2);
    const graphHeight = Math.max(0, graphBottom - graphTop);

    this.grid.clear();
    this.grid.lineStyle(1, 0x142237, 0.45);
    for (let x = 20; x < width; x += 40) {
      this.grid.lineBetween(x, 86, x, height - 98);
    }
    for (let y = 100; y < height - 96; y += 40) {
      this.grid.lineBetween(0, y, width, y);
    }

    this.title.setPosition(width / 2, 24)
      .setFontSize(`${clamp(width * 0.023, 11, 24)}px`);
    this.instructions.setPosition(width / 2, 56)
      .setFontSize(`${clamp(shortSide * 0.022, 10, 14)}px`)
      .setWordWrapWidth(width - 24);
    this.attemptText.setPosition(58, 24)
      .setFontSize(`${clamp(shortSide * 0.022, 10, 13)}px`)
      .setText(`ATTEMPT ${this.attempts + 1}`);
    this.timerText.setPosition(width - 48, 24)
      .setFontSize(`${clamp(shortSide * 0.04, 17, 22)}px`);

    this.nodes.forEach(node => {
      node.x = sideMargin + ((node.baseX - 100) / 1000) * graphWidth;
      node.y = graphTop + ((node.baseY - 135) / 510) * graphHeight;
      node.glow.setPosition(node.x, node.y).setRadius(nodeRadius + 8);
      node.circle.setPosition(node.x, node.y)
        .setRadius(nodeRadius)
        .setInteractive(new Phaser.Geom.Circle(0, 0, nodeRadius), Phaser.Geom.Circle.Contains);
      node.label.setPosition(node.x, node.y)
        .setFontSize(`${clamp(nodeRadius * 0.58, 10, 12)}px`);
    });

    this.scoreText.setPosition(width / 2, height - 72)
      .setFontSize(`${clamp(shortSide * 0.03, 12, 17)}px`);
    const buttonWidth = clamp(width * 0.3, 100, 150);
    const buttonOffset = buttonWidth / 2 + 6;
    const buttonY = height - 32;
    this.undoButton.background.setPosition(width / 2 - buttonOffset, buttonY)
      .setSize(buttonWidth, 38);
    this.undoButton.label.setPosition(width / 2 - buttonOffset, buttonY)
      .setFontSize(`${clamp(shortSide * 0.026, 11, 15)}px`);
    this.startButton.background.setPosition(width / 2 + buttonOffset, buttonY)
      .setSize(buttonWidth, 38);
    this.startButton.label.setPosition(width / 2 + buttonOffset, buttonY)
      .setFontSize(`${clamp(shortSide * 0.026, 11, 15)}px`);
    this.solverStatus.setPosition(width / 2, 84)
      .setFontSize(`${clamp(shortSide * 0.03, 12, 15)}px`)
      .setWordWrapWidth(width - 32);
    this.layoutEndGame(width, height);
  }

  createButton(label, color, depth = 10, width = 150) {
    const background = this.add.rectangle(0, 0, width, 40, color)
      .setStrokeStyle(2, 0x32e6d0, 0.8)
      .setInteractive({ useHandCursor: true })
      .setDepth(depth);
    const text = addCrispText(this, 0, 0, label, {
      fontFamily: "monospace",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffffff",
      align: "center"
    }).setOrigin(0.5).setDepth(depth + 1);
    background.on("pointerover", () => background.setAlpha(0.75));
    background.on("pointerout", () => background.setAlpha(1));
    return { background, label: text };
  }

  toggleNode(node) {
    if (this.finished) return;
    this.startAttempt();
    this.history.push(node.id);
    this.nodeBits[node.id] = this.nodeBits[node.id] === 0 ? 1 : 0;
    this.renderGraph();
    if (this.cutScore >= this.solution.score) this.endGame(true);
  }

  startAttempt() {
    if (this.started || this.finished) return;
    this.started = true;
    this.startButton.label.setText("IN PROGRESS");
  }

  undo() {
    if (!this.started || this.finished || this.history.length === 0) return;
    const nodeId = this.history.pop();
    this.nodeBits[nodeId] = this.nodeBits[nodeId] === 0 ? 1 : 0;
    this.renderGraph();
  }

  updateNodeAppearance(node) {
    const isOne = this.nodeBits[node.id] === 1;
    node.circle.setFillStyle(isOne ? 0x8c263c : 0x126b4b)
      .setStrokeStyle(3, isOne ? 0xff5268 : 0x24d995);
    node.glow.setFillStyle(isOne ? 0xff5268 : 0x24d995);
    node.label.setText(`${node.name}\n${this.nodeBits[node.id]}`);
  }

  renderGraph() {
    this.nodes.forEach(node => this.updateNodeAppearance(node));
    this.cutScore = this.edges.reduce((score, edge) =>
      score + (this.nodeBits[edge.from] !== this.nodeBits[edge.to] ? 1 : 0), 0);
    this.scoreText.setText(this.finished
      ? `MAX CUT: ${this.cutScore} / ${this.edges.length}  |  TARGET: ${this.solution.score}`
      : `CUT EDGES: ${this.cutScore} / ${this.edges.length}  |  TARGET: ${this.solution.score}`);

    this.edgeGraphics.clear();
    this.edges.forEach(edge => {
      const start = this.nodes[edge.from];
      const end = this.nodes[edge.to];
      const isCut = this.nodeBits[edge.from] !== this.nodeBits[edge.to];
      if (isCut) {
        this.edgeGraphics.lineStyle(7, 0x00d6b2, 0.18);
        this.edgeGraphics.lineBetween(start.x, start.y, end.x, end.y);
      }
      this.edgeGraphics.lineStyle(isCut ? 3 : 1.5, isCut ? 0x44f0d2 : 0x7893b2, isCut ? 0.95 : 0.48);
      this.edgeGraphics.lineBetween(start.x, start.y, end.x, end.y);
    });
  }

  update(time, delta) {
    if (!this.started || this.finished) return;
    this.remaining = Math.max(0, this.remaining - delta / 1000);
    const seconds = Math.ceil(this.remaining);
    this.timerText.setText(`00:${String(seconds).padStart(2, "0")}`);
    this.timerText.setColor(seconds <= 3 ? "#ff5268" : "#f5c66c");
    if (this.remaining === 0) this.endGame(false);
  }

  endGame(success) {
    if (this.finished) return;
    this.finished = true;
    this.won = success;
    if (!success) this.attempts++;

    const { width, height } = this.scale;
    this.gameOverOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x050a13, 0.91)
      .setDepth(20)
      .setInteractive();
    this.gameOverTitle = addCrispText(this, width / 2, 0, "", {
      fontFamily: "monospace",
      fontSize: `${clamp(Math.min(width, height) * 0.07, 24, 38)}px`,
      fontStyle: "bold",
      align: "center"
    }).setOrigin(0.5).setDepth(21);
    this.gameOverMessage = addCrispText(this, width / 2, 0, "", {
      fontFamily: "monospace",
      fontSize: `${clamp(Math.min(width, height) * 0.03, 12, 17)}px`,
      color: "#ffffff",
      align: "center"
    }).setOrigin(0.5).setDepth(21);
    this.gameOverScore = addCrispText(this, width / 2, 0, "", {
      fontFamily: "monospace",
      fontSize: `${clamp(Math.min(width, height) * 0.032, 13, 19)}px`,
      color: "#f5c66c",
      align: "center"
    }).setOrigin(0.5).setDepth(21);

    this.retryButton = this.createButton(success ? "PLAY AGAIN" : "RETRY", 0x087d70, 22, 160);
    this.retryCanClickAt = this.time.now + 250;
    this.retryPointerHandler = pointer => {
      if (this.time.now < this.retryCanClickAt) return;
      const bounds = this.retryButton.background.getBounds();
      if (!bounds.contains(pointer.worldX, pointer.worldY)) return;
      if (this.won) this.scene.start("Level3");
      else this.restartAttempt();
    };
    this.input.on("pointerdown", this.retryPointerHandler);
    this.quantumButton = this.createButton("SOLVE USING QUANTUM ALGORITHM", 0x493587, 22, 300);
    this.quantumButton.background.on("pointerdown", () => this.solveUsingQuantum());
    this.quantumButton.background.setVisible(!success && this.attempts >= 2);
    this.quantumButton.label.setVisible(!success && this.attempts >= 2);

    this.gameOverTitle.setText(success ? "MAX CUT REACHED" : "TIME'S UP");
    this.gameOverTitle.setColor(success ? "#32e6d0" : "#ff687c");
    this.gameOverMessage.setText(success
      ? "You found the maximum cut for this graph."
      : this.attempts >= 2
        ? "Two attempts complete. Retry or let the quantum solver find a maximum cut."
        : "Toggle the nodes to cut as many connections as possible. Try again!");
    this.gameOverScore.setText(success
      ? `MAX CUT: ${this.cutScore} / ${this.edges.length}`
      : `ATTEMPT ${this.attempts} COMPLETE  |  BEST CUT: ${this.solution.score} / ${this.edges.length}`);
    this.retryButton.label.setText(success ? "NEXT: LEVEL 3" : "RETRY");
    this.layoutEndGame(width, height);
    [
      this.gameOverOverlay,
      this.gameOverTitle,
      this.gameOverMessage,
      this.gameOverScore,
      this.retryButton.background,
      this.retryButton.label
    ].forEach(object => object.setVisible(true));
  }

  layoutEndGame(width, height) {
    if (!this.gameOverOverlay) return;
    const centerX = width / 2;
    const centerY = height / 2;
    const hasSolver = this.quantumButton.background.visible;
    this.gameOverOverlay.setPosition(centerX, centerY).setSize(width, height);
    this.gameOverTitle.setPosition(centerX, centerY - 68)
      .setFontSize(`${clamp(Math.min(width, height) * 0.07, 24, 38)}px`);
    this.gameOverMessage.setPosition(centerX, centerY - 8)
      .setFontSize(`${clamp(Math.min(width, height) * 0.03, 12, 17)}px`)
      .setWordWrapWidth(width - 44);
    this.gameOverScore.setPosition(centerX, centerY + 40)
      .setFontSize(`${clamp(Math.min(width, height) * 0.032, 13, 19)}px`);
    const retryY = centerY + (hasSolver ? 96 : 82);
    this.retryButton.background.setPosition(centerX, retryY)
      .setSize(clamp(width * 0.42, 140, 180), 42);
    this.retryButton.label.setPosition(centerX, retryY)
      .setFontSize(`${clamp(Math.min(width, height) * 0.03, 12, 15)}px`);
    if (this.quantumButton) {
      const solverY = centerY + 148;
      this.quantumButton.background.setPosition(centerX, solverY)
        .setSize(clamp(width * 0.78, 220, 320), 42);
      this.quantumButton.label.setPosition(centerX, solverY)
        .setFontSize(`${clamp(Math.min(width, height) * 0.025, 11, 14)}px`);
    }
  }

  restartAttempt() {
    this.input.off("pointerdown", this.retryPointerHandler);
    [
      this.gameOverOverlay,
      this.gameOverTitle,
      this.gameOverMessage,
      this.gameOverScore,
      this.retryButton.background,
      this.retryButton.label,
      this.quantumButton.background,
      this.quantumButton.label
    ].forEach(object => object.destroy());

    this.gameOverOverlay = null;
    this.quantumButton = null;
    this.started = false;
    this.finished = false;
    this.remaining = attemptTime;
    this.history.length = 0;
    this.nodeBits = [...this.initialBits];
    this.timerText.setText("00:08").setColor("#f5c66c");
    this.startButton.label.setText("START");
    this.undoButton.background.setVisible(true);
    this.undoButton.label.setVisible(true);
    this.solverStatus.setText("").setVisible(false);
    this.renderGraph();
  }

  solveUsingQuantum() {
    if (!this.finished || this.attempts < 2) return;
    this.input.off("pointerdown", this.retryPointerHandler);
    this.quantumBits = simulateGroverSearch(this.nodes.length, this.solution.optimalMasks);
    this.gameOverOverlay.disableInteractive();
    [
      this.gameOverOverlay,
      this.gameOverTitle,
      this.gameOverMessage,
      this.gameOverScore,
      this.retryButton.background,
      this.retryButton.label,
      this.quantumButton.background,
      this.quantumButton.label
    ].forEach(object => object.setVisible(false));

    this.solverStatus.setText("SIMULATED GROVER SEARCH: AMPLIFYING MAX-CUT STATES");
    this.solverStatus.setVisible(true);
    this.undoButton.background.setVisible(false);
    this.undoButton.label.setVisible(false);
    this.startButton.label.setText("SOLVING...");
    let index = 0;
    const applyNextBit = () => {
      if (index >= this.nodes.length) {
        this.solverStatus.setText(`QUANTUM SOLUTION: MAX CUT ${this.solution.score} / ${this.edges.length}`);
        this.showLevelComplete();
        return;
      }

      const node = this.nodes[index];
      this.nodeBits[node.id] = this.quantumBits[node.id];
      this.renderGraph();
      this.tweens.add({
        targets: node.circle,
        scale: 1.35,
        duration: 120,
        yoyo: true
      });
      this.solverStatus.setText(`QUANTUM ALGORITHM: QUBIT ${index + 1} / ${this.nodes.length}`);
      index++;
      this.time.delayedCall(65, applyNextBit);
    };

    applyNextBit();
  }

  showLevelComplete() {
    this.won = true;
    this.retryCanClickAt = this.time.now + 250;
    this.gameOverOverlay.setInteractive();
    this.gameOverTitle.setText("MAX CUT REACHED");
    this.gameOverTitle.setColor("#32e6d0");
    this.gameOverMessage.setText("You found the maximum cut. Continue to Level 3 to explore QAOA.");
    this.gameOverScore.setText(`MAX CUT: ${this.cutScore} / ${this.edges.length}`);
    this.retryButton.label.setText("NEXT: LEVEL 3");
    this.retryPointerHandler = this.retryPointerHandler ?? (pointer => {
      if (this.time.now < this.retryCanClickAt) return;
      const bounds = this.retryButton.background.getBounds();
      if (bounds.contains(pointer.worldX, pointer.worldY) && this.won) {
        this.scene.start("Level3");
      }
    });
    this.input.on("pointerdown", this.retryPointerHandler);
    [
      this.gameOverOverlay,
      this.gameOverTitle,
      this.gameOverMessage,
      this.gameOverScore,
      this.retryButton.background,
      this.retryButton.label
    ].forEach(object => object.setVisible(true));
    this.layoutEndGame(this.scale.width, this.scale.height);
  }
}
