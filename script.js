const snakes = {
  98: 79,
  95: 75,
  93: 73,
  87: 24,
  64: 60,
  62: 19,
  54: 34,
  17: 7
};

const ladders = {
  4: 14,
  9: 31,
  20: 38,
  28: 84,
  40: 59,
  51: 67,
  63: 81,
  71: 91
};

const playerPalette = ["#ff6b6b", "#4d96ff", "#6bcB77", "#ffb703", "#9b5de5", "#00c2a8", "#f28482", "#577590", "#f15bb5", "#43aa8b"];
const playerAnimals = ["🐎", "🐘", "🦌", "🐯", "🐰", "🦊", "🐻", "🦁", "🐼", "🐨"];
const diceFaces = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
const snakeThemes = [
  { body: "#55c06c", bodyDark: "#2e8c48", head: "#70d98a", belly: "#e7f9be", accent: "#fff8df", tongue: "#a11f2e" },
  { body: "#ff8d63", bodyDark: "#d85f36", head: "#ffa57d", belly: "#ffe3b1", accent: "#fff2d3", tongue: "#a0202e" },
  { body: "#4fa8f8", bodyDark: "#2a74cb", head: "#6dbbff", belly: "#d9f2ff", accent: "#f3fbff", tongue: "#8b1c33" },
  { body: "#be6ad4", bodyDark: "#874aa0", head: "#d683eb", belly: "#f2dbff", accent: "#fff1ff", tongue: "#96243a" },
  { body: "#f1c455", bodyDark: "#cf981f", head: "#ffd46e", belly: "#fff1bc", accent: "#fffbe4", tongue: "#9f2a1f" },
  { body: "#36c0b7", bodyDark: "#1f8f87", head: "#56ddd2", belly: "#d9fcf5", accent: "#f4ffff", tongue: "#972233" },
  { body: "#f06b9a", bodyDark: "#c64070", head: "#ff83af", belly: "#ffd8e8", accent: "#fff2f7", tongue: "#991a31" },
  { body: "#85ca70", bodyDark: "#569c47", head: "#9de085", belly: "#ebf9d2", accent: "#ffffeb", tongue: "#962032" }
];
const boardSize = 100;
const rollDuration = 2000;

const boardElement = document.getElementById("board");
const playersListElement = document.getElementById("playersList");
const playerCountElement = document.getElementById("playerCount");
const playerNamesElement = document.getElementById("playerNames");
const newGameButton = document.getElementById("newGameBtn");
const turnDisplay = document.getElementById("turnDisplay");
const diceDisplay = document.getElementById("diceDisplay");
const messageDisplay = document.getElementById("message");
const menuButton = document.getElementById("menuBtn");
const themeToggleButton = document.getElementById("themeToggleBtn");
const soundToggleButton = document.getElementById("soundToggleBtn");
const menuModal = document.getElementById("menuModal");
const closeMenuButton = document.getElementById("closeMenuBtn");
const winModal = document.getElementById("winModal");
const winMessageElement = document.getElementById("winMessage");
const closeWinButton = document.getElementById("closeWinBtn");
const pawnMessageBanner = document.getElementById("pawnMessageBanner");

let state = {
  players: [],
  currentPlayerIndex: 0,
  gameOver: false,
  isRolling: false,
  movingPlayerId: null,
  selectedPlayerId: null,
  selectedPlayerMessage: ""
};

let audioContext;
let soundEnabled = true;
let selectedPlayerTimer = null;
let systemTurnTimer = null;
const encouragementMessages = [
  "I am here!",
  "I am fighting for you!",
  "Way to go! We will win!",
  "Keep going, I have this!",
  "We are climbing to victory!"
];

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  if (themeToggleButton) {
    themeToggleButton.textContent = isDark ? "☀️" : "🌙";
    themeToggleButton.setAttribute("aria-pressed", String(isDark));
    themeToggleButton.setAttribute("aria-label", isDark ? "Light mode" : "Dark mode");
  }
}

function getStoredTheme() {
  try {
    return window.localStorage.getItem("snakeLadderTheme");
  } catch (error) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    window.localStorage.setItem("snakeLadderTheme", theme);
  } catch (error) {
    // Ignore storage failures and keep the session theme only.
  }
}

function toggleTheme() {
  const nextTheme = document.body.classList.contains("dark-mode") ? "light" : "dark";
  applyTheme(nextTheme);
  saveTheme(nextTheme);
}

function getStoredSoundPreference() {
  try {
    const saved = window.localStorage.getItem("snakeLadderSound");
    return saved !== "off";
  } catch (error) {
    return true;
  }
}

function saveSoundPreference(enabled) {
  try {
    window.localStorage.setItem("snakeLadderSound", enabled ? "on" : "off");
  } catch (error) {
    // Ignore storage failures and keep the session preference only.
  }
}

function applySoundPreference(enabled) {
  soundEnabled = enabled;
  if (soundToggleButton) {
    soundToggleButton.textContent = enabled ? "🔊" : "🔇";
    soundToggleButton.setAttribute("aria-pressed", String(enabled));
    soundToggleButton.setAttribute("aria-label", enabled ? "Sound on" : "Sound off");
  }
}

function toggleSound() {
  applySoundPreference(!soundEnabled);
  saveSoundPreference(soundEnabled);
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function getAudioContext() {
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }

    audioContext = new AudioCtx();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  return audioContext;
}

function playToneSequence(tones) {
  if (!soundEnabled) {
    return;
  }

  const context = getAudioContext();
  if (!context) {
    return;
  }

  const startAt = context.currentTime;
  tones.forEach((tone, index) => {
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    const toneStart = startAt + tone.offset;
    const toneEnd = toneStart + tone.duration;

    oscillator.type = tone.type || "sine";
    oscillator.frequency.setValueAtTime(tone.frequency, toneStart);

    gainNode.gain.setValueAtTime(0.0001, toneStart);
    gainNode.gain.exponentialRampToValueAtTime(tone.volume ?? 0.08, toneStart + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, toneEnd);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start(toneStart);
    oscillator.stop(toneEnd);
  });
}

function playRollSound() {
  playToneSequence([
    { frequency: 240, duration: 0.12, offset: 0.0, type: "square", volume: 0.05 },
    { frequency: 360, duration: 0.12, offset: 0.16, type: "square", volume: 0.05 },
    { frequency: 290, duration: 0.12, offset: 0.32, type: "square", volume: 0.05 },
    { frequency: 430, duration: 0.15, offset: 0.48, type: "square", volume: 0.05 }
  ]);
}

function playLadderSound() {
  playToneSequence([
    { frequency: 330, duration: 0.14, offset: 0.0, type: "triangle", volume: 0.07 },
    { frequency: 440, duration: 0.14, offset: 0.12, type: "triangle", volume: 0.07 },
    { frequency: 554, duration: 0.18, offset: 0.24, type: "triangle", volume: 0.07 }
  ]);
}

function playSnakeSound() {
  playToneSequence([
    { frequency: 420, duration: 0.16, offset: 0.0, type: "sawtooth", volume: 0.05 },
    { frequency: 290, duration: 0.16, offset: 0.12, type: "sawtooth", volume: 0.05 },
    { frequency: 180, duration: 0.2, offset: 0.24, type: "sawtooth", volume: 0.05 }
  ]);
}

function getCellIndex(cellNumber) {
  const rowFromBottom = Math.floor((cellNumber - 1) / 10);
  const colInRow = (cellNumber - 1) % 10;
  const visualCol = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const visualRow = 9 - rowFromBottom;
  return visualRow * 10 + visualCol;
}

function getCellCenter(cellNumber) {
  const rowFromBottom = Math.floor((cellNumber - 1) / 10);
  const colInRow = (cellNumber - 1) % 10;
  const visualCol = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const visualRow = 9 - rowFromBottom;

  return {
    x: ((visualCol + 0.5) / 10) * 100,
    y: ((visualRow + 0.5) / 10) * 100
  };
}

function getBoardPixelCenter(cellNumber) {
  const center = getCellCenter(cellNumber);
  return {
    x: (center.x / 100) * boardElement.clientWidth,
    y: (center.y / 100) * boardElement.clientHeight
  };
}

function createBoard() {
  boardElement.innerHTML = "";

  const visualOrder = Array.from({ length: boardSize }, (_, domIndex) =>
    Array.from({ length: boardSize }, (_, index) => index + 1).find(
      (cellNumber) => getCellIndex(cellNumber) === domIndex
    )
  );

  visualOrder.forEach((cellNumber) => {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.cell = cellNumber;

    const number = document.createElement("span");
    number.className = "cell-number";
    number.textContent = cellNumber;

    const meta = document.createElement("div");
    meta.className = "cell-meta";
    meta.appendChild(number);

    const tokens = document.createElement("div");
    tokens.className = "tokens";

    cell.append(meta, tokens);
    boardElement.appendChild(cell);
  });

  drawPaths();
}

function drawPaths() {
  const overlay = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  overlay.setAttribute("class", "board-overlay");
  overlay.setAttribute("viewBox", "0 0 100 100");
  overlay.setAttribute("preserveAspectRatio", "none");
  overlay.appendChild(createBoardDefs());

  Object.entries(ladders).forEach(([from, to]) => {
    const start = getCellCenter(Number(from));
    const end = getCellCenter(Number(to));
    drawLadder(overlay, start, end);
  });

  Object.entries(snakes).forEach(([from, to], index) => {
    const start = getCellCenter(Number(from));
    const end = getCellCenter(Number(to));
    drawSnake(overlay, start, end, snakeThemes[index % snakeThemes.length]);
  });

  boardElement.appendChild(overlay);
}

function createSvgElement(tagName, attributes = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tagName);
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
  return element;
}

function createBoardDefs() {
  const defs = createSvgElement("defs");

  const ladderRailGradient = createSvgElement("linearGradient", {
    id: "ladderRailGradient",
    x1: "0%",
    y1: "0%",
    x2: "100%",
    y2: "100%"
  });
  ladderRailGradient.append(
    createSvgElement("stop", { offset: "0%", "stop-color": "#5c3d2e" }),
    createSvgElement("stop", { offset: "45%", "stop-color": "#9c6644" }),
    createSvgElement("stop", { offset: "100%", "stop-color": "#6f4e37" })
  );

  const ladderRungGradient = createSvgElement("linearGradient", {
    id: "ladderRungGradient",
    x1: "0%",
    y1: "0%",
    x2: "100%",
    y2: "0%"
  });
  ladderRungGradient.append(
    createSvgElement("stop", { offset: "0%", "stop-color": "#f6d365" }),
    createSvgElement("stop", { offset: "100%", "stop-color": "#f1b24a" })
  );

  const snakeBodyGradient = createSvgElement("linearGradient", {
    id: "snakeBodyGradient",
    x1: "0%",
    y1: "0%",
    x2: "100%",
    y2: "100%"
  });
  snakeBodyGradient.append(
    createSvgElement("stop", { offset: "0%", "stop-color": "#ff7b7f" }),
    createSvgElement("stop", { offset: "50%", "stop-color": "#ff5a5f" }),
    createSvgElement("stop", { offset: "100%", "stop-color": "#d62839" })
  );

  const snakeHeadGradient = createSvgElement("radialGradient", {
    id: "snakeHeadGradient",
    cx: "35%",
    cy: "35%",
    r: "75%"
  });
  snakeHeadGradient.append(
    createSvgElement("stop", { offset: "0%", "stop-color": "#ff9ea1" }),
    createSvgElement("stop", { offset: "100%", "stop-color": "#e63946" })
  );

  defs.append(ladderRailGradient, ladderRungGradient, snakeBodyGradient, snakeHeadGradient);
  return defs;
}

function drawLadder(overlay, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const offsetX = (-dy / length) * 1.55;
  const offsetY = (dx / length) * 1.55;

  const railPairs = [
    {
      shadow: createSvgElement("line", {
        x1: start.x + offsetX + 0.32,
        y1: start.y + offsetY + 0.42,
        x2: end.x + offsetX + 0.32,
        y2: end.y + offsetY + 0.42,
        class: "ladder-shadow"
      }),
      rail: createSvgElement("line", {
        x1: start.x + offsetX,
        y1: start.y + offsetY,
        x2: end.x + offsetX,
        y2: end.y + offsetY,
        class: "ladder-rail"
      }),
      highlight: createSvgElement("line", {
        x1: start.x + offsetX - 0.15,
        y1: start.y + offsetY - 0.15,
        x2: end.x + offsetX - 0.15,
        y2: end.y + offsetY - 0.15,
        class: "ladder-rail-highlight"
      })
    },
    {
      shadow: createSvgElement("line", {
        x1: start.x - offsetX + 0.32,
        y1: start.y - offsetY + 0.42,
        x2: end.x - offsetX + 0.32,
        y2: end.y - offsetY + 0.42,
        class: "ladder-shadow"
      }),
      rail: createSvgElement("line", {
        x1: start.x - offsetX,
        y1: start.y - offsetY,
        x2: end.x - offsetX,
        y2: end.y - offsetY,
        class: "ladder-rail"
      }),
      highlight: createSvgElement("line", {
        x1: start.x - offsetX - 0.15,
        y1: start.y - offsetY - 0.15,
        x2: end.x - offsetX - 0.15,
        y2: end.y - offsetY - 0.15,
        class: "ladder-rail-highlight"
      })
    }
  ];

  railPairs.forEach(({ shadow, rail, highlight }) => {
    overlay.append(shadow, rail, highlight);
  });

  const rungCount = Math.max(3, Math.floor(length / 8));
  for (let rungIndex = 1; rungIndex < rungCount; rungIndex += 1) {
    const progress = rungIndex / rungCount;
    const centerX = start.x + dx * progress;
    const centerY = start.y + dy * progress;

    const rungShadow = createSvgElement("line", {
      x1: centerX + offsetX + 0.25,
      y1: centerY + offsetY + 0.32,
      x2: centerX - offsetX + 0.25,
      y2: centerY - offsetY + 0.32,
      class: "ladder-shadow"
    });
    const rung = createSvgElement("line", {
      x1: centerX + offsetX,
      y1: centerY + offsetY,
      x2: centerX - offsetX,
      y2: centerY - offsetY,
      class: "ladder-rung"
    });

    overlay.append(rungShadow, rung);
  }

  [
    [start.x + offsetX, start.y + offsetY],
    [start.x - offsetX, start.y - offsetY],
    [end.x + offsetX, end.y + offsetY],
    [end.x - offsetX, end.y - offsetY]
  ].forEach(([cx, cy]) => {
    overlay.appendChild(
      createSvgElement("circle", {
        cx,
        cy,
        r: 0.82,
        class: "ladder-cap"
      })
    );
  });
}

function drawSnake(overlay, start, end, theme) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const tangentX = dx / length;
  const tangentY = dy / length;
  const normalX = -dy / length;
  const normalY = dx / length;
  const waveStrength = Math.min(2.7, Math.max(1.9, length / 16));
  const sampleCount = 16;
  const centerline = [];

  for (let index = 0; index <= sampleCount; index += 1) {
    const t = index / sampleCount;
    const arc = Math.sin(t * Math.PI * 2.6) * waveStrength * (0.2 + t * 0.9);
    centerline.push({
      x: start.x + dx * t + normalX * arc,
      y: start.y + dy * t + normalY * arc,
      width: Math.max(0.4, 1.55 - t * 0.9)
    });
  }

  const topSide = [];
  const bottomSide = [];

  centerline.forEach((point, index) => {
    const prev = centerline[Math.max(0, index - 1)];
    const next = centerline[Math.min(centerline.length - 1, index + 1)];
    const dirX = next.x - prev.x;
    const dirY = next.y - prev.y;
    const dirLength = Math.hypot(dirX, dirY) || 1;
    const localNormalX = -dirY / dirLength;
    const localNormalY = dirX / dirLength;

    topSide.push({
      x: point.x + localNormalX * point.width,
      y: point.y + localNormalY * point.width
    });
    bottomSide.push({
      x: point.x - localNormalX * point.width * 0.82,
      y: point.y - localNormalY * point.width * 0.82
    });
  });

  const bodyPath = [
    `M ${topSide[0].x} ${topSide[0].y}`,
    ...topSide.slice(1).map((point) => `L ${point.x} ${point.y}`),
    ...bottomSide.reverse().map((point) => `L ${point.x} ${point.y}`),
    "Z"
  ].join(" ");

  const bellyTop = centerline.slice(2, -2).map((point, index, arr) => {
    const prev = arr[Math.max(0, index - 1)];
    const next = arr[Math.min(arr.length - 1, index + 1)];
    const dirX = next.x - prev.x;
    const dirY = next.y - prev.y;
    const dirLength = Math.hypot(dirX, dirY) || 1;
    const localNormalX = -dirY / dirLength;
    const localNormalY = dirX / dirLength;
    const width = point.width * 0.38;
    return {
      x: point.x - localNormalX * width * 0.12 + localNormalX * width,
      y: point.y - localNormalY * width * 0.12 + localNormalY * width,
      width,
      localNormalX,
      localNormalY
    };
  });

  const bellyBottom = [...bellyTop].reverse().map((point) => ({
    x: point.x - point.localNormalX * point.width * 2,
    y: point.y - point.localNormalY * point.width * 2
  }));

  const bellyPath = [
    `M ${bellyTop[0].x} ${bellyTop[0].y}`,
    ...bellyTop.slice(1).map((point) => `L ${point.x} ${point.y}`),
    ...bellyBottom.map((point) => `L ${point.x} ${point.y}`),
    "Z"
  ].join(" ");

  const body = createSvgElement("path", {
    d: bodyPath,
    class: "snake-body"
  });
  body.style.fill = theme.body;
  body.style.stroke = theme.bodyDark;

  const belly = createSvgElement("path", {
    d: bellyPath,
    class: "snake-belly"
  });
  belly.style.fill = theme.belly;
  belly.style.stroke = theme.bodyDark;

  const scales = [];
  centerline.slice(2, -3).forEach((point, index) => {
    if (index % 2 !== 0) {
      return;
    }

    const prev = centerline[index + 1];
    const next = centerline[index + 3];
    const dirX = next.x - prev.x;
    const dirY = next.y - prev.y;
    const dirLength = Math.hypot(dirX, dirY) || 1;
    const angle = (Math.atan2(dirY, dirX) * 180) / Math.PI;

    const scale = createSvgElement("ellipse", {
      cx: point.x + normalX * point.width * 0.18,
      cy: point.y + normalY * point.width * 0.18,
      rx: Math.max(0.22, point.width * 0.34),
      ry: Math.max(0.14, point.width * 0.18),
      transform: `rotate(${angle} ${point.x} ${point.y})`,
      class: "snake-pattern"
    });
    scale.style.fill = theme.accent;
    scale.style.stroke = theme.accent;
    scales.push(scale);
  });

  const head = createSvgElement("ellipse", {
    cx: start.x + tangentX * 0.24,
    cy: start.y + tangentY * 0.24,
    rx: 2.22,
    ry: 2.02,
    transform: `rotate(${(Math.atan2(dy, dx) * 180) / Math.PI * 0.35} ${start.x + tangentX * 0.24} ${start.y + tangentY * 0.24})`,
    class: "snake-head"
  });
  head.style.fill = theme.head;
  head.style.stroke = theme.bodyDark;

  const jaw = createSvgElement("ellipse", {
    cx: start.x + tangentX * 0.98,
    cy: start.y + tangentY * 0.98,
    rx: 1.5,
    ry: 1.06,
    transform: `rotate(${(Math.atan2(dy, dx) * 180) / Math.PI * 0.28} ${start.x + tangentX * 0.98} ${start.y + tangentY * 0.98})`,
    class: "snake-jaw"
  });
  jaw.style.fill = theme.belly;

  const muzzle = createSvgElement("ellipse", {
    cx: start.x + tangentX * 1.06,
    cy: start.y + tangentY * 1.06,
    rx: 1.02,
    ry: 0.7,
    transform: `rotate(${(Math.atan2(dy, dx) * 180) / Math.PI * 0.2} ${start.x + tangentX * 1.06} ${start.y + tangentY * 1.06})`,
    class: "snake-muzzle"
  });
  muzzle.style.fill = theme.belly;

  const headHighlight = createSvgElement("ellipse", {
    cx: start.x - normalX * 0.62 - tangentX * 0.18,
    cy: start.y - normalY * 0.62 - tangentY * 0.18,
    rx: 0.66,
    ry: 0.92,
    transform: `rotate(${(Math.atan2(dy, dx) * 180) / Math.PI * 0.2} ${start.x - normalX * 0.62 - tangentX * 0.18} ${start.y - normalY * 0.62 - tangentY * 0.18})`,
    class: "snake-head-highlight"
  });
  headHighlight.style.fill = theme.accent;

  const cheekLeft = createSvgElement("ellipse", {
    cx: start.x + tangentX * 0.88 + normalX * 0.5,
    cy: start.y + tangentY * 0.88 + normalY * 0.5,
    rx: 0.28,
    ry: 0.2,
    class: "snake-cheek"
  });

  const cheekRight = createSvgElement("ellipse", {
    cx: start.x + tangentX * 0.88 - normalX * 0.5,
    cy: start.y + tangentY * 0.88 - normalY * 0.5,
    rx: 0.28,
    ry: 0.2,
    class: "snake-cheek"
  });

  const eyeLeft = createSvgElement("ellipse", {
    cx: start.x + tangentX * 0.02 + normalX * 0.96,
    cy: start.y + tangentY * 0.02 + normalY * 0.96,
    rx: 0.52,
    ry: 0.68,
    class: "snake-eye"
  });

  const eyeRight = createSvgElement("ellipse", {
    cx: start.x + tangentX * 0.02 - normalX * 0.96,
    cy: start.y + tangentY * 0.02 - normalY * 0.96,
    rx: 0.52,
    ry: 0.68,
    class: "snake-eye"
  });

  const eyeBrowLeft = createSvgElement("path", {
    d: `M ${start.x - tangentX * 0.2 + normalX * 1.34} ${start.y - tangentY * 0.2 + normalY * 1.34} Q ${start.x - tangentX * 0.5 + normalX * 1.02} ${start.y - tangentY * 0.5 + normalY * 1.02} ${start.x - tangentX * 0.28 + normalX * 0.64} ${start.y - tangentY * 0.28 + normalY * 0.64}`,
    class: "snake-brow"
  });

  const eyeBrowRight = createSvgElement("path", {
    d: `M ${start.x - tangentX * 0.2 - normalX * 1.34} ${start.y - tangentY * 0.2 - normalY * 1.34} Q ${start.x - tangentX * 0.5 - normalX * 1.02} ${start.y - tangentY * 0.5 - normalY * 1.02} ${start.x - tangentX * 0.28 - normalX * 0.64} ${start.y - tangentY * 0.28 - normalY * 0.64}`,
    class: "snake-brow"
  });

  const pupilLeft = createSvgElement("circle", {
    cx: start.x + tangentX * 0.16 + normalX * 0.86,
    cy: start.y + tangentY * 0.16 + normalY * 0.86,
    r: 0.16,
    class: "snake-pupil"
  });

  const pupilRight = createSvgElement("circle", {
    cx: start.x + tangentX * 0.16 - normalX * 0.86,
    cy: start.y + tangentY * 0.16 - normalY * 0.86,
    r: 0.16,
    class: "snake-pupil"
  });

  const eyeShineLeft = createSvgElement("circle", {
    cx: start.x - tangentX * 0.1 + normalX * 1.04,
    cy: start.y - tangentY * 0.1 + normalY * 1.04,
    r: 0.13,
    class: "snake-eye-shine"
  });

  const eyeShineRight = createSvgElement("circle", {
    cx: start.x - tangentX * 0.1 - normalX * 1.04,
    cy: start.y - tangentY * 0.1 - normalY * 1.04,
    r: 0.13,
    class: "snake-eye-shine"
  });

  const nostrilLeft = createSvgElement("circle", {
    cx: start.x + tangentX * 1.12 + normalX * 0.24,
    cy: start.y + tangentY * 1.12 + normalY * 0.24,
    r: 0.11,
    class: "snake-nostril"
  });

  const nostrilRight = createSvgElement("circle", {
    cx: start.x + tangentX * 1.12 - normalX * 0.24,
    cy: start.y + tangentY * 1.12 - normalY * 0.24,
    r: 0.11,
    class: "snake-nostril"
  });

  const smile = createSvgElement("path", {
    d: `M ${start.x + tangentX * 0.94 + normalX * 0.58} ${start.y + tangentY * 0.94 + normalY * 0.58} Q ${start.x + tangentX * 1.42} ${start.y + tangentY * 1.58} ${start.x + tangentX * 0.94 - normalX * 0.58} ${start.y + tangentY * 0.94 - normalY * 0.58}`,
    class: "snake-smile"
  });

  const mouthCorners = [
    createSvgElement("circle", {
      cx: start.x + tangentX * 0.92 + normalX * 0.58,
      cy: start.y + tangentY * 0.92 + normalY * 0.58,
      r: 0.06,
      class: "snake-mouth-dot"
    }),
    createSvgElement("circle", {
      cx: start.x + tangentX * 0.92 - normalX * 0.58,
      cy: start.y + tangentY * 0.92 - normalY * 0.58,
      r: 0.06,
      class: "snake-mouth-dot"
    })
  ];

  const tongue = createSvgElement("path", {
    d: `M ${start.x + tangentX * 1.38} ${start.y + tangentY * 1.38} l ${tangentX * 0.82 + normalX * 0.3} ${tangentY * 0.82 + normalY * 0.3} m ${-normalX * 0.28} ${-normalY * 0.28} l ${tangentX * 0.82 - normalX * 0.3} ${tangentY * 0.82 - normalY * 0.3}`,
    class: "snake-tongue"
  });
  tongue.style.stroke = theme.tongue;

  const tailPoint = centerline[centerline.length - 1];
  const tailBase = centerline[centerline.length - 2];
  const tailDx = tailPoint.x - tailBase.x;
  const tailDy = tailPoint.y - tailBase.y;
  const tailLength = Math.hypot(tailDx, tailDy) || 1;
  const tailTangentX = tailDx / tailLength;
  const tailTangentY = tailDy / tailLength;
  const tailNormalX = -tailTangentY;
  const tailNormalY = tailTangentX;
  const tail = createSvgElement("path", {
    d: `M ${tailBase.x + tailNormalX * 0.38} ${tailBase.y + tailNormalY * 0.38} L ${tailPoint.x + tailTangentX * 0.9} ${tailPoint.y + tailTangentY * 0.9} L ${tailBase.x - tailNormalX * 0.32} ${tailBase.y - tailNormalY * 0.32} Z`,
    class: "snake-body"
  });
  tail.style.fill = theme.bodyDark;
  tail.style.stroke = theme.bodyDark;

  overlay.append(
    body,
    tail,
    belly,
    ...scales,
    head,
    jaw,
    muzzle,
    headHighlight,
    cheekLeft,
    cheekRight,
    eyeBrowLeft,
    eyeBrowRight,
    eyeLeft,
    eyeRight,
    pupilLeft,
    pupilRight,
    eyeShineLeft,
    eyeShineRight,
    nostrilLeft,
    nostrilRight,
    smile,
    ...mouthCorners,
    tongue
  );
}

function getConfiguredPlayerNames(count) {
  const inputs = playerNamesElement ? Array.from(playerNamesElement.querySelectorAll(".name-input")) : [];
  return Array.from({ length: count }, (_, index) => {
    const fallbackName = `Player ${index + 1}`;
    const configuredName = inputs[index]?.value.trim();
    return configuredName || fallbackName;
  });
}

function renderPlayerNameInputs() {
  if (!playerNamesElement || !playerCountElement) {
    return;
  }

  const playerCount = Number(playerCountElement.value);
  const existingNames = Array.from(playerNamesElement.querySelectorAll(".name-input")).map((input) => input.value);

  playerNamesElement.innerHTML = "";

  const editableCount = playerCount === 1 ? 1 : playerCount;

  for (let index = 0; index < editableCount; index += 1) {
    const wrapper = document.createElement("div");
    wrapper.className = "name-field";

    const label = document.createElement("label");
    label.setAttribute("for", `playerName${index + 1}`);
    label.textContent = playerCount === 1 ? "Your Name" : `Player ${index + 1} Name`;

    const input = document.createElement("input");
    input.className = "name-input";
    input.id = `playerName${index + 1}`;
    input.type = "text";
    input.maxLength = 20;
    input.placeholder = playerCount === 1 ? "You" : `Player ${index + 1}`;
    input.value = existingNames[index] || (playerCount === 1 ? "You" : `Player ${index + 1}`);

    wrapper.append(label, input);
    playerNamesElement.appendChild(wrapper);
  }
}

function createPlayers(count) {
  const names = getConfiguredPlayerNames(count);
  if (count === 1) {
    return [
      {
        id: 1,
        name: names[0] || "You",
        position: 1,
        color: playerPalette[0],
        icon: playerAnimals[0],
        isSystem: false
      },
      {
        id: 2,
        name: "System",
        position: 1,
        color: playerPalette[1],
        icon: playerAnimals[1],
        isSystem: true
      }
    ];
  }

  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: names[index],
    position: 1,
    color: playerPalette[index % playerPalette.length],
    icon: playerAnimals[index % playerAnimals.length],
    isSystem: false
  }));
}

function clearSelectedPlayerHighlight() {
  if (selectedPlayerTimer) {
    window.clearTimeout(selectedPlayerTimer);
    selectedPlayerTimer = null;
  }

  state.selectedPlayerId = null;
  state.selectedPlayerMessage = "";
  if (pawnMessageBanner) {
    pawnMessageBanner.hidden = true;
    pawnMessageBanner.textContent = "";
    pawnMessageBanner.style.background = "";
    pawnMessageBanner.style.color = "";
    pawnMessageBanner.style.borderColor = "";
    pawnMessageBanner.style.boxShadow = "";
  }
}

function clearSystemTurnTimer() {
  if (systemTurnTimer) {
    window.clearTimeout(systemTurnTimer);
    systemTurnTimer = null;
  }
}

function highlightPlayerPawn(player) {
  clearSelectedPlayerHighlight();
  state.selectedPlayerId = player.id;
  state.selectedPlayerMessage = encouragementMessages[Math.floor(Math.random() * encouragementMessages.length)];
  if (pawnMessageBanner) {
    pawnMessageBanner.textContent = `${player.name}: ${state.selectedPlayerMessage}`;
    pawnMessageBanner.style.background = `${player.color}c4`;
    pawnMessageBanner.style.color = "#ffffff";
    pawnMessageBanner.style.borderColor = `${player.color}d8`;
    pawnMessageBanner.style.boxShadow = `0 10px 18px ${player.color}33`;
    pawnMessageBanner.hidden = false;
  }
  render();

  selectedPlayerTimer = window.setTimeout(() => {
    clearSelectedPlayerHighlight();
    render();
  }, 2000);
}

function updateBoardTokens() {
  boardElement.querySelectorAll(".tokens").forEach((tokenTray) => {
    tokenTray.innerHTML = "";
    tokenTray.className = "tokens";
  });

  const playersByPosition = state.players.reduce((groups, player) => {
    if (!groups[player.position]) {
      groups[player.position] = [];
    }

    groups[player.position].push(player);
    return groups;
  }, {});

  Object.entries(playersByPosition).forEach(([position, players]) => {
    const targetCell = boardElement.querySelector(`.cell[data-cell="${position}"] .tokens`);
    if (!targetCell) {
      return;
    }

    targetCell.classList.add(`count-${players.length}`);

    players.forEach((player) => {
      if (player.id === state.movingPlayerId) {
        return;
      }

      const token = document.createElement("span");
      token.className = `token${player.id === state.selectedPlayerId ? " selected" : ""}`;
      token.style.background = player.color;
      token.textContent = player.icon;
      token.title = `${player.name} on ${player.position}`;

      targetCell.appendChild(token);
    });
  });
}

function updatePlayersList() {
  playersListElement.innerHTML = "";

  state.players.forEach((player, index) => {
    const row = document.createElement("div");
    row.className = `player-row${index === state.currentPlayerIndex && !state.gameOver ? " active" : ""}${player.id === state.selectedPlayerId ? " selected-row" : ""}`;
    row.tabIndex = 0;

    const info = document.createElement("div");
    info.className = "player-info";

    const chip = document.createElement("span");
    chip.className = "player-chip";
    chip.style.background = player.color;
    chip.textContent = player.icon;

    const name = document.createElement("p");
    name.className = "player-name";
    name.textContent = player.name;

    const textBlock = document.createElement("div");
    textBlock.className = "player-text";

    const meta = document.createElement("p");
    meta.className = "players-meta";
    meta.textContent = `Square ${player.position}`;

    textBlock.append(name, meta);
    info.append(chip, textBlock);
    row.append(info);
    row.addEventListener("click", () => highlightPlayerPawn(player));
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        highlightPlayerPawn(player);
      }
    });
    playersListElement.appendChild(row);
  });
}

function updateDiceTheme() {
  if (!state.players.length) {
    diceDisplay.style.background = "";
    diceDisplay.style.borderColor = "";
    diceDisplay.style.boxShadow = "";
    return;
  }

  const activePlayer = state.players[state.currentPlayerIndex];
  const playerColor = activePlayer.color;
  diceDisplay.style.background = `linear-gradient(135deg, ${playerColor}22, ${playerColor}55)`;
  diceDisplay.style.borderColor = `${playerColor}88`;
  diceDisplay.style.boxShadow = `inset 0 2px 8px rgba(255, 255, 255, 0.7), 0 10px 18px ${playerColor}44`;
}

function updateStatus() {
  if (!state.players.length) {
    turnDisplay.textContent = "-";
    return;
  }

  if (state.gameOver) {
    const winner = state.players[state.currentPlayerIndex];
    turnDisplay.textContent = `${winner.name} Wins`;
    return;
  }

  turnDisplay.textContent = state.players[state.currentPlayerIndex].name;
}

function setMessage(text) {
  messageDisplay.textContent = text;
}

function openMenu() {
  if (!menuModal) {
    return;
  }

  menuModal.hidden = false;
  menuModal.setAttribute("aria-hidden", "false");
}

function closeMenu() {
  if (!menuModal) {
    return;
  }

  menuModal.hidden = true;
  menuModal.setAttribute("aria-hidden", "true");
}

function openWinModal(player, roll) {
  if (!winModal || !winMessageElement) {
    return;
  }

  winMessageElement.textContent = `${player.name} rolled a ${roll} and reached square 100 to win the game!`;
  winModal.hidden = false;
  winModal.setAttribute("aria-hidden", "false");
}

function closeWinModal() {
  if (!winModal) {
    return;
  }

  winModal.hidden = true;
  winModal.setAttribute("aria-hidden", "true");
}

function nextTurn() {
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
}

function scheduleSystemTurnIfNeeded() {
  clearSystemTurnTimer();
  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!currentPlayer || !currentPlayer.isSystem || state.gameOver) {
    return;
  }

  systemTurnTimer = window.setTimeout(() => {
    systemTurnTimer = null;
    handleRoll();
  }, 850);
}

function resolveMove(player, steps) {
  const proposedPosition = player.position + steps;
  if (proposedPosition > boardSize) {
    return {
      startPosition: player.position,
      travelPosition: player.position,
      finalPosition: player.position,
      specialMove: null,
      note: `${player.name} needs an exact roll to reach 100.`
    };
  }

  let finalPosition = proposedPosition;
  let specialMove = null;
  let note = `${player.name} moved to ${finalPosition}.`;

  if (ladders[finalPosition]) {
    specialMove = { type: "ladder", from: finalPosition, to: ladders[finalPosition] };
    finalPosition = ladders[finalPosition];
    note = `${player.name} found a ladder and climbed to ${finalPosition}!`;
  } else if (snakes[finalPosition]) {
    specialMove = { type: "snake", from: finalPosition, to: snakes[finalPosition] };
    finalPosition = snakes[finalPosition];
    note = `${player.name} got bitten by a snake and slid to ${finalPosition}.`;
  }

  return {
    startPosition: player.position,
    travelPosition: proposedPosition,
    finalPosition,
    specialMove,
    note
  };
}

function animateTokenMovement(player, fromCell, toCell, durationMs) {
  return new Promise((resolve) => {
    const layer = document.createElement("div");
    layer.className = "moving-token-layer";

    const token = document.createElement("span");
    token.className = "moving-token";
    token.style.background = player.color;
    token.textContent = player.icon;
    layer.appendChild(token);
    boardElement.appendChild(layer);

    const start = getBoardPixelCenter(fromCell);
    const end = getBoardPixelCenter(toCell);
    const startTime = performance.now();

    function frame(now) {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const x = start.x + (end.x - start.x) * eased;
      const y = start.y + (end.y - start.y) * eased;
      token.style.left = `${x}px`;
      token.style.top = `${y}px`;

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        layer.remove();
        resolve();
      }
    }

    token.style.left = `${start.x}px`;
    token.style.top = `${start.y}px`;
    requestAnimationFrame(frame);
  });
}

async function animatePlayerMove(player, move) {
  if (move.travelPosition === move.startPosition) {
    return;
  }

  state.movingPlayerId = player.id;
  render();

  const stepCount = move.travelPosition - move.startPosition;
  const stepDuration = Math.max(130, Math.floor(1000 / Math.max(1, stepCount)));

  for (let position = move.startPosition + 1; position <= move.travelPosition; position += 1) {
    await animateTokenMovement(player, position - 1, position, stepDuration);
  }

  player.position = move.travelPosition;
  state.movingPlayerId = null;
  render();

  if (move.specialMove) {
    state.movingPlayerId = player.id;
    render();
    await animateTokenMovement(player, move.specialMove.from, move.specialMove.to, 700);
    player.position = move.finalPosition;
    state.movingPlayerId = null;
    render();
    return;
  }

  player.position = move.finalPosition;
  render();
}

function render() {
  updateStatus();
  updateBoardTokens();
  updatePlayersList();
  updateDiceTheme();
  if (state.players.length && !state.gameOver && !state.isRolling && !messageDisplay.textContent.trim()) {
    setMessage(`${state.players[state.currentPlayerIndex].name} starts from square 1. Click the dice to begin.`);
  }
  diceDisplay.disabled = state.gameOver || state.players.length === 0 || state.isRolling;
}

function startNewGame() {
  const playerCount = Number(playerCountElement.value);
  clearSystemTurnTimer();
  state = {
    players: createPlayers(playerCount),
    currentPlayerIndex: 0,
    gameOver: false,
    isRolling: false,
    movingPlayerId: null,
    selectedPlayerId: null,
    selectedPlayerMessage: ""
  };

  clearSelectedPlayerHighlight();
  diceDisplay.textContent = "-";
  diceDisplay.classList.remove("rolling");
  setMessage(`${state.players[0].name} starts from square 1. Click the dice to begin.`);
  closeWinModal();
  closeMenu();
  render();
}

async function handleRoll() {
  if (state.gameOver || state.players.length === 0 || state.isRolling) {
    return;
  }

  clearSystemTurnTimer();
  state.isRolling = true;
  render();

  const currentPlayer = state.players[state.currentPlayerIndex];
  setMessage(`${currentPlayer.name} is rolling the dice...`);
  diceDisplay.classList.add("rolling");
  playRollSound();

  const animationStart = Date.now();
  while (Date.now() - animationStart < rollDuration) {
    const previewRoll = Math.floor(Math.random() * 6) + 1;
    diceDisplay.textContent = diceFaces[previewRoll];
    await wait(140);
  }

  const roll = Math.floor(Math.random() * 6) + 1;
  diceDisplay.textContent = diceFaces[roll];
  diceDisplay.classList.remove("rolling");

  const move = resolveMove(currentPlayer, roll);
  await animatePlayerMove(currentPlayer, move);

  const { finalPosition, note } = move;
  if (note.includes("ladder")) {
    playLadderSound();
  } else if (note.includes("snake")) {
    playSnakeSound();
  }

  if (finalPosition === boardSize) {
    state.gameOver = true;
    state.isRolling = false;
    setMessage(`${currentPlayer.name} rolled a ${roll} and reached 100 to win the game!`);
    openWinModal(currentPlayer, roll);
    render();
    return;
  }

  const currentTurnMessage = `${currentPlayer.name} rolled a ${roll}. ${note}`;
  nextTurn();
  const nextPlayer = state.players[state.currentPlayerIndex];
  state.isRolling = false;
  setMessage(`${currentTurnMessage} ${nextPlayer.name}'s turn next.`);
  render();
  scheduleSystemTurnIfNeeded();
}

createBoard();
renderPlayerNameInputs();
applyTheme(getStoredTheme() === "dark" ? "dark" : "light");
applySoundPreference(getStoredSoundPreference());
startNewGame();

if (newGameButton) {
  newGameButton.addEventListener("click", startNewGame);
}

if (playerCountElement) {
  playerCountElement.addEventListener("change", () => {
    clearSystemTurnTimer();
    renderPlayerNameInputs();
  });
}

if (diceDisplay) {
  diceDisplay.addEventListener("click", handleRoll);
}

if (menuButton) {
  menuButton.addEventListener("click", openMenu);
}

if (themeToggleButton) {
  themeToggleButton.addEventListener("click", toggleTheme);
}

if (soundToggleButton) {
  soundToggleButton.addEventListener("click", toggleSound);
}

if (closeMenuButton) {
  closeMenuButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    closeMenu();
  });
}

if (closeWinButton) {
  closeWinButton.addEventListener("click", closeWinModal);
}

if (menuModal) {
  menuModal.addEventListener("click", (event) => {
    if (event.target === menuModal) {
      closeMenu();
    }
  });

  menuModal.setAttribute("aria-hidden", "true");
}

if (winModal) {
  winModal.addEventListener("click", (event) => {
    if (event.target === winModal) {
      closeWinModal();
    }
  });

  winModal.setAttribute("aria-hidden", "true");
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuModal && !menuModal.hidden) {
    closeMenu();
  }

  if (event.key === "Escape" && winModal && !winModal.hidden) {
    closeWinModal();
  }
});
