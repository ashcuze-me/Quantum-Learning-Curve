import Phaser from "phaser";
import { addCrispText } from "../ui";

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

export default class IntroScene extends Phaser.Scene {
  constructor() {
    super("Intro");
  }

  create() {
    this.cameras.main.setBackgroundColor("#090d16");
    this.grid = this.add.grid(0, 0, 0, 0, 40, 40, 0x090d16, 1, 0x17243a, 0.55);
    this.frame = this.add.rectangle(0, 0, 0, 0, 0x0b1120, 0.35)
      .setStrokeStyle(1, 0x1e3a52);

    this.eyebrow = addCrispText(this, 0, 0, "QUANTUM LEARNING CURVE  /  LEVEL 01", {
      fontFamily: "monospace",
      fontSize: "13px",
      color: "#00d6b2",
      letterSpacing: 1
    }).setOrigin(0.5);

    this.title = addCrispText(this, 0, 0,
      "Welcome To Qubits:\nAn Interactive Study On\nClassical And Quantum\nComputing", {
        fontFamily: "Arial, sans-serif",
        fontSize: "42px",
        fontStyle: "bold",
        color: "#f4f7fb",
        align: "center",
        lineSpacing: -3
      }).setOrigin(0.5);

    this.subtitle = addCrispText(this, 0, 0,
      "Start with a classical puzzle. Then explore a quantum approach to problem-solving.", {
        fontFamily: "Arial, sans-serif",
        fontSize: "16px",
        color: "#a9b8cb",
        align: "center"
      }).setOrigin(0.5);

    this.panel = this.add.rectangle(0, 0, 0, 0, 0x101b2d, 0.96)
      .setStrokeStyle(1, 0x24516a);
    this.panelTitle = addCrispText(this, 0, 0, "LEVEL 01: THE DINNER PARTY", {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#60e8d0"
    }).setOrigin(0.5);
    this.panelBody = addCrispText(this, 0, 0,
      "Each letter is a guest. Toggle A-D between green 0 and red 1.\nConnections between different states count as cuts. Find 4 of 5.", {
        fontFamily: "Arial, sans-serif",
        fontSize: "15px",
        color: "#d6dfeb",
        align: "center",
        lineSpacing: 5
      }).setOrigin(0.5);

    this.playButton = this.add.rectangle(0, 0, 184, 52, 0x00d6b2)
      .setStrokeStyle(1, 0x8fffea)
      .setInteractive({ useHandCursor: true });
    this.playLabel = addCrispText(this, 0, 0, "PLAY  >", {
      fontFamily: "monospace",
      fontSize: "17px",
      fontStyle: "bold",
      color: "#06131c"
    }).setOrigin(0.5);

    this.helpButton = this.add.rectangle(0, 0, 132, 48, 0x102439)
      .setStrokeStyle(1, 0x00d6b2)
      .setInteractive({ useHandCursor: true });
    this.helpLabel = addCrispText(this, 0, 0, "?  HELP", {
      fontFamily: "monospace",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#d9fff8"
    }).setOrigin(0.5);

    this.aboutButton = this.add.rectangle(0, 0, 120, 48, 0x102439)
      .setStrokeStyle(1, 0x00d6b2)
      .setInteractive({ useHandCursor: true });
    this.aboutLabel = addCrispText(this, 0, 0, "ABOUT", {
      fontFamily: "monospace",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#d9fff8"
    }).setOrigin(0.5);

    this.playButton.on("pointerover", () => this.playButton.setFillStyle(0x5eead4));
    this.playButton.on("pointerout", () => this.playButton.setFillStyle(0x00d6b2));
    this.playButton.on("pointerdown", () => this.scene.start("Level1"));
    this.helpButton.on("pointerover", () => this.helpButton.setFillStyle(0x145044));
    this.helpButton.on("pointerout", () => this.helpButton.setFillStyle(0x102439));
    this.helpButton.on("pointerdown", () => this.openHelp());
    this.aboutButton.on("pointerover", () => this.aboutButton.setFillStyle(0x145044));
    this.aboutButton.on("pointerout", () => this.aboutButton.setFillStyle(0x102439));
    this.aboutButton.on("pointerdown", () => this.openAbout());

    this.createHelpModal();
    this.createAboutModal();

    this.scale.on("resize", gameSize => this.layout(gameSize.width, gameSize.height));
    this.layout(this.scale.width, this.scale.height);
  }

  layout(width, height) {
    const shortSide = Math.min(width, height);
    const centerX = width / 2;
    this.grid.setPosition(centerX, height / 2).setSize(width, height);
    this.frame.setPosition(centerX, height / 2)
      .setSize(Math.max(width - 24, 0), Math.max(height - 24, 0));

    this.eyebrow.setPosition(centerX, height * 0.105)
      .setFontSize(`${clamp(shortSide * 0.027, 11, 13)}px`);
    this.title.setPosition(centerX, height * 0.28)
      .setFontSize(`${clamp(width * 0.047, 20, 42)}px`)
      .setWordWrapWidth(Math.max(width - 36, 200));
    this.subtitle.setPosition(centerX, height * 0.48)
      .setFontSize(`${clamp(shortSide * 0.032, 12, 16)}px`)
      .setWordWrapWidth(Math.max(width - 40, 180));

    const panelWidth = Math.min(width - 36, 660);
    const panelHeight = clamp(height * 0.23, 112, 142);
    const panelY = height * 0.665;
    this.panel.setPosition(centerX, panelY).setSize(panelWidth, panelHeight);
    this.panelTitle.setPosition(centerX, panelY - panelHeight * 0.23)
      .setFontSize(`${clamp(shortSide * 0.03, 12, 15)}px`);
    this.panelBody.setPosition(centerX, panelY + panelHeight * 0.13)
      .setFontSize(`${clamp(shortSide * 0.03, 12, 15)}px`)
      .setWordWrapWidth(panelWidth - 28);

    const gap = 8;
    const desiredWidths = [
      clamp(width * 0.24, 84, 120),
      clamp(width * 0.36, 140, 184),
      clamp(width * 0.24, 84, 120)
    ];
    const desiredTotal = desiredWidths.reduce((sum, buttonWidth) => sum + buttonWidth, 0) + gap * 2;
    const widthScale = Math.min(1, (width - 24) / desiredTotal);
    const [helpWidth, playWidth, aboutWidth] = desiredWidths.map(buttonWidth => buttonWidth * widthScale);
    const totalWidth = helpWidth + playWidth + aboutWidth + gap * 2;
    const helpX = centerX - totalWidth / 2 + helpWidth / 2;
    const playX = helpX + helpWidth / 2 + gap + playWidth / 2;
    const aboutX = playX + playWidth / 2 + gap + aboutWidth / 2;
    const buttonY = height * 0.89;
    this.playButton.setPosition(playX, buttonY).setSize(playWidth, 48);
    this.playLabel.setPosition(playX, buttonY)
      .setFontSize(`${clamp(shortSide * 0.035, 14, 17)}px`);
    this.helpButton.setPosition(helpX, buttonY).setSize(helpWidth, 48);
    this.helpLabel.setPosition(helpX, buttonY)
      .setFontSize(`${clamp(shortSide * 0.03, 12, 14)}px`);
    this.aboutButton.setPosition(aboutX, buttonY).setSize(aboutWidth, 48);
    this.aboutLabel.setPosition(aboutX, buttonY)
      .setFontSize(`${clamp(shortSide * 0.03, 12, 14)}px`);
    this.layoutHelpModal(width, height);
    this.layoutAboutModal(width, height);
  }

  createHelpModal() {
    this.helpOverlay = this.add.rectangle(0, 0, 0, 0, 0x030711, 0.96)
      .setDepth(10)
      .setInteractive();
    this.helpPanel = this.add.rectangle(0, 0, 0, 0, 0x101b2d, 1)
      .setStrokeStyle(2, 0x00a992)
      .setDepth(11);
    this.helpTitle = addCrispText(this, 0, 0, "HOW TO PLAY", {
      fontFamily: "monospace",
      fontSize: "18px",
      fontStyle: "bold",
      color: "#60e8d0",
      align: "center"
    }).setOrigin(0.5).setDepth(12);
    this.helpBody = addCrispText(this, 0, 0,
      "Each circle represents a point in the game (A, B, C, or D). The number inside each circle shows its current value (0 or 1).\n\nThe lines connect the points and show how they are related.\n\nYour goal: Explore the connections and change the values to understand how the system works.\n\nFollow the instructions on the screen to make your next move!", {
        fontFamily: "Arial, sans-serif",
        fontSize: "15px",
        color: "#e0e8f2",
        align: "center",
        lineSpacing: 4
      }).setOrigin(0.5).setDepth(12);
    this.helpOkButton = this.add.rectangle(0, 0, 140, 42, 0x00d6b2)
      .setStrokeStyle(1, 0x8fffea)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.helpOkLabel = addCrispText(this, 0, 0, "OK", {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#06131c"
    }).setOrigin(0.5).setDepth(13);

    this.helpOkButton.on("pointerover", () => this.helpOkButton.setFillStyle(0x5eead4));
    this.helpOkButton.on("pointerout", () => this.helpOkButton.setFillStyle(0x00d6b2));
    this.helpOkButton.on("pointerdown", () => this.closeHelp());

    this.helpModalObjects = [
      this.helpOverlay,
      this.helpPanel,
      this.helpTitle,
      this.helpBody,
      this.helpOkButton,
      this.helpOkLabel
    ];
    this.helpModalObjects.forEach(object => object.setVisible(false));
  }

  layoutHelpModal(width, height) {
    if (!this.helpPanel) return;

    const centerX = width / 2;
    const centerY = height / 2;
    const shortSide = Math.min(width, height);
    const panelWidth = Math.max(0, Math.min(width - 32, 620));
    const panelHeight = Math.min(height - 24, 430);
    this.helpOverlay.setPosition(centerX, centerY).setSize(width, height)
      .setInteractive(
        new Phaser.Geom.Rectangle(0, 0, width, height),
        Phaser.Geom.Rectangle.Contains
      );
    this.helpPanel.setPosition(centerX, centerY).setSize(panelWidth, panelHeight);
    this.helpTitle.setPosition(centerX, centerY - panelHeight * 0.4)
      .setFontSize(`${clamp(shortSide * 0.04, 14, 18)}px`);
    this.helpBody.setPosition(centerX, centerY - panelHeight * 0.02)
      .setFontSize(`${clamp(shortSide * 0.034, 13, 16)}px`)
      .setWordWrapWidth(panelWidth - 36);
    this.helpOkButton.setPosition(centerX, centerY + panelHeight * 0.42)
      .setSize(clamp(width * 0.38, 120, 148), 40);
    this.helpOkLabel.setPosition(centerX, centerY + panelHeight * 0.42)
      .setFontSize(`${clamp(shortSide * 0.035, 13, 15)}px`);
  }

  openHelp() {
    this.helpOverlay.setInteractive();
    this.helpModalObjects.forEach(object => object.setVisible(true));
  }

  closeHelp() {
    this.helpOverlay.disableInteractive();
    this.helpModalObjects.forEach(object => object.setVisible(false));
  }

  createAboutModal() {
    this.aboutOverlay = this.add.rectangle(0, 0, 0, 0, 0x030711, 0.96)
      .setDepth(10)
      .setInteractive();
    this.aboutPanel = this.add.rectangle(0, 0, 0, 0, 0x101b2d, 1)
      .setStrokeStyle(2, 0x00a992)
      .setDepth(11);
    this.aboutTitle = addCrispText(this, 0, 0, "ABOUT THE GAME", {
      fontFamily: "monospace",
      fontSize: "18px",
      fontStyle: "bold",
      color: "#60e8d0",
      align: "center"
    }).setOrigin(0.5).setDepth(12);
    this.aboutBody = addCrispText(this, 0, 0,
      "Qubits is an interactive introduction to classical and quantum computing.\n\nStart by solving a classical graph puzzle. Then explore how qubits, measurement shots, and QAOA can help search for strong solutions.\n\nNo prior quantum-computing experience is needed — experiment with each level and learn by playing.", {
        fontFamily: "Arial, sans-serif",
        fontSize: "15px",
        color: "#e0e8f2",
        align: "center",
        lineSpacing: 4
      }).setOrigin(0.5).setDepth(12);
    this.aboutCloseButton = this.add.rectangle(0, 0, 148, 42, 0x00d6b2)
      .setStrokeStyle(1, 0x8fffea)
      .setInteractive({ useHandCursor: true })
      .setDepth(12);
    this.aboutCloseLabel = addCrispText(this, 0, 0, "CLOSE", {
      fontFamily: "monospace",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#06131c"
    }).setOrigin(0.5).setDepth(13);

    this.aboutCloseButton.on("pointerover", () => this.aboutCloseButton.setFillStyle(0x5eead4));
    this.aboutCloseButton.on("pointerout", () => this.aboutCloseButton.setFillStyle(0x00d6b2));
    this.aboutCloseButton.on("pointerdown", () => this.closeAbout());
    this.aboutModalObjects = [
      this.aboutOverlay,
      this.aboutPanel,
      this.aboutTitle,
      this.aboutBody,
      this.aboutCloseButton,
      this.aboutCloseLabel
    ];
    this.aboutModalObjects.forEach(object => object.setVisible(false));
  }

  layoutAboutModal(width, height) {
    if (!this.aboutPanel) return;

    const centerX = width / 2;
    const centerY = height / 2;
    const shortSide = Math.min(width, height);
    const panelWidth = Math.max(0, Math.min(width - 32, 620));
    const panelHeight = Math.min(height - 24, 430);
    this.aboutOverlay.setPosition(centerX, centerY).setSize(width, height);
    this.aboutPanel.setPosition(centerX, centerY).setSize(panelWidth, panelHeight);
    this.aboutTitle.setPosition(centerX, centerY - panelHeight * 0.4)
      .setFontSize(`${clamp(shortSide * 0.04, 14, 18)}px`);
    this.aboutBody.setPosition(centerX, centerY - panelHeight * 0.02)
      .setFontSize(`${clamp(shortSide * 0.034, 13, 16)}px`)
      .setWordWrapWidth(panelWidth - 36);
    this.aboutCloseButton.setPosition(centerX, centerY + panelHeight * 0.42)
      .setSize(clamp(width * 0.38, 120, 148), 40);
    this.aboutCloseLabel.setPosition(centerX, centerY + panelHeight * 0.42)
      .setFontSize(`${clamp(shortSide * 0.035, 13, 15)}px`);
  }

  openAbout() {
    this.closeHelp();
    this.aboutOverlay.setInteractive();
    this.aboutModalObjects.forEach(object => object.setVisible(true));
  }

  closeAbout() {
    this.aboutOverlay.disableInteractive();
    this.aboutModalObjects.forEach(object => object.setVisible(false));
  }
}
