import Phaser from "phaser";
import { addCrispText } from "../ui";
import {
  level3Graph,
  optimizeAngles,
  runShots,
  scoreCut
} from "../level3/qaoa";

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const targetAverage = 3.5;
const sliderNames = ["GAMMA 1", "GAMMA 2", "BETA 1", "BETA 2"];

export default class Level3Scene extends Phaser.Scene {
  constructor() {
    super("Level3");
  }

  create() {
    this.cameras.main.setBackgroundColor("#080e1b");
    this.parameters = [0.4, 0.4, 0.3, 0.3];
    this.batchCount = 0;
    this.isRunning = false;
    this.autoRunning = false;
    this.completed = false;
    this.level3Complete = false;
    this.level4LoadToken = 0;
    this.openingLevel4 = false;
    this.autoNoticeOpen = false;
    this.lastResult = null;
    this.autoOptimizeExpected = null;

    this.grid = this.add.grid(0, 0, 0, 0, 40, 40, 0x080e1b, 1, 0x17243a, 0.5).setDepth(-2);
    this.title = addCrispText(this, 0, 0, "LEVEL 3  /  THE QAOA LOOP", {
      fontFamily: "monospace",
      fontSize: "24px",
      fontStyle: "bold",
      color: "#60e8d0"
    }).setOrigin(0.5).setDepth(5);
    this.subtitle = addCrispText(this, 0, 0,
      "Tune angles to score 3.50 / 4.", {
        fontFamily: "Arial, sans-serif",
        fontSize: "14px",
        color: "#b6c7df",
        align: "center"
      }).setOrigin(0.5).setDepth(5);

    this.controlPanel = this.add.rectangle(0, 0, 0, 0, 0x101b2d, 0.96)
      .setStrokeStyle(1, 0x24516a).setDepth(0);
    this.graphPanel = this.add.rectangle(0, 0, 0, 0, 0x101b2d, 0.96)
      .setStrokeStyle(1, 0x24516a).setDepth(0);

    this.parameterHeading = addCrispText(this, 0, 0, "CLASSICAL CPU  /  SET ANGLES", {
      fontFamily: "monospace",
      fontSize: "13px",
      fontStyle: "bold",
      color: "#60a5fa"
    }).setOrigin(0.5).setDepth(5);
    this.sliders = sliderNames.map((name, index) => this.createSlider(name, index));

    this.fireButton = this.createButton("RUN 100 SHOTS", 0x087d70);
    this.fireButton.background.on("pointerdown", () => this.runShotBatch());
    this.autoButton = this.createButton("AUTO-OPTIMIZE", 0x493587);
    this.autoButton.background.on("pointerdown", () => this.toggleAutoOptimize());
    this.introButton = this.createButton("INTRO", 0x102439);
    this.introButton.background.on("pointerdown", () => {
      this.level4LoadToken++;
      this.scene.start("Intro");
    });
    this.nextLevelButton = this.createButton("LEVEL 4 →", 0x087d70);
    this.nextLevelButton.background.on("pointerdown", () => this.startLevel4());
    this.nextLevelButton.background.setVisible(false);
    this.nextLevelButton.label.setVisible(false);
    this.scoreText = addCrispText(this, 0, 0, "AVERAGE CUT: -- / 4", {
      fontFamily: "monospace",
      fontSize: "16px",
      fontStyle: "bold",
      color: "#f5c66c"
    }).setOrigin(0.5).setDepth(5);
    this.statusText = addCrispText(this, 0, 0, "Move a slider, then run 100 shots.", {
      fontFamily: "Arial, sans-serif",
      fontSize: "12px",
      color: "#a9b8cb",
      align: "center"
    }).setOrigin(0.5).setDepth(5);

    this.graphHeading = addCrispText(this, 0, 0, "QUANTUM COMPUTER  /  RESULTS", {
      fontFamily: "monospace",
      fontSize: "13px",
      fontStyle: "bold",
      color: "#c084fc"
    }).setOrigin(0.5).setDepth(5);
    this.circuitLabel = addCrispText(this, 0, 0,
      "Green=0 Red=1 | Cyan=cut Gray=same", {
        fontFamily: "monospace",
        fontSize: "11px",
        color: "#d8c8ff",
        align: "center"
      }).setOrigin(0.5).setDepth(5);
    this.graphGraphics = this.add.graphics().setDepth(1);
    this.nodes = level3Graph.positions.map((position, index) => {
      const glow = this.add.circle(0, 0, 30, 0x24d995, 0.16).setDepth(2);
      const circle = this.add.circle(0, 0, 21, 0x126b4b)
        .setStrokeStyle(4, 0x24d995).setDepth(3);
      const label = addCrispText(this, 0, 0, `${String.fromCharCode(65 + index)}\n0`, {
        fontFamily: "monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffffff",
        align: "center"
      }).setOrigin(0.5).setDepth(4);
      return { position, glow, circle, label };
    });

    this.histogramHeading = addCrispText(this, 0, 0, "RESULTS FROM 100 SHOTS", {
      fontFamily: "monospace",
      fontSize: "11px",
      fontStyle: "bold",
      color: "#93a8c3"
    }).setOrigin(0.5).setDepth(5);
    this.histogramBars = [];
    this.histogramLabels = [];
    for (let state = 0; state < 16; state++) {
      const optimal = scoreCut(state) === 4;
      const bar = this.add.rectangle(0, 0, 8, 1, optimal ? 0x32e6d0 : 0x7288a7)
        .setOrigin(0.5, 1).setDepth(2);
      const label = addCrispText(this, 0, 0, state.toString(2).padStart(4, "0"), {
        fontFamily: "monospace",
        fontSize: "9px",
        color: optimal ? "#60e8d0" : "#8da2bd"
      }).setOrigin(0.5).setDepth(3);
      this.histogramBars.push(bar);
      this.histogramLabels.push(label);
    }

    this.flowGraphics = this.add.graphics().setDepth(4);
    this.flowSendText = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "13px",
      fontStyle: "bold",
      color: "#60a5fa",
      align: "center"
    }).setOrigin(0.5).setDepth(5);
    this.flowReturnText = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "13px",
      fontStyle: "bold",
      color: "#c084fc",
      align: "center"
    }).setOrigin(0.5).setDepth(5);
    this.sendPulse = this.add.circle(0, 0, 7, 0x60a5fa).setDepth(9).setVisible(false);
    this.returnPulse = this.add.circle(0, 0, 7, 0xc084fc).setDepth(9).setVisible(false);

    this.createAutoOptimizeNotice();
    this.scale.on("resize", gameSize => this.layout(gameSize.width, gameSize.height));
    this.layout(this.scale.width, this.scale.height);
    this.renderGraph(0);
  }

  createSlider(name, index) {
    const label = addCrispText(this, 0, 0, name, {
      fontFamily: "monospace",
      fontSize: "11px",
      color: index < 2 ? "#60a5fa" : "#34d399"
    }).setOrigin(0, 0.5).setDepth(5);
    const value = addCrispText(this, 0, 0, "", {
      fontFamily: "monospace",
      fontSize: "11px",
      color: "#f3f6fb"
    }).setOrigin(1, 0.5).setDepth(5);
    const track = this.add.rectangle(0, 0, 120, 6, 0x273b55)
      .setInteractive({ useHandCursor: true }).setDepth(5);
    const fill = this.add.rectangle(0, 0, 1, 4, index < 2 ? 0x60a5fa : 0x34d399)
      .setOrigin(0, 0.5).setDepth(6);
    const knob = this.add.circle(0, 0, 12, 0xe7f1ff)
      .setStrokeStyle(2, index < 2 ? 0x60a5fa : 0x34d399)
      .setInteractive({ useHandCursor: true }).setDepth(7);
    this.input.setDraggable(knob);

    const slider = { index, label, value, track, fill, knob, startX: 0, width: 120, y: 0 };
    track.on("pointerdown", pointer => this.setSliderFromX(slider, pointer.worldX));
    knob.on("pointerdown", pointer => this.setSliderFromX(slider, pointer.worldX));
    knob.on("drag", (_pointer, dragX) => this.setSliderFromX(slider, dragX));
    return slider;
  }

  setSliderFromX(slider, x) {
    const ratio = clamp((x - slider.startX) / slider.width, 0, 1);
    this.parameters[slider.index] = ratio * Math.PI;
    this.updateSlider(slider);
    this.statusText.setText("Angles updated — run 100 shots to measure this circuit.");
  }

  updateSlider(slider) {
    const ratio = this.parameters[slider.index] / Math.PI;
    slider.value.setText(`${this.parameters[slider.index].toFixed(2)} rad`);
    slider.fill.setSize(Math.max(ratio * slider.width, 1), 4);
    slider.knob.setPosition(slider.startX + ratio * slider.width, slider.y);
  }

  createButton(label, color) {
    const background = this.add.rectangle(0, 0, 150, 40, color)
      .setStrokeStyle(1, 0x74f3dc, 0.8)
      .setInteractive({ useHandCursor: true }).setDepth(7);
    const text = addCrispText(this, 0, 0, label, {
      fontFamily: "monospace",
      fontSize: "12px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setOrigin(0.5).setDepth(8);
    background.on("pointerover", () => background.setAlpha(0.78));
    background.on("pointerout", () => background.setAlpha(1));
    return { background, label: text };
  }

  layout(width, height) {
    const shortSide = Math.min(width, height);
    const compact = width < 720;
    const tight = compact && height < 600;
    const extraTight = compact && height < 460;
    const shortWide = !compact && height < 500;
    this.grid.setPosition(width / 2, height / 2).setSize(width, height);
    const navButtonWidth = compact ? 68 : 82;
    this.title.setText(compact ? "LEVEL 3 / QAOA" : "LEVEL 3  /  THE QAOA LOOP")
      .setPosition(width / 2, 24)
      .setFontSize(`${compact ? 14 : clamp(width * 0.03, 18, 30)}px`)
      .setWordWrapWidth(width - navButtonWidth - 32);
    this.introButton.background.setPosition(width - navButtonWidth / 2 - 12, 24)
      .setSize(navButtonWidth, 34);
    this.introButton.label.setPosition(width - navButtonWidth / 2 - 12, 24)
      .setFontSize(`${clamp(shortSide * 0.025, 11, 13)}px`);
    this.subtitle.setPosition(width / 2, 52)
      .setFontSize(`${clamp(shortSide * 0.035, 14, 18)}px`)
      .setWordWrapWidth(width - 28);

    const controlWidth = compact ? width - 28 : clamp(width * 0.38, 300, 420);
    const graphWidth = compact ? width - 28 : clamp(width * 0.38, 300, 460);
    const controlX = compact ? width / 2 : 14 + controlWidth / 2;
    const graphX = compact ? width / 2 : width - 14 - graphWidth / 2;
    const panelY = compact
      ? extraTight ? 150 : tight ? 180 : 184
      : shortWide ? height * 0.53 : height * 0.37;
    const panelHeight = compact
      ? extraTight ? 180 : tight ? 220 : 224
      : shortWide ? height * 0.82 : height * 0.62;
    this.controlPanel.setPosition(controlX, panelY).setSize(controlWidth, panelHeight);
    this.parameterHeading.setPosition(controlX, compact
      ? extraTight ? 76 : tight ? 78 : 90
      : shortWide ? 78 : 94)
      .setFontSize(`${clamp(shortSide * 0.03, 14, 17)}px`);

    const rowStart = compact
      ? extraTight ? 96 : tight ? 94 : 114
      : shortWide ? 106 : 142;
    const rowGap = compact
      ? extraTight ? 23 : tight ? 30 : 36
      : shortWide ? 39 : 52;
    const sliderStartX = controlX - controlWidth / 2 + 18;
    const sliderWidth = controlWidth - 36;
    this.sliders.forEach((slider, index) => {
      const rowY = rowStart + index * rowGap;
      slider.label.setPosition(sliderStartX, rowY - 5)
        .setFontSize(`${clamp(shortSide * 0.026, 12, 15)}px`);
      slider.value.setPosition(sliderStartX + sliderWidth, rowY - 5)
        .setFontSize(`${clamp(shortSide * 0.024, 12, 14)}px`);
      slider.startX = sliderStartX;
      slider.width = sliderWidth;
      slider.y = rowY + 9;
      slider.track.setPosition(sliderStartX + sliderWidth / 2, slider.y)
        .setSize(sliderWidth, 6);
      slider.fill.setPosition(sliderStartX, slider.y);
      this.updateSlider(slider);
    });

    const buttonY = compact
      ? extraTight ? 197 : tight ? 216 : 258
      : shortWide ? height * 0.7 : height * 0.61;
    const buttonWidth = Math.min(clamp(controlWidth * 0.43, 132, 170), (controlWidth - 8) / 2);
    const buttonGap = 8;
    this.fireButton.background.setPosition(controlX - buttonWidth / 2 - buttonGap / 2, buttonY)
      .setSize(buttonWidth, 44);
    this.fireButton.label.setPosition(controlX - buttonWidth / 2 - buttonGap / 2, buttonY)
      .setFontSize(`${clamp(shortSide * 0.026, 12, 15)}px`);
    this.autoButton.background.setPosition(controlX + buttonWidth / 2 + buttonGap / 2, buttonY)
      .setSize(buttonWidth, 44);
    this.autoButton.label.setPosition(controlX + buttonWidth / 2 + buttonGap / 2, buttonY)
      .setFontSize(`${clamp(shortSide * 0.024, 11, 14)}px`);
    const scoreY = compact
      ? extraTight ? 229 : tight ? 250 : 293
      : shortWide ? height * 0.78 : height * 0.69;
    const statusY = compact ? (tight ? 272 : 318) : shortWide ? height * 0.66 : height * 0.74;
    this.scoreText.setPosition(controlX, scoreY)
      .setFontSize(`${clamp(shortSide * 0.032, 15, 20)}px`);
    this.statusText.setPosition(controlX, statusY)
      .setFontSize(`${clamp(shortSide * 0.025, 13, 15)}px`)
      .setWordWrapWidth(controlWidth - 24)
      .setVisible(!compact && !shortWide);

    const controlBottom = panelY + panelHeight / 2;
    const flowSendY = compact ? controlBottom + 17 : height * 0.28;
    const flowReturnY = compact ? controlBottom + 38 : height * 0.56;
    this.flowSendText.setText(compact ? "1. SEND ANGLES ↓" : "ANGLES →");
    this.flowReturnText.setText(compact ? "2. RETURN SHOTS ↑" : "← SHOTS");
    const flowTextSize = compact
      ? clamp(shortSide * 0.03, 13, 16)
      : clamp((graphX - graphWidth / 2 - controlX - controlWidth / 2) * 0.1, 10, 14);
    this.flowSendText.setPosition(compact ? width / 2 : (controlX + controlWidth / 2 + graphX - graphWidth / 2) / 2,
      compact ? flowSendY : flowSendY - 13)
      .setFontSize(`${flowTextSize}px`);
    this.flowReturnText.setPosition(compact ? width / 2 : (controlX + controlWidth / 2 + graphX - graphWidth / 2) / 2,
      compact ? flowReturnY : flowReturnY + 13)
      .setFontSize(`${flowTextSize}px`);

    let sendStart;
    let sendEnd;
    let returnStart;
    let returnEnd;
    let graphHeadingY;
    let circuitY;
    this.flowGraphics.clear();
    if (compact) {
      const sendX = width * 0.09;
      const returnX = width * 0.91;
      graphHeadingY = Math.max(height * 0.56, flowReturnY + 22);
      circuitY = graphHeadingY + 22;
      sendStart = { x: sendX, y: controlBottom + 4 };
      sendEnd = { x: sendX, y: graphHeadingY - 12 };
      returnStart = { x: returnX, y: graphHeadingY - 12 };
      returnEnd = { x: returnX, y: controlBottom + 4 };

      this.flowGraphics.lineStyle(3, 0x60a5fa, 0.9);
      this.flowGraphics.lineBetween(sendStart.x, sendStart.y, sendEnd.x, sendEnd.y - 7);
      this.flowGraphics.lineBetween(sendEnd.x - 6, sendEnd.y - 12, sendEnd.x, sendEnd.y);
      this.flowGraphics.lineBetween(sendEnd.x + 6, sendEnd.y - 12, sendEnd.x, sendEnd.y);
      this.flowGraphics.lineStyle(3, 0xc084fc, 0.9);
      this.flowGraphics.lineBetween(returnStart.x, returnStart.y, returnEnd.x, returnEnd.y + 7);
      this.flowGraphics.lineBetween(returnEnd.x - 6, returnEnd.y + 12, returnEnd.x, returnEnd.y);
      this.flowGraphics.lineBetween(returnEnd.x + 6, returnEnd.y + 12, returnEnd.x, returnEnd.y);
      this.graphHeading.setPosition(graphX, graphHeadingY)
        .setFontSize(`${clamp(shortSide * 0.03, 14, 17)}px`)
        .setWordWrapWidth(graphWidth - 20);
      this.circuitLabel.setPosition(graphX, circuitY)
        .setFontSize(`${clamp(shortSide * 0.027, 12, 14)}px`)
        .setWordWrapWidth(graphWidth - 16);
    } else {
      const cpuEdge = controlX + controlWidth / 2;
      const qpuEdge = graphX - graphWidth / 2;
      const flowCenterX = (cpuEdge + qpuEdge) / 2;
      graphHeadingY = 92;
      circuitY = 122;
      const sendY = flowSendY;
      const returnY = flowReturnY;
      sendStart = { x: cpuEdge + 5, y: sendY + 7 };
      sendEnd = { x: qpuEdge - 5, y: sendY + 7 };
      returnStart = { x: qpuEdge - 5, y: returnY + 7 };
      returnEnd = { x: cpuEdge + 5, y: returnY + 7 };

      this.flowGraphics.lineStyle(3, 0x60a5fa, 0.9);
      this.flowGraphics.lineBetween(sendStart.x, sendStart.y, sendEnd.x, sendEnd.y);
      this.flowGraphics.lineBetween(sendEnd.x - 9, sendEnd.y - 6, sendEnd.x, sendEnd.y);
      this.flowGraphics.lineBetween(sendEnd.x - 9, sendEnd.y + 6, sendEnd.x, sendEnd.y);
      this.flowGraphics.lineStyle(3, 0xc084fc, 0.9);
      this.flowGraphics.lineBetween(returnStart.x, returnStart.y, returnEnd.x, returnEnd.y);
      this.flowGraphics.lineBetween(returnEnd.x + 9, returnEnd.y - 6, returnEnd.x, returnEnd.y);
      this.flowGraphics.lineBetween(returnEnd.x + 9, returnEnd.y + 6, returnEnd.x, returnEnd.y);
      this.flowSendText.setPosition(flowCenterX, sendY - 13);
      this.flowReturnText.setPosition(flowCenterX, returnY + 13);
      this.graphHeading.setPosition(graphX, graphHeadingY)
        .setFontSize(`${clamp(shortSide * 0.03, 14, 17)}px`)
        .setWordWrapWidth(graphWidth - 20);
      this.circuitLabel.setPosition(graphX, circuitY)
        .setFontSize(`${clamp(shortSide * 0.027, 12, 14)}px`)
        .setWordWrapWidth(graphWidth - 16);
    }

    this.flowRoutes = { sendStart, sendEnd, returnStart, returnEnd };
    const graphRadius = compact
      ? tight
        ? clamp(Math.min(width, height) * 0.08, 26, 40)
        : clamp(Math.min(width, height) * 0.105, 30, 58)
      : clamp(Math.min(graphWidth * 0.27, height * (shortWide ? 0.12 : 0.17)), shortWide ? 42 : 70, shortWide ? 75 : 125);
    const graphCenterY = compact
      ? Math.max(height * (tight ? 0.75 : 0.7), circuitY + graphRadius + 10)
      : height * (shortWide ? 0.43 : 0.39);
    const graphPanelHeight = compact
      ? Math.max(graphRadius * 2 + 64, height * 0.25)
      : height * (shortWide ? 0.65 : 0.62);
    this.graphPanel.setPosition(graphX, graphCenterY).setSize(graphWidth, graphPanelHeight);
    const nodeRadius = clamp(shortSide * 0.045, 16, 24);
    this.nodes.forEach(node => {
      node.x = graphX + node.position.x * graphRadius;
      node.y = graphCenterY + node.position.y * graphRadius;
      node.glow.setPosition(node.x, node.y).setRadius(nodeRadius + 10);
      node.circle.setPosition(node.x, node.y).setRadius(nodeRadius);
      node.label.setPosition(node.x, node.y)
        .setFontSize(`${clamp(nodeRadius * 0.62, 10, 14)}px`);
    });
    this.renderGraph(this.lastResult?.bestState ?? 0);

    const chartWidth = Math.max(0, width - 36);
    const spacing = chartWidth / 16;
    const baseline = height - 31;
    const maxBarHeight = compact
      ? tight ? clamp(height * 0.045, 18, 26) : clamp(height * 0.07, 32, 64)
      : shortWide ? clamp(height * 0.05, 18, 26) : clamp(height * 0.13, 60, 90);
    const showHistogram = height >= 560;
    const histogramHeadingY = baseline - maxBarHeight - 18;
    this.histogramHeading.setVisible(showHistogram);
    this.histogramHeading.setPosition(width / 2, histogramHeadingY)
      .setFontSize(`${clamp(shortSide * 0.018, 8, 11)}px`);
    const nextButtonWidth = clamp(width * 0.18, 102, 140);
    const nextButtonX = width - 16 - nextButtonWidth / 2;
    const nextButtonY = histogramHeadingY - 35;
    this.nextLevelButton.background.setPosition(nextButtonX, nextButtonY)
      .setSize(nextButtonWidth, 36);
    this.nextLevelButton.label.setPosition(nextButtonX, nextButtonY)
      .setFontSize(`${clamp(shortSide * 0.024, 10, 13)}px`);
    this.histogramBars.forEach((bar, state) => {
      const x = 18 + spacing * (state + 0.5);
      bar.setPosition(x, baseline).setSize(Math.max(4, spacing * 0.52), 1);
      bar.setVisible(showHistogram);
      bar.scaleY = this.lastResult
        ? Math.max(2, this.lastResult.counts[state] / 100 * maxBarHeight)
        : 2;
      this.histogramLabels[state].setPosition(x, baseline + 10)
        .setFontSize(`${clamp(spacing * 0.22, 7, 9)}px`)
        .setVisible(showHistogram);
    });

    this.layoutAutoOptimizeNotice(width, height);
  }

  renderGraph(mask) {
    this.graphGraphics.clear();
    level3Graph.edges.forEach(([from, to]) => {
      const isCut = ((mask >> from) & 1) !== ((mask >> to) & 1);
      if (isCut) {
        this.graphGraphics.lineStyle(10, 0x32e6d0, 0.22);
        this.graphGraphics.lineBetween(this.nodes[from].x, this.nodes[from].y, this.nodes[to].x, this.nodes[to].y);
      }
      this.graphGraphics.lineStyle(isCut ? 4 : 3, isCut ? 0x32e6d0 : 0x9aacbf, isCut ? 1 : 0.85);
      this.graphGraphics.lineBetween(this.nodes[from].x, this.nodes[from].y, this.nodes[to].x, this.nodes[to].y);
    });
    this.nodes.forEach((node, index) => {
      const bit = (mask >> index) & 1;
      node.circle.setFillStyle(bit ? 0x8c263c : 0x126b4b)
        .setStrokeStyle(4, bit ? 0xff5268 : 0x24d995);
      node.glow.setFillStyle(bit ? 0xff5268 : 0x24d995);
      node.label.setText(`${String.fromCharCode(65 + index)}\n${bit}`);
    });
  }

  runShotBatch() {
    if (this.isRunning || this.completed) return;
    this.isRunning = true;
    const batchWasAutoOptimized = this.autoRunning;
    this.batchCount++;
    const result = runShots(this.parameters, 100);
    this.lastResult = result;
    this.statusText.setText("Sending angles to the quantum computer...");
    this.returnPulse.setVisible(false);
    this.sendPulse.setPosition(this.flowRoutes.sendStart.x, this.flowRoutes.sendStart.y).setVisible(true);

    const finishBatch = () => {
      this.sendPulse.setVisible(false);
      this.returnPulse.setVisible(false);
      this.scoreText.setText(`AVERAGE CUT: ${result.averageCut.toFixed(2)} / 4`);
      this.scoreText.setColor(result.averageCut >= targetAverage ? "#60e8d0" : "#f5c66c");
      this.statusText.setText(
        `Batch ${this.batchCount}: top result ${result.bestState.toString(2).padStart(4, "0")}, cut ${result.bestCut}/4`
      );
      result.counts.forEach((count, state) => {
        this.tweens.add({
          targets: this.histogramBars[state],
          scaleY: Math.max(2, count / 100 * (this.scale.width < 720
            ? this.scale.height < 600
              ? clamp(this.scale.height * 0.045, 18, 26)
              : clamp(this.scale.height * 0.07, 32, 64)
            : this.scale.height < 500
              ? clamp(this.scale.height * 0.05, 18, 26)
              : clamp(this.scale.height * 0.13, 60, 90))),
          duration: 220,
          ease: "Cubic.easeOut"
        });
      });

      this.time.delayedCall(240, () => {
        this.isRunning = false;
        if (result.averageCut >= targetAverage) {
          this.autoRunning = false;
          this.autoButton.label.setText("AUTO-OPTIMIZE");
          if (batchWasAutoOptimized) this.showAutoOptimizeNotice(true);
          else this.showCompletion();
        } else if (this.autoRunning && this.batchCount < 20) {
          this.time.delayedCall(100, () => this.runShotBatch());
        } else if (this.autoRunning) {
          this.autoRunning = false;
          this.autoButton.label.setText("AUTO-OPTIMIZE");
          this.statusText.setText("Target not reached. Adjust the angles or try again.");
          this.showAutoOptimizeNotice(false);
        }
      });
    };

    this.tweens.add({
      targets: this.sendPulse,
      x: this.flowRoutes.sendEnd.x,
      y: this.flowRoutes.sendEnd.y,
      duration: 360,
      ease: "Cubic.easeInOut",
      onComplete: () => {
        this.sendPulse.setVisible(false);
        this.renderGraph(result.bestState);
        this.statusText.setText("100 shots measured. Returning the results to the classical computer...");
        this.returnPulse.setPosition(this.flowRoutes.returnStart.x, this.flowRoutes.returnStart.y)
          .setVisible(true);
        this.tweens.add({
          targets: this.returnPulse,
          x: this.flowRoutes.returnEnd.x,
          y: this.flowRoutes.returnEnd.y,
          duration: 360,
          ease: "Cubic.easeInOut",
          onComplete: finishBatch
        });
      }
    });
  }

  toggleAutoOptimize() {
    if (this.autoRunning) {
      this.autoRunning = false;
      this.autoButton.label.setText("AUTO-OPTIMIZE");
      this.statusText.setText("Automatic search stopped.");
      return;
    }
    if (this.isRunning || this.completed) return;

    this.autoRunning = true;
    this.batchCount = 0;
    this.autoOptimizeExpected = null;
    this.autoButton.label.setText("STOP SEARCH");
    this.statusText.setText("Finding angles that improve the score...");
    const result = optimizeAngles();
    this.autoOptimizeExpected = result.expectedCut;
    this.parameters = result.parameters;
    this.sliders.forEach(slider => this.updateSlider(slider));
    this.statusText.setText(`Best expected score: ${result.expectedCut.toFixed(2)} / 4. Running shots...`);
    this.runShotBatch();
  }

  async startLevel4() {
    if (!this.level3Complete || this.openingLevel4) return;
    this.openingLevel4 = true;
    const token = ++this.level4LoadToken;
    this.nextLevelButton.label.setText("LOADING...");
    try {
      const { default: Level4Scene } = await import("./Level4Scene.js");
      if (token !== this.level4LoadToken || !this.sys.isActive()) return;
      if (!this.scene.manager.getScene("Level4")) {
        this.scene.add("Level4", Level4Scene);
      }
      this.scene.start("Level4");
    } catch (error) {
      if (token !== this.level4LoadToken || !this.sys.isActive()) return;
      console.error("Could not load Level 4.", error);
      this.openingLevel4 = false;
      this.nextLevelButton.label.setText("LEVEL 4 →");
      this.statusText.setText("Level 4 could not load. Select LEVEL 4 to retry.")
        .setVisible(true);
    }
  }

  createAutoOptimizeNotice() {
    this.autoNoticeOverlay = this.add.rectangle(0, 0, 0, 0, 0x050a13, 0.9).setDepth(30);
    this.autoNoticeOverlay.setInteractive();
    this.autoNoticePanel = this.add.rectangle(0, 0, 0, 0, 0x101b2d, 1)
      .setStrokeStyle(2, 0x60a5fa).setDepth(31);
    this.autoNoticeTitle = addCrispText(this, 0, 0, "AUTO-OPTIMIZE COMPLETE", {
      fontFamily: "monospace",
      fontSize: "22px",
      fontStyle: "bold",
      color: "#93c5fd",
      align: "center"
    }).setOrigin(0.5).setDepth(32);
    this.autoNoticeMessage = addCrispText(this, 0, 0, "", {
      fontFamily: "Arial, sans-serif",
      fontSize: "15px",
      color: "#e0e8f2",
      align: "center"
    }).setOrigin(0.5).setDepth(32);
    this.autoNoticeButton = this.add.rectangle(0, 0, 160, 44, 0x087d70)
      .setStrokeStyle(1, 0x74f3dc)
      .setInteractive({ useHandCursor: true }).setDepth(32);
    this.autoNoticeButtonLabel = addCrispText(this, 0, 0, "VIEW RESULTS", {
      fontFamily: "monospace",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setOrigin(0.5).setDepth(33);
    this.autoNoticeButton.on("pointerdown", () => this.closeAutoOptimizeNotice());
    [
      this.autoNoticeOverlay,
      this.autoNoticePanel,
      this.autoNoticeTitle,
      this.autoNoticeMessage,
      this.autoNoticeButton,
      this.autoNoticeButtonLabel
    ].forEach(object => object.setVisible(false));
  }

  layoutAutoOptimizeNotice(width, height) {
    if (!this.autoNoticeOpen) return;
    const centerX = width / 2;
    const centerY = height / 2;
    const panelWidth = Math.min(width - 32, 560);
    const panelHeight = Math.min(height - 32, 260);
    this.autoNoticeOverlay.setPosition(centerX, centerY).setSize(width, height)
      .setInteractive(
        new Phaser.Geom.Rectangle(0, 0, width, height),
        Phaser.Geom.Rectangle.Contains
      );
    this.autoNoticePanel.setPosition(centerX, centerY).setSize(panelWidth, panelHeight);
    this.autoNoticeTitle.setPosition(centerX, centerY - 58)
      .setFontSize(`${clamp(Math.min(width, height) * 0.055, 19, 26)}px`)
      .setWordWrapWidth(panelWidth - 32);
    this.autoNoticeMessage.setPosition(centerX, centerY + 2)
      .setFontSize(`${clamp(Math.min(width, height) * 0.034, 13, 16)}px`)
      .setWordWrapWidth(panelWidth - 40);
    this.autoNoticeButton.setPosition(centerX, centerY + 76)
      .setSize(clamp(width * 0.5, 150, 190), 42);
    this.autoNoticeButtonLabel.setPosition(centerX, centerY + 76)
      .setFontSize(`${clamp(Math.min(width, height) * 0.032, 12, 14)}px`);
  }

  showAutoOptimizeNotice(reachedTarget) {
    this.level3Complete = reachedTarget;
    this.nextLevelButton.background.setVisible(reachedTarget);
    this.nextLevelButton.label.setVisible(reachedTarget);
    const expectedCut = this.autoOptimizeExpected?.toFixed(2) ?? "--";
    this.autoNoticeTitle.setText(reachedTarget ? "AUTO-OPTIMIZE COMPLETE" : "SEARCH COMPLETE");
    this.autoNoticeMessage.setText(reachedTarget
      ? `Found angles with an expected cut of ${expectedCut} / 4. The sliders show those values; close this note to explore the graph and shot results.`
      : `The best angles had an expected cut of ${expectedCut} / 4, but the shots missed the target this time. Close this note to explore the results or try again.`);
    this.autoNoticeOpen = true;
    [
      this.autoNoticeOverlay,
      this.autoNoticePanel,
      this.autoNoticeTitle,
      this.autoNoticeMessage,
      this.autoNoticeButton,
      this.autoNoticeButtonLabel
    ].forEach(object => object.setVisible(true));
    this.layoutAutoOptimizeNotice(this.scale.width, this.scale.height);
  }

  closeAutoOptimizeNotice() {
    this.autoNoticeOpen = false;
    this.autoNoticeOverlay.disableInteractive();
    [
      this.autoNoticeOverlay,
      this.autoNoticePanel,
      this.autoNoticeTitle,
      this.autoNoticeMessage,
      this.autoNoticeButton,
      this.autoNoticeButtonLabel
    ].forEach(object => object.setVisible(false));
  }

  showCompletion() {
    this.completed = true;
    this.level3Complete = true;
    this.autoRunning = false;
    this.nextLevelButton.background.setVisible(true);
    this.nextLevelButton.label.setVisible(true);
    this.statusText.setText("Target reached. Continue to Level 4 whenever you're ready.");
  }
}
