import Phaser from 'phaser';

// ==========================================
// 1. QUANTUM & GRAPH SIMULATION ENGINE
// ==========================================
const GRAPHS = {
  diamond4: {
    numQubits: 4,
    optimalCut: 4,
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]],
    positions: [
      { x: 0, y: -95 },
      { x: 115, y: 0 },
      { x: 0, y: 95 },
      { x: -115, y: 0 }
    ]
  },
  pentagon5: {
    numQubits: 5,
    optimalCut: 5,
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2]],
    positions: [
      { x: 0, y: -105 },
      { x: 105, y: -30 },
      { x: 65, y: 90 },
      { x: -65, y: 90 },
      { x: -105, y: -30 }
    ]
  }
};

function computeCut(bitstringInt, edges) {
  let cut = 0;
  for (const [u, v] of edges) {
    if (((bitstringInt >> u) & 1) !== ((bitstringInt >> v) & 1)) cut++;
  }
  return cut;
}

function runQAOAShots(graphKey, gamma, beta, numShots = 100, noiseRate = 0.0) {
  const graph = GRAPHS[graphKey];
  const nQ = graph.numQubits;
  const N = 1 << nQ;

  let re = new Array(N).fill(1 / Math.sqrt(N));
  let im = new Array(N).fill(0);

  // Cost Layer U_C(gamma)
  for (let x = 0; x < N; x++) {
    const cut = computeCut(x, graph.edges);
    const angle = -gamma * cut;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const r = re[x], i = im[x];
    re[x] = r * cos - i * sin;
    im[x] = r * sin + i * cos;
  }

  // Mixer Layer U_B(beta)
  const c = Math.cos(beta);
  const s = -Math.sin(beta);
  for (let q = 0; q < nQ; q++) {
    const bit = 1 << q;
    for (let x = 0; x < N; x++) {
      if ((x & bit) === 0) {
        const y = x | bit;
        const r0 = re[x], i0 = im[x];
        const r1 = re[y], i1 = im[y];
        re[x] = c * r0 - s * i1;
        im[x] = c * i0 + s * r1;
        re[y] = c * r1 - s * i0;
        im[y] = c * i1 + s * r0;
      }
    }
  }

  const probs = re.map((r, idx) => r * r + im[idx] * im[idx]);
  const counts = new Array(N).fill(0);
  let totalCut = 0;

  for (let shot = 0; shot < numShots; shot++) {
    const rand = Math.random();
    let accum = 0;
    let chosen = 0;
    for (let x = 0; x < N; x++) {
      accum += probs[x];
      if (rand <= accum) {
        chosen = x;
        break;
      }
    }
    // Simulate NISQ thermal bit-flip noise
    if (noiseRate > 0 && Math.random() < noiseRate) {
      const randomQubit = Math.floor(Math.random() * nQ);
      chosen ^= (1 << randomQubit);
    }

    counts[chosen]++;
    totalCut += computeCut(chosen, graph.edges);
  }

  let bestState = 0;
  for (let x = 1; x < N; x++) {
    if (counts[x] > counts[bestState]) bestState = x;
  }

  return {
    counts,
    avgCut: totalCut / numShots,
    bestState,
    bestBitstring: bestState.toString(2).padStart(nQ, '0'),
    bestCut: computeCut(bestState, graph.edges)
  };
}

// ==========================================
// 2. LEVEL METADATA & BRIEFINGS
// ==========================================
const LEVELS = [
  {
    id: 1,
    shortTitle: 'LVL 1: MAX-CUT BASICS',
    title: 'LEVEL 1: WHAT IS THE MAX-CUT PROBLEM?',
    briefing: [
      'Before using a quantum computer, let\'s understand the puzzle we are solving!',
      '',
      '• You have 4 network nodes connected by wires.',
      '• Each node can be in state |0⟩ (Blue) or |1⟩ (Amber).',
      '• Whenever a wire connects TWO DIFFERENT colors, it glows teal — that\'s a "CUT"!',
      '',
      'YOUR MISSION: Click the nodes on screen to toggle their colors until you',
      'achieve the maximum possible score of 4 / 5 cuts!'
    ].join('\n')
  },
  {
    id: 2,
    shortTitle: 'LVL 2: QUBITS & SHOTS',
    title: 'LEVEL 2: SUPERPOSITION & MEASUREMENT SHOTS',
    briefing: [
      'With 4 nodes there are 16 combinations. With 100 nodes, there are more',
      'combinations than atoms in the universe — too many for a normal CPU!',
      '',
      '• A QPU puts qubits into SUPERPOSITION (exploring all combinations at once).',
      '• When we measure the QPU, superposition collapses into one bitstring (e.g. 1010).',
      '• Because quantum physics is probabilistic, we fire 100 SHOTS to see the odds.',
      '',
      'YOUR MISSION: Click "FIRE 100 SHOTS" 3 times to observe quantum sampling!'
    ].join('\n')
  },
  {
    id: 3,
    shortTitle: 'LVL 3: HYBRID QAOA',
    title: 'LEVEL 3: THE HYBRID QUANTUM-CLASSICAL LOOP',
    briefing: [
      'Random superposition gives an average score around 2.50. To boost the odds of',
      'winning bitstrings, QAOA pairs a Classical CPU with the QPU in a feedback loop:',
      '',
      '1. CPU sends rotation angles γ (Problem Phase) and β (Mixer Phase) to the QPU.',
      '2. QPU runs the circuit, measures 100 shots, and sends bitstrings back to CPU.',
      '3. CPU aggregates shot statistics to update γ and β toward higher scores.',
      '',
      'YOUR MISSION: Tune γ and β (or use Auto-Optimizer) to reach AVG CUT ≥ 3.50!'
    ].join('\n')
  },
  {
    id: 4,
    shortTitle: 'LVL 4: NISQ NOISE',
    title: 'LEVEL 4: OVERCOMING NISQ DECOHERENCE NOISE',
    briefing: [
      'Real Noisy Intermediate-Scale Quantum (NISQ) processors suffer from thermal',
      'noise that randomly flips qubit states mid-calculation!',
      '',
      '• Upgraded to a harder 5-NODE NETWORK (Optimal Max-Cut = 5.00).',
      '• 20% NISQ BIT-FLIP NOISE is active — watch purple/red glitch shots corrupt data.',
      '',
      'YOUR MISSION: Engage the Classical Auto-Optimizer (or tune manually) to push',
      'the noisy expectation value above 4.00 / 5.00!'
    ].join('\n')
  }
];

// ==========================================
// 3. MAIN GAME SCENE
// ==========================================
class QuantumCampaignScene extends Phaser.Scene {
  constructor() {
    super('QuantumCampaignScene');
    this.currentLevel = 1;
    this.levelGroup = null;
    this.popupGroup = null;
    this.autoOptimize = false;
    this.isAnimating = false;
  }

  preload() {
    const gfx = this.make.graphics({ x: 0, y: 0, add: false });
    gfx.fillStyle(0xffffff, 1);
    gfx.fillCircle(8, 8, 8);
    gfx.generateTexture('orb', 16, 16);
  }

  create() {
    const { width, height } = this.scale;

    // Background Grid
    this.add.grid(width / 2, height / 2, width, height, 40, 40, 0x090d16, 1, 0x131b2e, 0.55);

    // Top Navigation Bar (Level Selector + Briefing Button)
    this.add.rectangle(width / 2, 34, width, 68, 0x0b1120, 0.95).setStrokeStyle(1, 0x1e293b);

    this.navButtons = [];
    LEVELS.forEach((lvl, idx) => {
      const btn = this.createButton(145 + idx * 235, 34, 220, 38, lvl.shortTitle, 0x1e293b, '#94a3b8', () => {
        this.loadLevel(lvl.id);
      });
      this.navButtons.push(btn);
    });

    this.createButton(width - 115, 34, 180, 38, '[ ? ] BRIEFING', 0x0f172a, '#00f5d4', () => {
      this.showBriefing(this.currentLevel);
    });

    this.loadLevel(1);
  }

  loadLevel(levelId) {
    this.currentLevel = levelId;
    this.autoOptimize = false;
    this.isAnimating = false;

    if (this.levelGroup) {
      this.levelGroup.destroy(true);
    }
    this.levelGroup = this.add.group();

    // Update top nav active highlight
    this.navButtons.forEach((btn, idx) => {
      const active = (idx + 1) === levelId;
      btn.bg.setFillStyle(active ? 0x0f766e : 0x1e293b);
      btn.bg.setStrokeStyle(2, active ? 0x00f5d4 : 0x334155);
      btn.label.setColor(active ? '#ffffff' : '#94a3b8');
    });

    if (levelId === 1) this.buildLevel1MaxCut();
    else if (levelId === 2) this.buildLevel2Superposition();
    else if (levelId === 3) this.buildHybridStage('diamond4', 0.0, 3.50);
    else if (levelId === 4) this.buildHybridStage('pentagon5', 0.20, 4.00);

    this.showBriefing(levelId);
  }

  // ------------------------------------------
  // LEVEL 1: INTERACTIVE MAX-CUT PUZZLE
  // ------------------------------------------
  buildLevel1MaxCut() {
    const { width, height } = this.scale;
    const graph = GRAPHS.diamond4;
    this.nodeBits = [0, 0, 0, 0];

    const header = this.add.text(width / 2, 105, 'CLICK ANY NODE TO FLIP ITS STATE (|0⟩ BLUE vs |1⟩ AMBER)', {
      fontFamily: 'monospace', fontSize: '18px', color: '#e2e8f0', fontStyle: 'bold'
    }).setOrigin(0.5);

    const sub = this.add.text(width / 2, 135, 'Goal: Maximize glowing teal CUT wires between opposite colors (Target: 4 / 5)', {
      fontFamily: 'monospace', fontSize: '14px', color: '#94a3b8'
    }).setOrigin(0.5);

    const card = this.add.rectangle(width / 2, 375, 560, 370, 0x0f172a, 0.9).setStrokeStyle(2, 0x3b82f6);
    const edgeGfx = this.add.graphics();
    this.levelGroup.addMultiple([header, sub, card, edgeGfx]);

    const cx = width / 2, cy = 365;
    const circles = [];
    const labels = [];

    const scoreTxt = this.add.text(width / 2, 520, '', {
      fontFamily: 'monospace', fontSize: '20px', color: '#00f5d4', fontStyle: 'bold'
    }).setOrigin(0.5);

    const bitstringTxt = this.add.text(width / 2, 220, '', {
      fontFamily: 'monospace', fontSize: '15px', color: '#60a5fa'
    }).setOrigin(0.5);

    const nextBtn = this.createButton(width / 2, 625, 290, 48, 'NEXT: QUANTUM QUBITS ➔', 0x00f5d4, '#090d16', () => {
      this.loadLevel(2);
    });
    nextBtn.bg.setVisible(false);
    nextBtn.label.setVisible(false);

    this.levelGroup.addMultiple([scoreTxt, bitstringTxt, nextBtn.bg, nextBtn.label]);

    const redraw = () => {
      edgeGfx.clear();
      let bitmask = 0;
      this.nodeBits.forEach((b, idx) => { if (b) bitmask |= (1 << idx); });
      const cut = computeCut(bitmask, graph.edges);

      for (const [u, v] of graph.edges) {
        const isCut = this.nodeBits[u] !== this.nodeBits[v];
        edgeGfx.lineStyle(isCut ? 6 : 2, isCut ? 0x00f5d4 : 0x334155, 1);
        edgeGfx.beginPath();
        edgeGfx.moveTo(cx + graph.positions[u].x, cy + graph.positions[u].y);
        edgeGfx.lineTo(cx + graph.positions[v].x, cy + graph.positions[v].y);
        edgeGfx.strokePath();
      }

      this.nodeBits.forEach((b, idx) => {
        circles[idx].setFillStyle(b === 0 ? 0x1d4ed8 : 0xb45309);
        circles[idx].setStrokeStyle(3, b === 0 ? 0x60a5fa : 0xfbbf24);
        labels[idx].setText(`q${idx}\n|${b}⟩`);
      });

      const bStr = this.nodeBits.slice().reverse().join('');
      bitstringTxt.setText(`CURRENT BITSTRING STATE: |${bStr}⟩`);
      scoreTxt.setText(`CUT SCORE: ${cut} / 5 EDGES CUT`);

      if (cut >= 4) {
        scoreTxt.setText(`★ OPTIMAL MAX-CUT ACHIEVED! (${cut} / 5) ★`);
        nextBtn.bg.setVisible(true);
        nextBtn.label.setVisible(true);
      }
    };

    graph.positions.forEach((pos, idx) => {
      const c = this.add.circle(cx + pos.x, cy + pos.y, 32, 0x1d4ed8)
        .setInteractive({ useHandCursor: true })
        .setDepth(3);
      const t = this.add.text(cx + pos.x, cy + pos.y, '', {
        fontFamily: 'monospace', fontSize: '13px', color: '#fff', align: 'center', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(4);

      c.on('pointerdown', () => {
        this.nodeBits[idx] = this.nodeBits[idx] === 0 ? 1 : 0;
        redraw();
      });

      circles.push(c);
      labels.push(t);
      this.levelGroup.addMultiple([c, t]);
    });

    redraw();
  }

// ------------------------------------------
  // LEVEL 2: SUPERPOSITION & MEASUREMENT SHOTS
  // ------------------------------------------
  buildLevel2Superposition() {
    const { width } = this.scale;
    let shotRuns = 0;

    const title = this.add.text(width / 2, 105, 'QUANTUM SUPERPOSITION: ALL 16 BITSTRINGS AT ONCE', {
      fontFamily: 'monospace', fontSize: '18px', color: '#c084fc', fontStyle: 'bold'
    }).setOrigin(0.5);

    const desc = this.add.text(width / 2, 135, 'Hadamard (H) gates put all 4 qubits in equal superposition. Measure 100 shots to sample them!', {
      fontFamily: 'monospace', fontSize: '13px', color: '#94a3b8'
    }).setOrigin(0.5);

    const panel = this.add.rectangle(width / 2, 375, 860, 390, 0x0f172a, 0.92).setStrokeStyle(2, 0xa855f7);
    this.levelGroup.addMultiple([title, desc, panel]);

    // Histogram Bars for all 16 states
    const bars = [];
    const startX = width / 2 - 360;
    const baseY = 500;
    for (let i = 0; i < 16; i++) {
      const cut = computeCut(i, GRAPHS.diamond4.edges);
      const isOpt = cut === 4;
      // Create bar with height = 1 and bottom origin (0.5, 1)
      const bar = this.add.rectangle(startX + i * 48, baseY, 30, 1, isOpt ? 0x00f5d4 : 0x64748b)
        .setOrigin(0.5, 1);
      bar.scaleY = 8; // Initial minimum height
      const lbl = this.add.text(startX + i * 48, baseY + 14, i.toString(2).padStart(4, '0'), {
        fontFamily: 'monospace', fontSize: '10px', color: isOpt ? '#00f5d4' : '#94a3b8'
      }).setOrigin(0.5);
      bars.push(bar);
      this.levelGroup.addMultiple([bar, lbl]);
    }

    const statusTxt = this.add.text(width / 2, 220, 'SHOT BATCHES FIRED: 0 / 3  |  AVG CUT SCORE: --', {
      fontFamily: 'monospace', fontSize: '16px', color: '#f8fafc', fontStyle: 'bold'
    }).setOrigin(0.5);

    const nextBtn = this.createButton(width / 2 + 180, 625, 290, 48, 'NEXT: HYBRID QAOA LOOP ➔', 0x00f5d4, '#090d16', () => {
      this.loadLevel(3);
    });
    nextBtn.bg.setVisible(false);
    nextBtn.label.setVisible(false);

    const fireBtn = this.createButton(width / 2, 625, 250, 48, '⚡ FIRE 100 SHOTS', 0xa855f7, '#ffffff', () => {
      // Pure uniform superposition corresponds to gamma=0, beta=0
      const res = runQAOAShots('diamond4', 0, 0, 100, 0);
      shotRuns++;
      const maxC = Math.max(...res.counts, 1);
      res.counts.forEach((c, idx) => {
        this.tweens.add({
          targets: bars[idx],
          scaleY: Math.max(8, (c / maxC) * 210),
          duration: 250,
          ease: 'Back.easeOut'
        });
      });

      statusTxt.setText(`SHOT BATCHES FIRED: ${shotRuns} / 3  |  AVG CUT SCORE: ${res.avgCut.toFixed(2)} / 4.00`);
      if (shotRuns >= 3) {
        fireBtn.bg.x = width / 2 - 160;
        fireBtn.label.x = width / 2 - 160;
        nextBtn.bg.setVisible(true);
        nextBtn.label.setVisible(true);
      }
    });

    this.levelGroup.addMultiple([statusTxt, fireBtn.bg, fireBtn.label, nextBtn.bg, nextBtn.label]);
  }

  // ------------------------------------------
  // LEVELS 3 & 4: FULL HYBRID QAOA LOOP
  // ------------------------------------------
  buildHybridStage(graphKey, noiseRate, targetScore) {
    const graph = GRAPHS[graphKey];
    const numStates = 1 << graph.numQubits;
    let gamma = 0.40;
    let beta = 0.30;
    let iterations = 0;
    let bestExpectation = 0;

    // Header Banner
    const modeLabel = noiseRate > 0
      ? `LEVEL 4: NISQ MODE (20% THERMAL BIT-FLIP NOISE) — TARGET AVG CUT ≥ ${targetScore.toFixed(2)}`
      : `LEVEL 3: HYBRID QAOA LOOP (NOISE-FREE) — TARGET AVG CUT ≥ ${targetScore.toFixed(2)}`;

    const banner = this.add.text(640, 92, modeLabel, {
      fontFamily: 'monospace', fontSize: '15px', color: noiseRate > 0 ? '#fb7185' : '#00f5d4', fontStyle: 'bold'
    }).setOrigin(0.5);

    // Left & Right Architecture Panels
    const leftPanel = this.add.rectangle(230, 415, 400, 540, 0x0f172a, 0.92).setStrokeStyle(2, 0x3b82f6);
    const leftHdr = this.add.text(230, 165, 'CLASSICAL CO-PROCESSOR (CPU)', {
      fontFamily: 'monospace', fontSize: '15px', color: '#60a5fa', fontStyle: 'bold'
    }).setOrigin(0.5);

    const rightPanel = this.add.rectangle(1050, 415, 400, 540, 0x0f172a, 0.92).setStrokeStyle(2, 0xa855f7);
    const rightHdr = this.add.text(1050, 165, `QUANTUM PROCESSOR (${graph.numQubits}-QUBIT QPU)`, {
      fontFamily: 'monospace', fontSize: '15px', color: '#c084fc', fontStyle: 'bold'
    }).setOrigin(0.5);

    // Center Hybrid Loop Pipes
    const pipes = this.add.graphics();
    pipes.lineStyle(4, 0x1e3a8a, 1);
    pipes.beginPath(); pipes.moveTo(430, 245); pipes.lineTo(850, 245); pipes.strokePath();
    pipes.lineStyle(4, noiseRate > 0 ? 0x881337 : 0x581c87, 1);
    pipes.beginPath(); pipes.moveTo(850, 575); pipes.lineTo(430, 575); pipes.strokePath();

    const p1Txt = this.add.text(640, 222, '1. SEND ANGLES (γ, β) ➔', {
      fontFamily: 'monospace', fontSize: '13px', color: '#60a5fa', fontStyle: 'bold'
    }).setOrigin(0.5);
    const p2Txt = this.add.text(640, 598, noiseRate > 0 ? '⬅ 2. RETURN NOISY SHOTS (20% FLIPS)' : '⬅ 2. RETURN 100 BITSTRING SHOTS', {
      fontFamily: 'monospace', fontSize: '13px', color: noiseRate > 0 ? '#fb7185' : '#c084fc', fontStyle: 'bold'
    }).setOrigin(0.5);

    this.levelGroup.addMultiple([banner, leftPanel, leftHdr, rightPanel, rightHdr, pipes, p1Txt, p2Txt]);

    // CPU Parameter Controls
    const gammaTxt = this.add.text(55, 205, '', { fontFamily: 'monospace', fontSize: '15px', color: '#60a5fa' });
    const betaTxt = this.add.text(55, 265, '', { fontFamily: 'monospace', fontSize: '15px', color: '#34d399' });

    const updateParamUI = () => {
      gammaTxt.setText(`γ (PROBLEM): ${gamma.toFixed(2)} rad`);
      betaTxt.setText(`β (MIXER):   ${beta.toFixed(2)} rad`);
    };
    updateParamUI();

    const gMinus = this.createButton(315, 213, 42, 28, '-', 0x1e293b, '#fff', () => {
      gamma = Phaser.Math.Clamp(Number((gamma - 0.15).toFixed(2)), 0, 3.14);
      updateParamUI();
      if (!this.isAnimating) stepLoop();
    });
    const gPlus = this.createButton(368, 213, 42, 28, '+', 0x1e293b, '#fff', () => {
      gamma = Phaser.Math.Clamp(Number((gamma + 0.15).toFixed(2)), 0, 3.14);
      updateParamUI();
      if (!this.isAnimating) stepLoop();
    });
    const bMinus = this.createButton(315, 273, 42, 28, '-', 0x1e293b, '#fff', () => {
      beta = Phaser.Math.Clamp(Number((beta - 0.15).toFixed(2)), 0, 3.14);
      updateParamUI();
      if (!this.isAnimating) stepLoop();
    });
    const bPlus = this.createButton(368, 273, 42, 28, '+', 0x1e293b, '#fff', () => {
      beta = Phaser.Math.Clamp(Number((beta + 0.15).toFixed(2)), 0, 3.14);
      updateParamUI();
      if (!this.isAnimating) stepLoop();
    });

    this.levelGroup.addMultiple([
      gammaTxt, betaTxt, gMinus.bg, gMinus.label, gPlus.bg, gPlus.label,
      bMinus.bg, bMinus.label, bPlus.bg, bPlus.label
    ]);

    // CPU Histogram Bars
    const bars = [];
    const barSpacing = 340 / numStates;
    const barWidth = Math.max(7, barSpacing - 4);
    const startX = 62;
    const baseY = 545;

    for (let i = 0; i < numStates; i++) {
      const isOpt = computeCut(i, graph.edges) === graph.optimalCut;
      const bar = this.add.rectangle(startX + i * barSpacing, baseY, barWidth, 4, isOpt ? 0x00f5d4 : 0x64748b).setOrigin(0.5, 1);
      bars.push(bar);
      this.levelGroup.add(bar);
    }

    const scoreTxt = this.add.text(230, 620, `AVG CUT: 0.00 / ${graph.optimalCut}.00`, {
      fontFamily: 'monospace', fontSize: '17px', color: '#f8fafc', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.levelGroup.add(scoreTxt);

    // QPU Mini Circuit + Live Max-Cut Graph
    const cg = this.add.graphics();
    for (let q = 0; q < graph.numQubits; q++) {
      const y = 200 + q * 20;
      cg.lineStyle(1, 0x475569, 1);
      cg.beginPath(); cg.moveTo(890, y); cg.lineTo(1210, y); cg.strokePath();
    }
    const circuitBadge = this.add.text(1050, 200 + (graph.numQubits * 10), 'H ➔ Uc(γ) ➔ Ub(β) ➔ MEASURE', {
      fontFamily: 'monospace', fontSize: '12px', color: '#e2e8f0', backgroundColor: '#1e1b4b', padding: { x: 8, y: 4 }
    }).setOrigin(0.5);

    const edgeGfx = this.add.graphics();
    const gCenterX = 1050, gCenterY = 445;
    const nodeCircles = [];
    const nodeLabels = [];

    graph.positions.forEach((pos, idx) => {
      const c = this.add.circle(gCenterX + pos.x, gCenterY + pos.y, 21, 0x1d4ed8).setStrokeStyle(3, 0x60a5fa).setDepth(2);
      const t = this.add.text(gCenterX + pos.x, gCenterY + pos.y, `q${idx}\n|0⟩`, {
        fontFamily: 'monospace', fontSize: '10px', color: '#fff', align: 'center'
      }).setOrigin(0.5).setDepth(3);
      nodeCircles.push(c);
      nodeLabels.push(t);
      this.levelGroup.addMultiple([c, t]);
    });

    const topBitTxt = this.add.text(1050, 620, `TOP BITSTRING: ---- (CUT: 0/${graph.edges.length})`, {
      fontFamily: 'monospace', fontSize: '14px', color: '#e2e8f0', fontStyle: 'bold'
    }).setOrigin(0.5);

    this.levelGroup.addMultiple([cg, circuitBadge, edgeGfx, topBitTxt]);

    const updateGraph = (bitInt) => {
      edgeGfx.clear();
      for (const [u, v] of graph.edges) {
        const isCut = ((bitInt >> u) & 1) !== ((bitInt >> v) & 1);
        edgeGfx.lineStyle(isCut ? 5 : 2, isCut ? 0x00f5d4 : 0x334155, 1);
        edgeGfx.beginPath();
        edgeGfx.moveTo(gCenterX + graph.positions[u].x, gCenterY + graph.positions[u].y);
        edgeGfx.lineTo(gCenterX + graph.positions[v].x, gCenterY + graph.positions[v].y);
        edgeGfx.strokePath();
      }
      for (let q = 0; q < graph.numQubits; q++) {
        const b = (bitInt >> q) & 1;
        nodeCircles[q].setFillStyle(b === 0 ? 0x1d4ed8 : 0xb45309);
        nodeCircles[q].setStrokeStyle(3, b === 0 ? 0x60a5fa : 0xfbbf24);
        nodeLabels[q].setText(`q${q}\n|${b}⟩`);
      }
    };
    updateGraph(0);

    // Center Controls
    const iterTxt = this.add.text(640, 485, 'ITERATIONS: 0', {
      fontFamily: 'monospace', fontSize: '13px', color: '#94a3b8'
    }).setOrigin(0.5);

    const winBtn = this.createButton(640, 535, 250, 42,
      this.currentLevel === 3 ? 'NEXT: NISQ NOISE BOSS ➔' : '★ CAMPAIGN COMPLETE! ★',
      0x00f5d4, '#090d16',
      () => { if (this.currentLevel === 3) this.loadLevel(4); }
    );
    winBtn.bg.setVisible(false);
    winBtn.label.setVisible(false);

    const fireBtn = this.createButton(640, 360, 240, 50, '⚡ FIRE 100 SHOTS', 0x00f5d4, '#090d16', () => {
      if (!this.isAnimating) stepLoop();
    });

    const autoBtn = this.createButton(640, 428, 240, 42, '🤖 AUTO-OPTIMIZER: OFF', 0x1e293b, '#fbbf24', () => {
      this.autoOptimize = !this.autoOptimize;
      autoBtn.label.setText(`🤖 AUTO-OPTIMIZER: ${this.autoOptimize ? 'ON' : 'OFF'}`);
      autoBtn.bg.setFillStyle(this.autoOptimize ? 0x78350f : 0x1e293b);
      if (this.autoOptimize && !this.isAnimating) stepLoop();
    });

    this.levelGroup.addMultiple([iterTxt, winBtn.bg, winBtn.label, fireBtn.bg, fireBtn.label, autoBtn.bg, autoBtn.label]);

    const stepLoop = () => {
      this.isAnimating = true;

      if (this.autoOptimize) {
        const candG = Phaser.Math.Clamp(gamma + (Math.random() - 0.5) * 0.45, 0, 3.14);
        const candB = Phaser.Math.Clamp(beta + (Math.random() - 0.5) * 0.45, 0, 3.14);
        const probe = runQAOAShots(graphKey, candG, candB, 250, noiseRate);
        if (probe.avgCut >= bestExpectation) {
          gamma = Number(candG.toFixed(2));
          beta = Number(candB.toFixed(2));
          updateParamUI();
        }
      }

      const paramOrb = this.add.image(430, 245, 'orb').setTint(0x3b82f6).setScale(1.5).setDepth(5);
      this.tweens.add({
        targets: paramOrb,
        x: 850,
        duration: 280,
        ease: 'Cubic.easeInOut',
        onComplete: () => {
          paramOrb.destroy();
          const res = runQAOAShots(graphKey, gamma, beta, 100, noiseRate);
          updateGraph(res.bestState);
          topBitTxt.setText(`TOP BITSTRING: ${res.bestBitstring} (CUT: ${res.bestCut}/${graph.edges.length})`);

          for (let i = 0; i < 8; i++) {
            const isGlitch = noiseRate > 0 && i % 4 === 0;
            const shotOrb = this.add.image(850, 575, 'orb').setTint(isGlitch ? 0xf43f5e : 0xc084fc).setDepth(5);
            this.tweens.add({
              targets: shotOrb,
              x: 430,
              delay: i * 30,
              duration: 250,
              onComplete: () => shotOrb.destroy()
            });
          }

          this.time.delayedCall(300, () => {
            if (!this.levelGroup || !this.levelGroup.scene) return;
            iterations++;
            iterTxt.setText(`ITERATIONS: ${iterations}`);
            if (res.avgCut > bestExpectation) bestExpectation = res.avgCut;

            const maxC = Math.max(...res.counts, 1);
            res.counts.forEach((c, idx) => {
              this.tweens.add({
                targets: bars[idx],
                height: Math.max(4, (c / maxC) * 185),
                duration: 200
              });
            });

            const passed = res.avgCut >= targetScore;
            scoreTxt.setColor(passed ? '#00f5d4' : '#f8fafc');
            scoreTxt.setText(`AVG CUT: ${res.avgCut.toFixed(2)} / ${graph.optimalCut}.00`);

            if (passed) {
              winBtn.bg.setVisible(true);
              winBtn.label.setVisible(true);
            }

            this.isAnimating = false;
            if (this.autoOptimize) {
              this.time.delayedCall(160, () => {
                if (this.autoOptimize) stepLoop();
              });
            }
          });
        }
      });
    };
  }

  // ------------------------------------------
  // UI HELPERS & MISSION BRIEFING MODAL
  // ------------------------------------------
  createButton(x, y, w, h, text, bgColor, textColor, onClick) {
    const bg = this.add.rectangle(x, y, w, h, bgColor)
      .setInteractive({ useHandCursor: true })
      .setStrokeStyle(1, 0x475569);
    const label = this.add.text(x, y, text, {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: textColor,
      fontStyle: 'bold'
    }).setOrigin(0.5);

    bg.on('pointerover', () => bg.setAlpha(0.85));
    bg.on('pointerout', () => bg.setAlpha(1));
    bg.on('pointerdown', onClick);
    return { bg, label };
  }

  showBriefing(levelId) {
    if (this.popupGroup) {
      this.popupGroup.destroy(true);
      this.popupGroup = null;
    }

    const lvl = LEVELS[levelId - 1];
    const { width, height } = this.scale;
    this.popupGroup = this.add.group();

    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.85)
      .setInteractive()
      .setDepth(20);

    const card = this.add.rectangle(width / 2, height / 2, 740, 420, 0x0f172a, 1)
      .setStrokeStyle(2, 0x00f5d4)
      .setDepth(21);

    const title = this.add.text(width / 2, height / 2 - 165, lvl.title, {
      fontFamily: 'monospace',
      fontSize: '19px',
      color: '#00f5d4',
      fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(22);

    const body = this.add.text(width / 2 - 330, height / 2 - 120, lvl.briefing, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#e2e8f0',
      lineSpacing: 8
    }).setDepth(22);

    const closeBtn = this.add.rectangle(width / 2, height / 2 + 160, 230, 44, 0x00f5d4)
      .setInteractive({ useHandCursor: true })
      .setDepth(22);

    const closeLbl = this.add.text(width / 2, height / 2 + 160, 'START LEVEL ▶', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#090d16',
      fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(23);

    closeBtn.on('pointerdown', () => {
      this.popupGroup.destroy(true);
      this.popupGroup = null;
    });

    this.popupGroup.addMultiple([overlay, card, title, body, closeBtn, closeLbl]);
  }
}

const config = {
  type: Phaser.AUTO,
  width: 1280,
  height: 720,
  backgroundColor: '#090d16',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [QuantumCampaignScene]
};

new Phaser.Game(config);
