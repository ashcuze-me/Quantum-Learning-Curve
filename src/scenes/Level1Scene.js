import Phaser from "phaser";
import { MaxCutState } from "../level1/graph";
import { drawNodes } from "../level1/nodes";
import { drawEdges } from "../level1/edgeInteraction";
import { addCrispText } from "../ui";

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

export default class Level1Scene extends Phaser.Scene {
  constructor() {
    super("Level1");
    this.state = new MaxCutState();
  }

  create() {
    this.cameras.main.setBackgroundColor("#090d16");
    this.state = new MaxCutState();
    this.snapshot = this.state.evaluate();
    this.level2PromptShown = false;
    this.level1Solved = false;
    this.completionTimer = null;

    this.card = this.add.rectangle(0, 0, 0, 0, 0x0b1120, 0.46)
      .setStrokeStyle(1, 0x1e3a52)
      .setDepth(-2);
    this.grid = this.add.graphics().setDepth(-1);

    this.title = addCrispText(this, 0, 0, "LEVEL 01  /  CLASSICAL MAX-CUT", {
      fontFamily: "monospace",
      fontSize: "24px",
      fontStyle: "bold",
      color: "#60e8d0"
    }).setOrigin(0.5);

    const instructionStyle = {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      align: "center"
    };
    this.instructions = addCrispText(this, 0, 0, "Toggle a node: ", {
      ...instructionStyle,
      color: "#60e8d0"
    }).setOrigin(0.5);
    this.greenInstruction = addCrispText(this, 0, 0, "green (0)", {
      ...instructionStyle,
      color: "#4ade80"
    }).setOrigin(0.5);
    this.instructionSeparator = addCrispText(this, 0, 0, " / ", {
      ...instructionStyle,
      color: "#a9b8cb"
    }).setOrigin(0.5);
    this.redInstruction = addCrispText(this, 0, 0, "red (1)", {
      ...instructionStyle,
      color: "#ff7780"
    }).setOrigin(0.5);
    this.instructionSuffix = addCrispText(this, 0, 0, " to switch.", {
      ...instructionStyle,
      color: "#a9b8cb"
    }).setOrigin(0.5);
    this.instructionUnderline = this.add.graphics().setDepth(6);

    this.instructionHitArea = this.add.rectangle(0, 0, 700, 36, 0x000000, 0)
      .setInteractive(new Phaser.Geom.Rectangle(0, 0, 700, 36), Phaser.Geom.Rectangle.Contains)
      .setDepth(5);
    this.instructionHitArea.on("pointerover", () => {
      this.input.setDefaultCursor("pointer");
      this.instructionPulse.pause();
      this.greenInstruction.setAlpha(1);
      this.redInstruction.setAlpha(1);
      this.instructionUnderline.setAlpha(1);
      this.instructions.setColor("#ffffff");
      this.greenInstruction.setColor("#86efac");
      this.redInstruction.setColor("#ffadb3");
    });
    this.instructionHitArea.on("pointerout", () => {
      this.input.setDefaultCursor("default");
      this.instructionPulse.resume();
      this.instructions.setColor("#60e8d0");
      this.greenInstruction.setColor("#4ade80");
      this.redInstruction.setColor("#ff7780");
    });
    this.instructionHitArea.on("pointerdown", () => this.openModal("coin"));
    this.instructionPulse = this.tweens.add({
      targets: [this.greenInstruction, this.redInstruction, this.instructionUnderline],
      alpha: { from: 0.62, to: 1 },
      duration: 900,
      ease: "Sine.easeInOut",
      yoyo: true,
      repeat: -1
    });

    this.bitstring = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "17px",
      fontStyle: "bold",
      color: "#dce6ef"
    }).setOrigin(0.5);

    this.edgeGraphics = this.add.graphics().setDepth(1);
    this.players = drawNodes(this, index => {
      if (!this.level1Solved) this.updateState(this.state.toggleNode(index));
    });

    this.score = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "19px",
      fontStyle: "bold",
      color: "#00d6b2"
    }).setOrigin(0.5);

    this.resetBackground = this.add.rectangle(0, 0, 132, 40, 0x102439)
      .setStrokeStyle(1, 0x00a992)
      .setInteractive({ useHandCursor: true })
      .setDepth(4);
    this.resetLabel = addCrispText(this, 0, 0, "RESET", {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#d9fff8"
    }).setOrigin(0.5).setDepth(5);

    this.resetBackground.on("pointerover", () => this.resetBackground.setFillStyle(0x145044));
    this.resetBackground.on("pointerout", () => this.resetBackground.setFillStyle(0x102439));
    this.resetBackground.on("pointerdown", () => {
      this.completionTimer?.remove();
      this.completionTimer = null;
      this.level1Solved = false;
      this.level2PromptShown = false;
      this.updateState(this.state.reset());
    });

    this.helpButton = this.add.circle(0, 0, 18, 0x102c3c)
      .setStrokeStyle(2, 0x00d6b2)
      .setInteractive({ useHandCursor: true })
      .setDepth(6);
    this.helpLabel = addCrispText(this, 0, 0, "?", {
      fontFamily: "monospace",
      fontSize: "20px",
      fontStyle: "bold",
      color: "#7df9e4"
    }).setOrigin(0.5).setDepth(7);
    this.helpButton.on("pointerover", () => this.helpButton.setFillStyle(0x145044));
    this.helpButton.on("pointerout", () => this.helpButton.setFillStyle(0x102c3c));
    this.helpButton.on("pointerdown", () => this.openModal("howto"));

    this.graphObjects = [
      this.card,
      this.grid,
      this.title,
      this.instructions,
      this.greenInstruction,
      this.instructionSeparator,
      this.redInstruction,
      this.instructionSuffix,
      this.instructionUnderline,
      this.instructionHitArea,
      this.bitstring,
      this.edgeGraphics,
      ...this.players.flatMap(({ circle, label }) => [circle, label]),
      this.score,
      this.resetBackground,
      this.resetLabel,
      this.helpButton,
      this.helpLabel
    ];

    this.createModal();
    this.scale.on("resize", gameSize => this.layout(gameSize.width, gameSize.height));
    this.layout(this.scale.width, this.scale.height);
    this.updateState(this.snapshot);
    this.openModal("howto");
  }

  layout(width, height) {
    const shortSide = Math.min(width, height);
    const nodeRadius = clamp(shortSide * 0.075, 22, 32);
    const centerX = width / 2;
    const centerY = height / 2;
    const radiusX = Math.min(width * 0.27, 115);
    const radiusY = Math.min(
      height * 0.19,
      95,
      Math.max(14, (height - 218 - nodeRadius * 2) / 2)
    );
    const positions = [
      { x: centerX, y: centerY - radiusY },
      { x: centerX + radiusX, y: centerY },
      { x: centerX, y: centerY + radiusY },
      { x: centerX - radiusX, y: centerY }
    ];
    const playfieldWidth = Math.max(0, Math.min(width - 24, 560));
    const playfieldHeight = Math.min(
      height * 0.53,
      radiusY * 2 + nodeRadius * 2 + 48
    );

    this.card.setPosition(centerX, centerY).setSize(playfieldWidth, playfieldHeight);
    this.grid.clear();
    const halfWidth = playfieldWidth / 2;
    const halfHeight = playfieldHeight / 2;
    const firstColumn = -Math.floor(halfWidth / 32);
    const lastColumn = Math.floor(halfWidth / 32);
    const firstGridRow = -Math.floor(halfHeight / 32);
    const lastGridRow = Math.floor(halfHeight / 32);
    for (let column = firstColumn; column <= lastColumn; column++) {
      this.grid.lineStyle(column % 3 === 0 ? 1.5 : 1, 0x24516a, column % 3 === 0 ? 0.46 : 0.24);
      this.grid.beginPath();
      this.grid.moveTo(centerX + column * 32, centerY - halfHeight);
      this.grid.lineTo(centerX + column * 32, centerY + halfHeight);
      this.grid.strokePath();
    }
    for (let row = firstGridRow; row <= lastGridRow; row++) {
      this.grid.lineStyle(row % 3 === 0 ? 1.5 : 1, 0x24516a, row % 3 === 0 ? 0.46 : 0.24);
      this.grid.beginPath();
      this.grid.moveTo(centerX - halfWidth, centerY + row * 32);
      this.grid.lineTo(centerX + halfWidth, centerY + row * 32);
      this.grid.strokePath();
    }
    this.grid.lineStyle(2, 0x00a992, 0.58);
    this.grid.strokeRect(centerX - halfWidth, centerY - halfHeight, playfieldWidth, playfieldHeight);
    this.title.setPosition(centerX, 26)
      .setFontSize(`${clamp(shortSide * 0.045, 16, 26)}px`);
    const compactHeader = width < 560;
    const instructionFontSize = clamp(shortSide * 0.03, 11, 16);
    const instructionParts = [
      this.instructions,
      this.greenInstruction,
      this.instructionSeparator,
      this.redInstruction,
      this.instructionSuffix
    ];
    instructionParts.forEach(part => part.setFontSize(`${instructionFontSize}px`));

    const firstRow = compactHeader ? [this.instructions] : instructionParts;
    const secondRow = compactHeader
      ? [this.greenInstruction, this.instructionSeparator, this.redInstruction, this.instructionSuffix]
      : [];
    const positionRow = (parts, y) => {
      const rowWidth = parts.reduce((total, part) => total + part.width, 0);
      let x = centerX - rowWidth / 2;
      parts.forEach(part => {
        part.setPosition(x + part.width / 2, y);
        x += part.width;
      });
    };
    const instructionY = compactHeader ? 48 : 58;
    positionRow(firstRow, instructionY);
    if (compactHeader) positionRow(secondRow, 69);
    this.instructionUnderline.clear();
    [this.greenInstruction, this.redInstruction].forEach(part => {
      this.instructionUnderline.lineStyle(2, part === this.greenInstruction ? 0x4ade80 : 0xff7780, 1);
      this.instructionUnderline.beginPath();
      this.instructionUnderline.moveTo(part.x - part.width / 2, part.y + part.height / 2 + 1);
      this.instructionUnderline.lineTo(part.x + part.width / 2, part.y + part.height / 2 + 1);
      this.instructionUnderline.strokePath();
    });
    const instructionWidth = Math.max(0, Math.min(width - 24, 700));
    const instructionHeight = compactHeader ? 42 : 36;
    this.instructionHitArea.setPosition(centerX, 58)
      .setSize(instructionWidth, instructionHeight)
      .setInteractive(
        new Phaser.Geom.Rectangle(0, 0, instructionWidth, instructionHeight),
        Phaser.Geom.Rectangle.Contains
      );
    this.bitstring.setPosition(centerX, compactHeader ? 98 : 88)
      .setFontSize(`${clamp(shortSide * 0.032, 13, 17)}px`);

    this.players.forEach(({ circle, label }, index) => {
      circle.setPosition(positions[index].x, positions[index].y).setRadius(nodeRadius);
      label.setPosition(positions[index].x, positions[index].y)
        .setFontSize(`${clamp(nodeRadius * 0.58, 13, 18)}px`);
    });

    this.score.setPosition(centerX, height - 76)
      .setFontSize(`${clamp(shortSide * 0.035, 14, 19)}px`);
    this.resetBackground.setPosition(centerX, height - 32)
      .setSize(clamp(width * 0.36, 112, 132), 40);
    this.resetLabel.setPosition(centerX, height - 32);
    this.helpButton.setPosition(centerX + halfWidth - 24, centerY - halfHeight + 24);
    this.helpLabel.setPosition(centerX + halfWidth - 24, centerY - halfHeight + 24);
    this.positions = positions;
    drawEdges(this.edgeGraphics, positions, this.snapshot.edgeStates);
    this.layoutModal(width, height);
  }

  createModal() {
    this.modalMode = "howto";
    this.modalOverlay = this.add.rectangle(0, 0, 0, 0, 0x030711, 0.96)
      .setDepth(10)
      .setInteractive();
    this.modalPanel = this.add.rectangle(0, 0, 0, 0, 0x101b2d, 1)
      .setStrokeStyle(2, 0x00a992)
      .setDepth(11);
    this.modalTitle = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "17px",
      fontStyle: "bold",
      color: "#60e8d0",
      align: "center"
    }).setOrigin(0.5).setDepth(12);
    this.modalBody = addCrispText(this, 0, 0, "", {
      fontFamily: "Arial, sans-serif",
      fontSize: "15px",
      color: "#e0e8f2",
      align: "center",
      lineSpacing: 5
    }).setOrigin(0.5).setDepth(12);

    const coinRim = this.add.circle(0, 0, 44, 0xf0b84c)
      .setStrokeStyle(3, 0xffe6a3);
    this.coinFace = this.add.circle(0, 0, 35, 0xc87c29)
      .setStrokeStyle(2, 0xffd36e);
    this.coinFaceText = addCrispText(this, 0, 0, "0", {
      fontFamily: "monospace",
      fontSize: "22px",
      fontStyle: "bold",
      color: "#fff8df"
    }).setOrigin(0.5);
    this.demoCoin = this.add.container(0, 0, [coinRim, this.coinFace, this.coinFaceText])
      .setDepth(12)
      .setSize(90, 90);
    this.coinValue = 0;
    this.coinPhase = "ready";
    this.coinTween = null;
    this.coinMessage = addCrispText(this, 0, 0,
      "Use FLIP, then SPIN and STOP to explore a qubit.", {
        fontFamily: "Arial, sans-serif",
        fontSize: "14px",
        color: "#dce6ef",
        align: "center",
        lineSpacing: 4
      }).setOrigin(0.5).setDepth(12);

    this.modalButton = this.add.rectangle(0, 0, 148, 44, 0x00d6b2)
      .setStrokeStyle(1, 0x8fffea)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.modalButtonLabel = addCrispText(this, 0, 0, "OK", {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#06131c"
    }).setOrigin(0.5).setDepth(13);

    this.flipButton = this.add.rectangle(0, 0, 132, 44, 0xf0b84c)
      .setStrokeStyle(1, 0xffe6a3)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.flipButtonLabel = addCrispText(this, 0, 0, "FLIP", {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#201506"
    }).setOrigin(0.5).setDepth(13);

    this.spinButton = this.add.rectangle(0, 0, 132, 44, 0x4ca8ff)
      .setStrokeStyle(1, 0xa5d4ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.spinButtonLabel = addCrispText(this, 0, 0, "SPIN", {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#071426"
    }).setOrigin(0.5).setDepth(13);

    this.stopButton = this.add.rectangle(0, 0, 132, 44, 0xe34b58)
      .setStrokeStyle(1, 0xffa3a8)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.stopButtonLabel = addCrispText(this, 0, 0, "STOP", {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#26080b"
    }).setOrigin(0.5).setDepth(13);

    this.modalButton.on("pointerover", () => this.modalButton.setFillStyle(0x5eead4));
    this.modalButton.on("pointerout", () => this.modalButton.setFillStyle(0x00d6b2));
    this.modalButton.on("pointerdown", () => {
      if (this.modalMode === "level2") {
        this.scene.start("Level2");
      } else {
        this.closeModal();
      }
    });
    this.flipButton.on("pointerover", () => this.flipButton.setFillStyle(0xffd36e));
    this.flipButton.on("pointerout", () => this.flipButton.setFillStyle(0xf0b84c));
    this.flipButton.on("pointerdown", () => this.flipCoin());
    this.spinButton.on("pointerover", () => this.spinButton.setFillStyle(0x83c5ff));
    this.spinButton.on("pointerout", () => this.spinButton.setFillStyle(0x4ca8ff));
    this.spinButton.on("pointerdown", () => this.spinCoin());
    this.stopButton.on("pointerover", () => this.stopButton.setFillStyle(0xff7780));
    this.stopButton.on("pointerout", () => this.stopButton.setFillStyle(0xe34b58));
    this.stopButton.on("pointerdown", () => this.stopCoin());
    this.updateCoinButtons();
  }

  layoutModal(width, height) {
    if (!this.modalPanel) return;

    const centerX = width / 2;
    const centerY = height / 2;
    const shortSide = Math.min(width, height);
    const panelWidth = Math.max(0, Math.min(width - 32, 620));
    const panelHeight = Math.min(height - 24, this.modalMode === "coin" ? 420 : 430);
    const isCoinHelp = this.modalMode === "coin";
    const isLevel2 = this.modalMode === "level2";

    this.modalOverlay.setPosition(centerX, centerY).setSize(width, height)
      .setInteractive(
        new Phaser.Geom.Rectangle(0, 0, width, height),
        Phaser.Geom.Rectangle.Contains
      );
    this.modalPanel.setPosition(centerX, centerY).setSize(panelWidth, panelHeight);
    this.modalTitle.setPosition(centerX, centerY - panelHeight * 0.4)
      .setFontSize(`${clamp(shortSide * 0.04, 14, 18)}px`)
      .setWordWrapWidth(panelWidth - 28);
    this.modalBody.setPosition(centerX, centerY + (isCoinHelp ? -panelHeight * 0.29 : -panelHeight * 0.02))
      .setFontSize(`${clamp(shortSide * 0.034, 13, 16)}px`)
      .setWordWrapWidth(panelWidth - 36);
    this.coinScale = clamp(shortSide / 420, 0.75, 1);
    this.demoCoin.setPosition(centerX, centerY - panelHeight * 0.105)
      .setScale(this.coinScale);
    this.coinMessage.setPosition(centerX, centerY + panelHeight * 0.11)
      .setFontSize(`${clamp(shortSide * 0.033, 12, 15)}px`)
      .setWordWrapWidth(panelWidth - 36);

    const controlWidth = Math.min(132, Math.max(64, (panelWidth - 52) / 3));
    const controlGap = 8;
    const controlOffset = controlWidth + controlGap;
    const controlY = centerY + panelHeight * 0.3;
    const closeY = centerY + panelHeight * 0.42;
    this.flipButton.setPosition(centerX - controlOffset, controlY).setSize(controlWidth, 42);
    this.flipButtonLabel.setPosition(centerX - controlOffset, controlY)
      .setFontSize(`${clamp(shortSide * 0.035, 13, 15)}px`);
    this.spinButton.setPosition(centerX, controlY).setSize(controlWidth, 42);
    this.spinButtonLabel.setPosition(centerX, controlY)
      .setFontSize(`${clamp(shortSide * 0.035, 13, 15)}px`);
    this.stopButton.setPosition(centerX + controlOffset, controlY).setSize(controlWidth, 42);
    this.stopButtonLabel.setPosition(centerX + controlOffset, controlY)
      .setFontSize(`${clamp(shortSide * 0.035, 13, 15)}px`);
    const closeButtonY = isCoinHelp || isLevel2 ? closeY : centerY + panelHeight * 0.42;
    this.modalButton.setPosition(centerX, closeButtonY)
      .setSize(isLevel2 ? clamp(width * 0.5, 170, 220) : clamp(width * 0.38, 120, 148), 40);
    this.modalButtonLabel.setPosition(centerX, closeButtonY)
      .setFontSize(`${clamp(shortSide * 0.035, 13, 15)}px`);
  }

  openModal(mode) {
    this.modalMode = mode;
    const isCoinHelp = mode === "coin";
    const isLevel2 = mode === "level2";

    if (!isCoinHelp) {
      this.graphObjects.forEach(object => object.setVisible(false));
    }

    this.modalTitle.setText(isCoinHelp
      ? "CLASSICAL BIT / QUANTUM QUBIT"
      : isLevel2 ? "LEVEL 2 UNLOCKED" : "HOW TO PLAY");
    this.modalBody.setText(isCoinHelp
      ? "Use FLIP to compare a classical bit with a qubit. SPIN to explore, then STOP to measure."
      : isLevel2
        ? "Target reached. Continue to Level 2: remove every connection between two red nodes before time runs out."
        : "Each circle represents a point in the game (A, B, C, or D). The number inside each circle shows its current value (0 or 1).\n\nThe lines connect the points and show how they are related.\n\nYour goal: Explore the connections and change the values to understand how the system works.\n\nFollow the instructions on the screen to make your next move!");
    this.modalButtonLabel.setText(isCoinHelp ? "CLOSE" : isLevel2 ? "START LEVEL 2" : "OK");
    [
      this.demoCoin,
      this.flipButton,
      this.flipButtonLabel,
      this.spinButton,
      this.spinButtonLabel,
      this.stopButton,
      this.stopButtonLabel,
      this.coinMessage
    ].forEach(object => object.setVisible(isCoinHelp));
    if (isCoinHelp) this.resetCoinDemo();
    this.layoutModal(this.scale.width, this.scale.height);
    this.modalOverlay.setInteractive();
    [
      this.modalOverlay,
      this.modalPanel,
      this.modalTitle,
      this.modalBody,
      this.modalButton,
      this.modalButtonLabel
    ].forEach(object => object.setVisible(true));
  }

  closeModal() {
    if (this.modalMode === "howto") {
      this.graphObjects.forEach(object => object.setVisible(true));
    }

    this.modalMode = "closed";
    this.resetCoinDemo();
    this.modalOverlay.disableInteractive();
    [
      this.modalOverlay,
      this.modalPanel,
      this.modalTitle,
      this.modalBody,
      this.demoCoin,
      this.modalButton,
      this.modalButtonLabel,
      this.flipButton,
      this.flipButtonLabel,
      this.spinButton,
      this.spinButtonLabel,
      this.stopButton,
      this.stopButtonLabel,
      this.coinMessage
    ].forEach(object => object.setVisible(false));
  }

  flipCoin() {
    if (this.coinPhase !== "ready" && this.coinPhase !== "stopped") return;
    this.coinPhase = "flipping";
    this.coinMessage.setText("A coin has two sides: Heads or Tails. A normal computer bit works the same way. It is either 0 or 1.");
    this.updateCoinButtons();
    const nextValue = this.coinValue === 0 ? 1 : 0;
    this.coinTween = this.tweens.add({
      targets: this.demoCoin,
      scaleX: this.coinScale * 0.06,
      duration: 170,
      ease: "Cubic.easeIn",
      onComplete: () => {
        this.coinValue = nextValue;
        this.coinFaceText.setText(String(nextValue));
        this.coinFace.setFillStyle(nextValue === 0 ? 0xc87c29 : 0x168b80);
        this.coinFace.setStrokeStyle(2, nextValue === 0 ? 0xffd36e : 0x8cf5e8);
        this.coinTween = this.tweens.add({
          targets: this.demoCoin,
          scaleX: this.coinScale,
          duration: 210,
          ease: "Cubic.easeOut",
          onComplete: () => {
            this.coinTween = null;
            this.coinPhase = "flipped";
            this.updateCoinButtons();
          }
        });
      }
    });
  }

  spinCoin() {
    if (this.coinPhase !== "flipped" && this.coinPhase !== "stopped") return;
    this.coinPhase = "spinning";
    this.coinMessage.setText("Imagine a coin spinning in the air. Instead of being just 0 or 1, a qubit can hold a special combination of both possibilities. This is called SUPERPOSITION!");
    this.updateCoinButtons();
    this.coinTween = this.tweens.add({
      targets: this.demoCoin,
      scaleX: this.coinScale * 0.06,
      duration: 130,
      ease: "Linear",
      yoyo: true,
      repeat: -1,
      onYoyo: () => this.setCoinFace(this.coinValue === 0 ? 1 : 0)
    });
  }

  stopCoin() {
    if (this.coinPhase !== "spinning") return;
    this.tweens.killTweensOf(this.demoCoin);
    this.coinTween = null;
    this.demoCoin.setScale(this.coinScale);
    this.coinPhase = "stopped";
    this.coinMessage.setText("Let's find out! When we measure a qubit, we get either 0 or 1. We cannot predict the individual result with certainty.");
    this.updateCoinButtons();
  }

  resetCoinDemo() {
    this.tweens.killTweensOf(this.demoCoin);
    this.coinTween = null;
    this.coinValue = 0;
    this.coinPhase = "ready";
    this.demoCoin.setAngle(0).setScale(this.coinScale ?? 1);
    this.setCoinFace(0);
    this.coinMessage.setText("Use FLIP, then SPIN and STOP to explore a qubit.");
    this.updateCoinButtons();
  }

  setCoinFace(value) {
    this.coinValue = value;
    this.coinFaceText.setText(String(value));
    this.coinFace.setFillStyle(value === 0 ? 0xc87c29 : 0x168b80);
    this.coinFace.setStrokeStyle(2, value === 0 ? 0xffd36e : 0x8cf5e8);
  }

  updateCoinButtons() {
    if (!this.flipButton) return;
    const canFlip = this.coinPhase === "ready" || this.coinPhase === "stopped";
    const canSpin = this.coinPhase === "flipped" || this.coinPhase === "stopped";
    const canStop = this.coinPhase === "spinning";
    this.setCoinButton(this.flipButton, this.flipButtonLabel, canFlip, 0xf0b84c);
    this.setCoinButton(this.spinButton, this.spinButtonLabel, canSpin, 0x4ca8ff);
    this.setCoinButton(this.stopButton, this.stopButtonLabel, canStop, 0xe34b58);
  }

  setCoinButton(button, label, enabled, color) {
    button.setFillStyle(color);
    if (enabled) {
      button.setInteractive({ useHandCursor: true }).setAlpha(1);
      label.setAlpha(1);
    } else {
      button.disableInteractive().setAlpha(0.35);
      label.setAlpha(0.45);
    }
  }

  updateState(snapshot) {
    this.snapshot = snapshot;
    snapshot.nodeBits.forEach((bit, index) => {
      const { circle, label } = this.players[index];
      circle.setFillStyle(bit === 0 ? 0x27b879 : 0xe34b58);
      circle.setStrokeStyle(3, bit === 0 ? 0x8af0bd : 0xffa3a8);
      label.setText(`${String.fromCharCode(65 + index)}\n${bit}`);
    });

    this.bitstring.setText(`STATES: ${snapshot.nodeBits.join("  ")}`);
    this.score
      .setText(snapshot.isSolved
        ? `TARGET REACHED: ${snapshot.cutScore} / ${snapshot.totalEdges}`
        : `CUTS: ${snapshot.cutScore} / ${snapshot.totalEdges}    GOAL: ${snapshot.optimalCut}`);
    this.score.setColor(snapshot.isSolved ? "#78e6ad" : "#00d6b2");
    drawEdges(this.edgeGraphics, this.positions, snapshot.edgeStates);
    if (snapshot.isSolved && !this.level2PromptShown) {
      this.level2PromptShown = true;
      this.level1Solved = true;
      this.completionTimer = this.time.delayedCall(3000, () => {
        this.completionTimer = null;
        if (this.sys.isActive() && this.snapshot.isSolved) this.openModal("level2");
      });
    }
  }
}
