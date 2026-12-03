"use strict";

/* =========================================================
   DUCKRUINS: THE BELL BELOW
   Canvas game engine, five bosses, save/settings, accessibility
   ========================================================= */

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

const ui = {
  title: document.querySelector("#titleScreen"),
  story: document.querySelector("#storyScreen"),
  pause: document.querySelector("#pauseScreen"),
  settings: document.querySelector("#settingsPanel"),
  help: document.querySelector("#helpPanel"),
  gameOver: document.querySelector("#gameOverScreen"),
  ending: document.querySelector("#endingScreen"),

  play: document.querySelector("#playButton"),
  storyContinue: document.querySelector("#storyContinue"),
  resume: document.querySelector("#resumeButton"),
  quit: document.querySelector("#quitButton"),
  retry: document.querySelector("#retryButton"),
  gameOverTitle: document.querySelector("#gameOverTitleButton"),
  endingTitle: document.querySelector("#endingTitleButton"),
  eraseSave: document.querySelector("#eraseSaveButton"),
  soundToggle: document.querySelector("#soundToggle"),
  saveStatus: document.querySelector("#saveStatus"),
  continueHint: document.querySelector("#continueHint"),
  checkpointLabel: document.querySelector("#checkpointLabel"),

  storyChapter: document.querySelector("#storyChapter"),
  storyTitle: document.querySelector("#storyTitle"),
  storyText: document.querySelector("#storyText"),
  storyAside: document.querySelector("#storyAside"),

  gameOverHeading: document.querySelector("#gameOverTitle"),
  gameOverMessage: document.querySelector("#gameOverText"),
  endingHeading: document.querySelector("#endingTitle"),
  endingMessage: document.querySelector("#endingText"),

  musicSetting: document.querySelector("#musicSetting"),
  sfxSetting: document.querySelector("#sfxSetting"),
  motionSetting: document.querySelector("#motionSetting"),
  contrastSetting: document.querySelector("#contrastSetting"),
  difficultySetting: document.querySelector("#difficultySetting"),
  volumeSetting: document.querySelector("#volumeSetting"),

  touchStrike: document.querySelector("#touchStrike"),
  touchFocus: document.querySelector("#touchFocus")
};

const audio = document.querySelector("#bossMusic");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const ARENA = { x: 224, y: 300, w: 512, h: 298 };
const SAVE_KEY = "duckruins-save-v1";
const SETTINGS_KEY = "duckruins-settings-v1";

const BOSS_DATA = [
  {
    id: "mud-duck",
    name: "THE MUD DUCK",
    title: "The Soggy Sentinel",
    color: "#a5efb3",
    hp: 140,
    phases: [0.62, 0.28],
    intro: [
      "The marsh path ends at a stone door, half-eaten by moss.",
      "A duck in a crown of reeds emerges from the mud.",
      "“No one wakes the bell,” it says. Then it slips on its own foot."
    ].join("\n\n"),
    defeat: "The Mud Duck's crown drops into the mud. The old door opens with a groan.",
    attacks: ["mud-rain", "reed-fan", "bog-cross"]
  },
  {
    id: "sir-quack",
    name: "SIR QUACK",
    title: "Knight of the Sunken Gate",
    color: "#ffac7e",
    hp: 165,
    phases: [0.68, 0.31],
    intro: [
      "Beyond the marsh lies a drowned courtyard.",
      "A small knight raises a sword the size of a signpost.",
      "“I have guarded this gate for nine hundred years. I will not be late for dinner.”"
    ].join("\n\n"),
    defeat: "Sir Quack plants the sword in the ground. It is, conveniently, also the gate key.",
    attacks: ["sword-fan", "cross-sweep", "iron-rain"]
  },
  {
    id: "void-goose",
    name: "THE VOID GOOSE",
    title: "The Ruin's Last Light",
    color: "#c7a1ff",
    hp: 190,
    phases: [0.70, 0.35],
    intro: [
      "The stair descends below the roots of the world.",
      "A goose made of midnight opens its many eyes.",
      "It honks. Every torch in the ruin goes out."
    ].join("\n\n"),
    defeat: "The goose folds its wings. A tiny light appears in the dark beneath it.",
    attacks: ["void-spiral", "star-burst", "night-lanes"]
  },
  {
    id: "unmaker",
    name: "THE UNMAKER",
    title: "The Fifth-Wall Tyrant",
    color: "#ff6286",
    hp: 225,
    phases: [0.72, 0.38],
    intro: [
      "The light flickers. The arena tears at its edges.",
      "A voice comes from beyond the screen:",
      "“That is enough. You have reached the end of the story.”"
    ].join("\n\n"),
    defeat: "The Unmaker breaks into harmless pieces of light. The voice goes quiet.",
    attacks: ["glitch-ring", "red-cross", "fracture"]
  },
  {
    id: "null",
    name: "NULL / EVERYWHERE",
    title: "The Omnipresent",
    color: "#fff4d1",
    hp: 275,
    phases: [0.75, 0.43],
    intro: [
      "The arena is gone. The stars are gone.",
      "The voice is close now. It seems to come from inside your own thoughts.",
      "“Player,” it says. “Stop moving.”"
    ].join("\n\n"),
    defeat: "The last note rings out. For the first time in a thousand years, the world is quiet.",
    attacks: ["null-spiral", "null-lanes", "null-storm"]
  }
];

const CHAPTER_NAMES = [
  "ONE — THE MARSH",
  "TWO — THE SUNKEN GATE",
  "THREE — THE DARK BELOW",
  "FOUR — BEYOND THE SCREEN",
  "FIVE — THE LAST NOTE"
];

const DEFAULT_SETTINGS = {
  music: true,
  sfx: true,
  reducedMotion: false,
  highContrast: false,
  difficulty: "normal",
  volume: 45
};

let settings = loadSettings();
let saveData = loadSave();

const game = {
  scene: "title",
  bossIndex: 0,
  bossHP: 0,
  phase: 0,
  phaseBanner: 0,
  playerHP: 100,
  focusCharges: 3,
  player: {
    x: ARENA.x + ARENA.w / 2,
    y: ARENA.y + ARENA.h - 55,
    radius: 8,
    speed: 3.25,
    invulnerable: 0,
    attackCooldown: 0,
    attackAnimation: 0
  },
  bullets: [],
  particles: [],
  warnings: [],
  hazards: [],
  projectiles: [],
  keys: new Set(),
  pointerHeld: false,
  frame: 0,
  attackClock: 0,
  attackIndex: 0,
  shake: 0,
  tintFlash: 0,
  lastTime: 0,
  accumulator: 0,
  currentStoryAction: null,
  musicStarted: false,
  newPhaseQueued: false,
  runStats: {
    hitsTaken: 0,
    attacksDodged: 0,
    bossesDefeated: 0,
    timeFrames: 0
  },
  endingReturnScene: "title"
};

const FIXED_STEP = 1000 / 60;
const MAX_DELTA = 100;

function loadSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    return { ...DEFAULT_SETTINGS, ...(stored || {}) };
  } catch (_) {
    return { ...DEFAULT_SETTINGS };
  }
}

function loadSave() {
  try {
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!stored || typeof stored !== "object") {
      return { checkpoint: 0, beaten: [], hasSave: false, endingSeen: false };
    }

    return {
      checkpoint: clampInt(stored.checkpoint, 0, BOSS_DATA.length - 1),
      beaten: Array.isArray(stored.beaten)
        ? stored.beaten.filter(Number.isInteger)
        : [],
      hasSave: Boolean(stored.hasSave),
      endingSeen: Boolean(stored.endingSeen)
    };
  } catch (_) {
    return { checkpoint: 0, beaten: [], hasSave: false, endingSeen: false };
  }
}

function writeSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    ui.saveStatus.textContent = "Saved";
    window.clearTimeout(writeSave.timeout);
    writeSave.timeout = window.setTimeout(() => {
      ui.saveStatus.textContent = "Ready";
    }, 1600);
  } catch (_) {
    ui.saveStatus.textContent = "Save unavailable";
  }
}

function writeSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (_) {
    // The game remains playable when storage is disabled.
  }

  applySettings();
}

function clampInt(value, minimum, maximum) {
  const number = Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : minimum;
  return Math.max(minimum, Math.min(maximum, number));
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function currentBoss() {
  return BOSS_DATA[game.bossIndex];
}

function allScreens() {
  return [
    ui.title,
    ui.story,
    ui.pause,
    ui.settings,
    ui.help,
    ui.gameOver,
    ui.ending
  ];
}

function hideScreens() {
  for (const screen of allScreens()) screen.classList.add("hidden");
}

function showScreen(screen) {
  hideScreens();
  screen.classList.remove("hidden");
}

function setScene(sceneName) {
  game.scene = sceneName;
}

function setSaveStatus(text) {
  ui.saveStatus.textContent = text;
}

function difficultyValues() {
  switch (settings.difficulty) {
    case "story":
      return { playerDamage: 11, bulletSpeed: 0.79, spawnRate: 1.22, focus: 3 };
    case "hard":
      return { playerDamage: 19, bulletSpeed: 1.18, spawnRate: 0.84, focus: 2 };
    default:
      return { playerDamage: 15, bulletSpeed: 1, spawnRate: 1, focus: 3 };
  }
}

function syncSettingsUI() {
  ui.musicSetting.checked = settings.music;
  ui.sfxSetting.checked = settings.sfx;
  ui.motionSetting.checked = settings.reducedMotion;
  ui.contrastSetting.checked = settings.highContrast;
  ui.difficultySetting.value = settings.difficulty;
  ui.volumeSetting.value = String(settings.volume);
}

function applySettings() {
  document.body.classList.toggle("high-contrast", settings.highContrast);
  audio.volume = clamp(Number(settings.volume) / 100, 0, 1);

  if (!settings.music) {
    audio.pause();
  } else if (game.scene === "fight" && game.musicStarted) {
    startMusic();
  }

  ui.soundToggle.textContent =
    settings.music || settings.sfx ? "♫ SOUND ON" : "♫ SOUND OFF";
  ui.soundToggle.setAttribute(
    "aria-pressed",
    String(settings.music || settings.sfx)
  );

  syncSettingsUI();
}

function updateTitleHint() {
  if (saveData.hasSave) {
    const index = saveData.checkpoint;
    ui.continueHint.textContent =
      `Saved checkpoint: ${BOSS_DATA[index].title}. Your progress is safe on this device.`;
    ui.play.textContent = index > 0 ? "CONTINUE THE DESCENT" : "BEGIN THE DESCENT";
  } else {
    ui.continueHint.textContent = "";
    ui.play.textContent = "BEGIN THE DESCENT";
  }

  const defeated = new Set(saveData.beaten);
  ui.checkpointLabel.textContent =
    `GUARDIANS: ${defeated.size}/${BOSS_DATA.length}`;
}

function showTitle() {
  stopMusic();
  hideScreens();
  ui.title.classList.remove("hidden");
  setScene("title");
  clearCombat();
  updateTitleHint();
}

function clearCombat() {
  game.bullets.length = 0;
  game.particles.length = 0;
  game.warnings.length = 0;
  game.hazards.length = 0;
  game.projectiles.length = 0;
  game.attackClock = 0;
  game.attackIndex = 0;
  game.shake = 0;
  game.tintFlash = 0;
}

function beginRun() {
  const checkpoint = saveData.hasSave ? saveData.checkpoint : 0;
  startFromCheckpoint(checkpoint);
}

function startFromCheckpoint(index) {
  game.bossIndex = clampInt(index, 0, BOSS_DATA.length - 1);
  game.playerHP = 100;
  game.focusCharges = difficultyValues().focus;
  game.runStats = {
    hitsTaken: 0,
    attacksDodged: 0,
    bossesDefeated: 0,
    timeFrames: 0
  };

  saveData.hasSave = true;
  saveData.checkpoint = game.bossIndex;
  writeSave();
  showStory(game.bossIndex, false);
}

function showStory(index, victory = false) {
  game.bossIndex = clampInt(index, 0, BOSS_DATA.length - 1);
  const data = currentBoss();

  ui.storyChapter.textContent = victory
    ? "GUARDIAN DEFEATED"
    : CHAPTER_NAMES[game.bossIndex];
  ui.storyTitle.textContent = victory ? data.name : data.title;
  ui.storyText.textContent = victory ? data.defeat : data.intro;

  if (victory && game.bossIndex < BOSS_DATA.length - 1) {
    ui.storyAside.textContent =
      "The path ahead opens. You have recovered a little strength.";
    ui.storyContinue.textContent = `DESCEND TO ${BOSS_DATA[game.bossIndex + 1].name}`;
    game.currentStoryAction = "next";
  } else if (victory) {
    ui.storyAside.textContent = "";
    ui.storyContinue.textContent = "SEE WHAT REMAINS";
    game.currentStoryAction = "ending";
  } else {
    ui.storyAside.textContent = bossAside(game.bossIndex);
    ui.storyContinue.textContent = "ENTER THE ARENA";
    game.currentStoryAction = "fight";
  }

  showScreen(ui.story);
  setScene("story");
}

function bossAside(index) {
  const asides = [
    "Field note: the mud bubbles before each falling volley.",
    "Field note: the knight's blade points toward the next sweep.",
    "Field note: there is always a gap in the turning stars.",
    "Field note: the glitching ring has a visible opening.",
    "Field note: breathe, watch the pattern, then move through the gap."
  ];
  return asides[index];
}

function advanceStory() {
  const action = game.currentStoryAction;

  if (action === "fight") {
    beginFight();
  } else if (action === "next") {
    game.bossIndex++;
    game.playerHP = Math.min(100, game.playerHP + 18);
    game.focusCharges = Math.min(
      difficultyValues().focus + 1,
      game.focusCharges + 1
    );
    saveData.checkpoint = game.bossIndex;
    saveData.hasSave = true;
    writeSave();
    showStory(game.bossIndex, false);
  } else if (action === "ending") {
    showEnding();
  }
}

function beginFight() {
  const data = currentBoss();

  clearCombat();
  game.bossHP = data.hp;
  game.phase = 0;
  game.phaseBanner = 100;
  game.newPhaseQueued = false;
  game.player.x = ARENA.x + ARENA.w / 2;
  game.player.y = ARENA.y + ARENA.h - 40;
  game.player.invulnerable = 45;
  game.player.attackCooldown = 0;
  game.player.attackAnimation = 0;
  game.player.speed = settings.difficulty === "story" ? 3.55 : 3.25;
  game.musicStarted = true;

  showScreen(canvas);
  setScene("fight");
  startMusic();
  setSaveStatus("Checkpoint saved");
}

function startMusic() {
  if (!settings.music) return;
  audio.volume = clamp(Number(settings.volume) / 100, 0, 1);
  if (audio.paused) {
    audio.play().catch(() => {
      setSaveStatus("Press SOUND ON to start music");
    });
  }
}

function stopMusic() {
  audio.pause();
  game.musicStarted = false;
}

function pauseGame() {
  if (game.scene !== "fight" && game.scene !== "story") return;
  if (game.scene === "story") return;
  game.endingReturnScene = game.scene;
  showScreen(ui.pause);
  setScene("paused");
  audio.pause();
}

function resumeGame() {
  hideScreens();
  setScene("fight");
  if (settings.music && game.musicStarted) startMusic();
}

function showGameOver() {
  stopMusic();
  ui.gameOverHeading.textContent = `${currentBoss().name}: DEFEAT`;
  ui.gameOverMessage.textContent =
    `You reached ${currentBoss().title} with ${game.runStats.hitsTaken} hits taken.\n` +
    `Your checkpoint is saved. Try a different route through the pattern.`;
  showScreen(ui.gameOver);
  setScene("gameover");
}

function showEnding() {
  stopMusic();
  saveData.endingSeen = true;
  saveData.hasSave = false;
  saveData.checkpoint = 0;
  writeSave();

  const seconds = Math.floor(game.runStats.timeFrames / 60);
  const minutes = Math.floor(seconds / 60);
  const remainder = String(seconds % 60).padStart(2, "0");

  ui.endingHeading.textContent = "THE BELL FALLS SILENT";
  ui.endingMessage.textContent =
    `${currentBoss().defeat}\n\n` +
    `All five guardians defeated.\n` +
    `Journey time: ${minutes}:${remainder}\n` +
    `Hits taken: ${game.runStats.hitsTaken}\n\n` +
    "The little duck looks back once, then waddles toward the dawn.";

  showScreen(ui.ending);
  setScene("ending");
}

function recordVictory() {
  if (!saveData.beaten.includes(game.bossIndex)) {
    saveData.beaten.push(game.bossIndex);
  }

  saveData.checkpoint = Math.min(game.bossIndex + 1, BOSS_DATA.length - 1);
  saveData.hasSave = game.bossIndex < BOSS_DATA.length - 1;
  game.runStats.bossesDefeated++;
  writeSave();
  showStory(game.bossIndex, true);
}

function updateBossPhase() {
  const data = currentBoss();
  const ratio = game.bossHP / data.hp;
  let nextPhase = 0;

  if (ratio <= data.phases[0]) nextPhase = 1;
  if (ratio <= data.phases[1]) nextPhase = 2;

  if (nextPhase > game.phase) {
    game.phase = nextPhase;
    game.phaseBanner = 95;
    game.attackClock = Math.min(game.attackClock, 20);
    game.bullets = game.bullets.filter(b => b.kind !== "temporary");
    if (!settings.reducedMotion) game.shake = Math.max(game.shake, 9);
    game.tintFlash = 12;
    playSFX("phase");
  }
}

function hitBoss(damage) {
  if (game.scene !== "fight") return;
  game.bossHP = Math.max(0, game.bossHP - damage);
  game.tintFlash = settings.reducedMotion ? 0 : 4;
  updateBossPhase();

  spawnParticles(
    WIDTH / 2,
    ARENA.y - 38,
    currentBoss().color,
    settings.reducedMotion ? 5 : 12,
    2.5
  );
  playSFX("strike");

  if (game.bossHP <= 0) {
    recordVictory();
  }
}

function strike() {
  if (game.scene !== "fight") return;

  const player = game.player;
  if (player.attackCooldown > 0) return;

  player.attackCooldown = 27;
  player.attackAnimation = 12;

  const bossX = WIDTH / 2;
  const bossY = ARENA.y - 39;
  const distance = Math.hypot(player.x - bossX, player.y - bossY);

  if (distance < 225 && player.y < ARENA.y + 174) {
    const damage = settings.difficulty === "hard" ? 7 : 9;
    hitBoss(damage);
  } else {
    spawnParticles(player.x + 12, player.y, "#f4e8c4", 3, 1.4);
    playSFX("swing");
  }
}

function useFocus() {
  if (game.scene !== "fight") return;

  if (game.focusCharges <= 0) {
    setSaveStatus("No focus charges");
    playSFX("deny");
    return;
  }

  if (game.playerHP >= 100) {
    setSaveStatus("Already at full health");
    return;
  }

  game.focusCharges--;
  game.playerHP = Math.min(100, game.playerHP + 27);
  spawnParticles(game.player.x, game.player.y, "#9af2df", 24, 3);
  playSFX("heal");
  setSaveStatus(`Focused: ${game.playerHP} HP`);
}

function makeBullet(x, y, vx, vy, options = {}) {
  const difficulty = difficultyValues();
  const multiplier = difficulty.bulletSpeed;

  game.bullets.push({
    x,
    y,
    vx: vx * multiplier,
    vy: vy * multiplier,
    radius: options.radius ?? 7,
    color: options.color ?? currentBoss().color,
    shape: options.shape ?? "orb",
    damage: options.damage ?? 1,
    kind: options.kind ?? "normal",
    grazed: false,
    life: options.life ?? 600,
    rotation: options.rotation ?? 0,
    spin: options.spin ?? 0
  });
}

function aimedAngle(x, y) {
  return Math.atan2(game.player.y - y, game.player.x - x);
}

function aimedFan(x, y, count, speed, spread, color, shape = "orb") {
  const center = aimedAngle(x, y);
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * spread;
    makeBullet(
      x,
      y,
      Math.cos(center + offset) * speed,
      Math.sin(center + offset) * speed,
      { color, shape }
    );
  }
}

function radialBurst(x, y, count, speed, offset, color, gapIndex = -1, gapSize = 0) {
  const step = Math.PI * 2 / count;
  for (let i = 0; i < count; i++) {
    const distance = Math.abs(i - gapIndex);
    const circularDistance = Math.min(distance, count - distance);
    if (gapIndex >= 0 && circularDistance <= gapSize) continue;

    const angle = offset + i * step;
    makeBullet(
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      { color }
    );
  }
}

function fallingVolley(columns, safeColumn, speed, color) {
  const spacing = ARENA.w / columns;
  for (let i = 0; i < columns; i++) {
    const distance = Math.abs(i - safeColumn);
    const circularDistance = Math.min(distance, columns - distance);
    if (circularDistance <= 0) continue;

    const x = ARENA.x + spacing * (i + 0.5);
    const offset = (Math.random() - 0.5) * 14;
    makeBullet(x + offset, ARENA.y - 15, 0, speed, {
      color,
      shape: "drop",
      radius: 8
    });
  }
}

function horizontalSweep(fromLeft, y, speed, color, count = 4, spacing = 28) {
  for (let i = 0; i < count; i++) {
    makeBullet(
      fromLeft ? ARENA.x - 14 - i * spacing : ARENA.x + ARENA.w + 14 + i * spacing,
      y + i * 7,
      fromLeft ? speed : -speed,
      0,
      { color, shape: "feather", radius: 8 }
    );
  }
}

function addWarning(type, data = {}) {
  const duration = settings.reducedMotion ? 38 : 56;
  game.warnings.push({
    type,
    elapsed: 0,
    duration,
    ...data
  });
}

function addHazard(type, data = {}) {
  game.hazards.push({
    type,
    x: data.x ?? game.player.x,
    y: data.y ?? game.player.y,
    w: data.w ?? 100,
    h: data.h ?? 26,
    elapsed: 0,
    telegraph: data.telegraph ?? 48,
    active: data.active ?? 34,
    color: data.color ?? currentBoss().color,
    hit: false,
    ...data
  });
}

function spawnAttack() {
  const data = currentBoss();
  const phase = game.phase;
  const attack = data.attacks[game.attackIndex % data.attacks.length];
  game.attackIndex++;

  switch (attack) {
    case "mud-rain":
      fallingVolley(8, Math.floor(Math.random() * 8), 3.4 + phase * 0.35, "#a5efb3");
      if (phase >= 1) {
        fallingVolley(8, Math.floor(Math.random() * 8), 3.6, "#e4d076");
      }
      break;

    case "reed-fan":
      aimedFan(WIDTH / 2, ARENA.y - 38, phase === 0 ? 3 : 5, 3.7, 0.21, "#c0ffd0", "leaf");
      if (phase >= 2) aimedFan(WIDTH / 2, ARENA.y - 38, 3, 4, 0.25, "#e6c96b");
      break;

    case "bog-cross": {
      const y = ARENA.y + 70 + Math.random() * (ARENA.h - 130);
      const left = Math.random() < 0.5;
      horizontalSweep(left, y, 3.6 + phase * 0.3, "#a5efb3", 5, 32);
      if (phase >= 2) addWarning("line", { x1: ARENA.x, y1: y + 22, x2: ARENA.x + ARENA.w, y2: y + 22 });
      break;
    }

    case "sword-fan":
      aimedFan(WIDTH / 2, ARENA.y - 39, 5 + phase * 2, 3.6 + phase * 0.25, 0.14, "#ffd3a7", "sword");
      break;

    case "cross-sweep": {
      const firstY = ARENA.y + 70 + Math.random() * 90;
      addWarning("horizontal", { y: firstY });
      addHazard("horizontal", {
        y: firstY,
        telegraph: 42,
        active: 20,
        h: 24,
        color: "#ffe1b2"
      });

      if (phase >= 1) {
        const secondY = ARENA.y + 190;
        addWarning("horizontal", { y: secondY });
        addHazard("horizontal", {
          y: secondY,
          telegraph: 55,
          active: 18,
          h: 22,
          color: "#ff9e70"
        });
      }
      break;
    }

    case "iron-rain":
      fallingVolley(9, Math.floor(Math.random() * 9), 3.15 + phase * 0.4, "#ffd3a7");
      aimedFan(WIDTH / 2, ARENA.y - 39, 3, 3.6, 0.27, "#fff2d8", "sword");
      break;

    case "void-spiral": {
      const count = 13 + phase * 3;
      const speed = 2.75 + phase * 0.35;
      const offset = game.frame * (0.037 + phase * 0.007);
      const gap = Math.floor((game.frame / 34) % count);
      radialBurst(WIDTH / 2, ARENA.y - 39, count, speed, offset, "#c7a1ff", gap, phase === 0 ? 1 : 0);
      break;
    }

    case "star-burst":
      radialBurst(
        WIDTH / 2,
        ARENA.y - 39,
        phase >= 2 ? 15 : 12,
        3.2 + phase * 0.25,
        game.frame * 0.022,
        "#fff0c9",
        Math.floor((game.frame / 50) % 12),
        1
      );
      aimedFan(WIDTH / 2, ARENA.y - 39, 3, 4, 0.18, "#c7a1ff");
      break;

    case "night-lanes": {
      const gap = Math.floor(Math.random() * 7);
      fallingVolley(7, gap, 3.45 + phase * 0.3, "#d7c4ff");
      if (phase >= 1) {
        const y = ARENA.y + 70 + Math.random() * 160;
        horizontalSweep(Math.random() < 0.5, y, 3.8, "#a994e8", 4, 39);
      }
      break;
    }

    case "glitch-ring": {
      const count = 17 + phase;
      const gap = Math.floor((game.frame / 18) % count);
      radialBurst(
        WIDTH / 2,
        ARENA.y - 39,
        count,
        3.1 + phase * 0.4,
        game.frame * 0.06,
        "#ff6286",
        gap,
        phase >= 2 ? 0 : 1
      );
      break;
    }

    case "red-cross": {
      const y = ARENA.y + 75 + Math.random() * 155;
      addWarning("line", {
        x1: ARENA.x,
        x2: ARENA.x + ARENA.w,
        y1: y,
        y2: y
      });
      addHazard("horizontal", {
        y,
        telegraph: 48,
        active: 22,
        h: 20,
        color: "#ff567d"
      });
      aimedFan(WIDTH / 2, ARENA.y - 39, 3, 4.6, 0.2, "#ffd7e1");
      break;
    }

    case "fracture": {
      const count = 12;
      const gap = Math.floor(Math.random() * count);
      radialBurst(
        WIDTH / 2,
        ARENA.y - 39,
        count,
        3.5 + phase * 0.4,
        Math.random() * Math.PI,
        "#ff8ba3",
        gap,
        1
      );
      addWarning("box", { x: ARENA.x + 60, y: ARENA.y + 44, w: ARENA.w - 120, h: ARENA.h - 88 });
      break;
    }

    case "null-spiral": {
      const count = 20;
      const gap = Math.floor((game.frame / 14) % count);
      radialBurst(
        WIDTH / 2,
        ARENA.y - 39,
        count,
        3.35 + phase * 0.35,
        game.frame * 0.055,
        "#fff5d6",
        gap,
        1
      );
      break;
    }

    case "null-lanes": {
      const safe = Math.floor(Math.random() * 9);
      fallingVolley(9, safe, 3.8, "#fb7189");
      if (phase >= 1) {
        const sideSafe = Math.floor(Math.random() * 8);
        const y = ARENA.y + 50 + sideSafe * 29;
        horizontalSweep(Math.random() < 0.5, y, 4.1, "#fff2dd", 5, 29);
      }
      break;
    }

    case "null-storm":
      radialBurst(
        WIDTH / 2,
        ARENA.y - 39,
        24,
        3.55 + phase * 0.35,
        game.frame * 0.065,
        "#fff0c9",
        Math.floor((game.frame / 13) % 24),
        1
      );
      aimedFan(WIDTH / 2, ARENA.y - 39, 5, 4.55, 0.15, "#ff6689");
      if (phase >= 2 && game.attackIndex % 2 === 0) {
        horizontalSweep(Math.random() < 0.5, ARENA.y + 150, 4.2, "#bdefff", 5, 30);
      }
      break;

    default:
      aimedFan(WIDTH / 2, ARENA.y - 39, 5, 3.5, 0.18, currentBoss().color);
  }
}

function attackInterval() {
  const baseByBoss = [66, 60, 54, 48, 43];
  const base = baseByBoss[game.bossIndex] ?? 50;
  const phaseReduction = game.phase * 7;
  return Math.max(27, Math.floor((base - phaseReduction) * difficultyValues().spawnRate));
}

function spawnParticles(x, y, color, count = 10, speed = 2) {
  if (settings.reducedMotion) count = Math.ceil(count * 0.4);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * speed + 0.4;
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 18 + Math.random() * 20,
      maxLife: 38,
      size: 2 + Math.random() * 3,
      color
    });
  }
}

function playSFX(name) {
  if (!settings.sfx) return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    playSFX.context ??= new AudioContextClass();
    const context = playSFX.context;
    if (context.state === "suspended") context.resume();

    const presets = {
      strike: [330, 0.065, "square", 0.044, 620],
      swing: [190, 0.075, "triangle", 0.025, 110],
      hit: [135, 0.14, "sawtooth", 0.052, 65],
      heal: [480, 0.24, "sine", 0.04, 980],
      phase: [240, 0.42, "triangle", 0.04, 720],
      deny: [170, 0.09, "square", 0.025, 125],
      menu: [500, 0.09, "sine", 0.022, 680],
      victory: [390, 0.42, "sine", 0.035, 920]
    };

    const preset = presets[name] || presets.menu;
    const [startFrequency, duration, type, volume, endFrequency] = preset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(25, endFrequency),
      context.currentTime + duration
    );

    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  } catch (_) {
    // Audio effects are optional; gameplay never depends on audio.
  }
}

function collideCircleRect(cx, cy, radius, x, y, width, height) {
  const closestX = clamp(cx, x, x + width);
  const closestY = clamp(cy, y, y + height);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

function hitPlayer(damage = 1) {
  const player = game.player;
  if (player.invulnerable > 0 || game.scene !== "fight") return;

  const difficultyDamage = difficultyValues().playerDamage;
  const storyMultiplier = settings.difficulty === "story" ? 0.7 : 1;
  const hardMultiplier = settings.difficulty === "hard" ? 1.25 : 1;
  const amount = Math.ceil(difficultyDamage * storyMultiplier * hardMultiplier * damage);

  game.playerHP = Math.max(0, game.playerHP - amount);
  player.invulnerable = 58;
  game.runStats.hitsTaken++;
  game.tintFlash = settings.reducedMotion ? 0 : 10;
  if (!settings.reducedMotion) game.shake = 8;

  spawnParticles(player.x, player.y, "#ff7189", 12, 3.2);
  playSFX("hit");

  if (game.playerHP <= 0) showGameOver();
}

function testBulletCollision(bullet) {
  const distance = Math.hypot(game.player.x - bullet.x, game.player.y - bullet.y);
  const hitRadius = game.player.radius + bullet.radius * 0.68;

  if (distance < hitRadius) {
    hitPlayer(bullet.damage);
    return "hit";
  }

  const grazeRadius = hitRadius + 15;
  if (!bullet.grazed && distance < grazeRadius) {
    bullet.grazed = true;
    game.runStats.attacksDodged++;
    if (game.runStats.attacksDodged % 5 === 0) {
      game.focusCharges = Math.min(difficultyValues().focus + 1, game.focusCharges + 1);
      setSaveStatus("Near miss! Focus restored");
    }
    spawnParticles(game.player.x, game.player.y, "#8ae5de", 2, 1);
    return "graze";
  }

  return "";
}

function updatePlayer() {
  const player = game.player;
  let dx = 0;
  let dy = 0;
  const keys = game.keys;

  if (keys.has("ArrowLeft") || keys.has("a") || keys.has("A") || touch.left) dx--;
  if (keys.has("ArrowRight") || keys.has("d") || keys.has("D") || touch.right) dx++;
  if (keys.has("ArrowUp") || keys.has("w") || keys.has("W") || touch.up) dy--;
  if (keys.has("ArrowDown") || keys.has("s") || keys.has("S") || touch.down) dy++;

  if (dx && dy) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  player.x = clamp(
    player.x + dx * player.speed,
    ARENA.x + player.radius + 3,
    ARENA.x + ARENA.w - player.radius - 3
  );
  player.y = clamp(
    player.y + dy * player.speed,
    ARENA.y + player.radius + 3,
    ARENA.y + ARENA.h - player.radius - 3
  );

  if (player.invulnerable > 0) player.invulnerable--;
  if (player.attackCooldown > 0) player.attackCooldown--;
  if (player.attackAnimation > 0) player.attackAnimation--;
}

function updateBullets() {
  const margin = 100;

  for (let i = game.bullets.length - 1; i >= 0; i--) {
    const bullet = game.bullets[i];

    bullet.x += bullet.vx;
    bullet.y += bullet.vy;
    bullet.life--;
    bullet.rotation += bullet.spin;

    const collision = testBulletCollision(bullet);
    if (collision === "hit") {
      game.bullets.splice(i, 1);
      continue;
    }

    if (
      bullet.life <= 0 ||
      bullet.x < ARENA.x - margin ||
      bullet.x > ARENA.x + ARENA.w + margin ||
      bullet.y < ARENA.y - margin ||
      bullet.y > ARENA.y + ARENA.h + margin
    ) {
      game.bullets.splice(i, 1);
    }
  }
}

function updateWarnings() {
  for (let i = game.warnings.length - 1; i >= 0; i--) {
    const warning = game.warnings[i];
    warning.elapsed++;
    if (warning.elapsed >= warning.duration) game.warnings.splice(i, 1);
  }
}

function updateHazards() {
  for (let i = game.hazards.length - 1; i >= 0; i--) {
    const hazard = game.hazards[i];
    hazard.elapsed++;

    if (hazard.elapsed >= hazard.telegraph && hazard.elapsed < hazard.telegraph + hazard.active) {
      if (hazard.type === "horizontal") {
        const x = ARENA.x;
        const y = hazard.y - hazard.h / 2;
        if (collideCircleRect(game.player.x, game.player.y, game.player.radius, x, y, ARENA.w, hazard.h)) {
          hitPlayer();
        }
      } else if (hazard.type === "circle") {
        const distance = Math.hypot(game.player.x - hazard.x, game.player.y - hazard.y);
        if (distance < hazard.radius + game.player.radius) hitPlayer();
      }

      if (!hazard.hit) {
        hazard.hit = true;
        if (!settings.reducedMotion) game.shake = Math.max(game.shake, 3);
      }
    }

    if (hazard.elapsed >= hazard.telegraph + hazard.active) {
      game.hazards.splice(i, 1);
    }
  }
}

function updateParticles() {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.life--;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
}

function updateFight() {
  game.runStats.timeFrames++;
  updatePlayer();

  game.attackClock++;
  if (game.attackClock >= attackInterval()) {
    game.attackClock = 0;
    spawnAttack();
  }

  updateBullets();
  updateWarnings();
  updateHazards();
  updateParticles();

  if (game.phaseBanner > 0) game.phaseBanner--;
  if (game.tintFlash > 0) game.tintFlash--;
  if (game.shake > 0) game.shake *= 0.82;
}

/* ----------------------------- DRAWING ----------------------------- */

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#211a30");
  gradient.addColorStop(0.51, "#171424");
  gradient.addColorStop(1, "#0e0c14");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const bossColors = ["#2b463e", "#54382e", "#3f315c", "#54273a", "#3b3440"];
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = bossColors[game.bossIndex] || bossColors[0];
  ctx.fillRect(0, 0, WIDTH, 245);
  ctx.globalAlpha = 1;

  drawStars();
  drawRuinSilhouette();

  const vignette = ctx.createRadialGradient(
    WIDTH / 2, HEIGHT / 2, 120,
    WIDTH / 2, HEIGHT / 2, 520
  );
  vignette.addColorStop(0, "transparent");
  vignette.addColorStop(1, "#05040aaa");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawStars() {
  for (let i = 0; i < 66; i++) {
    const x = (i * 191 + 29) % WIDTH;
    const y = (i * 89 + 17) % 246;
    const bright = i % 7 === 0 && Math.floor(game.frame / 24) % 2 === 0;
    ctx.fillStyle = bright ? "#fff0bd" : "#9f91ae";
    ctx.globalAlpha = bright ? 0.85 : 0.43;
    ctx.fillRect(x, y, bright ? 3 : 2, bright ? 3 : 2);
  }
  ctx.globalAlpha = 1;
}

function drawRuinSilhouette() {
  ctx.fillStyle = "#17131f";
  const base = 264;

  for (let i = 0; i < 12; i++) {
    const x = i * 86 - 12;
    const height = 35 + ((i * 27) % 54);
    const width = 35 + ((i * 11) % 24);
    ctx.fillRect(x, base - height, width, height);
    ctx.fillRect(x - 5, base - height - 8, width + 10, 9);

    if (i % 3 === 0) {
      ctx.fillStyle = "#82768e";
      ctx.globalAlpha = 0.35;
      ctx.fillRect(x + width / 2 - 2, base - height + 14, 4, 17);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#17131f";
    }
  }

  ctx.fillStyle = "#110e18";
  ctx.fillRect(0, base, WIDTH, 52);
}

function drawArena() {
  const floor = ctx.createLinearGradient(0, ARENA.y, 0, ARENA.y + ARENA.h);
  floor.addColorStop(0, "#211a2b");
  floor.addColorStop(1, "#11101a");
  ctx.fillStyle = floor;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.clip();

  const gridColor = settings.highContrast ? "#665973" : "#403748";
  ctx.strokeStyle = gridColor;
  ctx.globalAlpha = settings.highContrast ? 0.43 : 0.27;
  ctx.lineWidth = 1;

  for (let x = ARENA.x + 32; x < ARENA.x + ARENA.w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.y);
    ctx.lineTo(x, ARENA.y + ARENA.h);
    ctx.stroke();
  }

  for (let y = ARENA.y + 30; y < ARENA.y + ARENA.h; y += 34) {
    ctx.beginPath();
    ctx.moveTo(ARENA.x, y);
    ctx.lineTo(ARENA.x + ARENA.w, y);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  for (let i = 0; i < 8; i++) {
    const x = ARENA.x + ((i * 71 + 20) % ARENA.w);
    const y = ARENA.y + ((i * 53 + 17) % ARENA.h);
    ctx.fillStyle = "#65536c";
    ctx.globalAlpha = 0.19;
    ctx.fillRect(x, y, 12, 2);
    ctx.fillRect(x + 5, y + 3, 2, 9);
  }

  ctx.restore();

  ctx.strokeStyle = settings.highContrast ? "#fff7d8" : "#d4c1ce";
  ctx.lineWidth = settings.highContrast ? 4 : 3;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
}

function drawBoss() {
  const data = currentBoss();
  const x = WIDTH / 2;
  const floating = settings.reducedMotion ? 0 : Math.sin(game.frame * 0.045) * 4;
  const y = ARENA.y - 51 + floating;
  const phase = game.phase;

  ctx.save();
  ctx.translate(x, y);

  if (!settings.reducedMotion) {
    ctx.shadowBlur = phase >= 2 ? 26 : 15;
    ctx.shadowColor = data.color;
  }

  if (game.bossIndex === 0) drawMudDuck(data, phase);
  else if (game.bossIndex === 1) drawKnight(data, phase);
  else if (game.bossIndex === 2) drawVoidGoose(data, phase);
  else if (game.bossIndex === 3) drawUnmaker(data, phase);
  else drawNull(data, phase);

  ctx.restore();
}

function drawMudDuck(data, phase) {
  ctx.fillStyle = phase >= 2 ? "#c5f4bc" : data.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 37, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-4, -23, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1e2530";
  ctx.fillRect(-13, -28, 5, 7);
  ctx.fillRect(5, -28, 5, 7);

  ctx.fillStyle = "#efa44e";
  ctx.beginPath();
  ctx.moveTo(13, -18);
  ctx.lineTo(36, -13);
  ctx.lineTo(14, -8);
  ctx.fill();

  ctx.fillStyle = "#dfbd68";
  ctx.fillRect(-24, 20, 10, 12);
  ctx.fillRect(12, 20, 10, 12);

  ctx.strokeStyle = "#b37e52";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-15, -45);
  ctx.lineTo(-8, -55);
  ctx.lineTo(0, -46);
  ctx.lineTo(9, -59);
  ctx.lineTo(17, -44);
  ctx.stroke();

  if (phase >= 1) {
    ctx.strokeStyle = "#8ce2ae";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 47, game.frame * 0.015, game.frame * 0.015 + Math.PI);
    ctx.stroke();
  }
}

function drawKnight(data, phase) {
  ctx.fillStyle = "#9a9ba7";
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(35, -12);
  ctx.lineTo(24, 29);
  ctx.lineTo(0, 40);
  ctx.lineTo(-24, 29);
  ctx.lineTo(-35, -12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e8b28a";
  ctx.beginPath();
  ctx.arc(0, -13, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#24222f";
  ctx.fillRect(-13, -18, 8, 5);
  ctx.fillRect(5, -18, 8, 5);

  ctx.fillStyle = "#c7c9d2";
  ctx.fillRect(-13, 8, 26, 27);
  ctx.fillStyle = "#8b6276";
  ctx.fillRect(-8, 12, 16, 7);

  ctx.save();
  ctx.rotate(-0.48 + Math.sin(game.frame * 0.025) * 0.05);
  ctx.fillStyle = "#d8d4ce";
  ctx.fillRect(26, -42, 8, 68);
  ctx.fillStyle = "#ad7a56";
  ctx.fillRect(21, 8, 18, 7);
  ctx.restore();

  if (phase >= 1) {
    ctx.strokeStyle = "#ffd2a8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 48, Math.PI * 0.8, Math.PI * 2.1);
    ctx.stroke();
  }
}

function drawVoidGoose(data, phase) {
  ctx.fillStyle = "#271e39";
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 29, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#413058";
  ctx.beginPath();
  ctx.ellipse(-26, -6, 22, 10, -0.35, 0, Math.PI * 2);
  ctx.ellipse(26, -6, 22, 10, 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = data.color;
  ctx.beginPath();
  ctx.ellipse(0, -20, 13, 23, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff9e4";
  ctx.beginPath();
  ctx.arc(-9, -8, phase >= 1 ? 5 : 4, 0, Math.PI * 2);
  ctx.arc(9, -8, phase >= 1 ? 5 : 4, 0, Math.PI * 2);
  ctx.arc(0, 8, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffcd79";
  ctx.beginPath();
  ctx.moveTo(-5, -1);
  ctx.lineTo(0, 11);
  ctx.lineTo(5, -1);
  ctx.fill();

  ctx.strokeStyle = "#c7a1ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 54, -1, 1.7);
  ctx.stroke();
}

function drawUnmaker(data, phase) {
  const offset = settings.reducedMotion ? 0 : Math.sin(game.frame * 0.14) * 4;
  ctx.translate(offset, 0);
  ctx.rotate(settings.reducedMotion ? 0 : Math.sin(game.frame * 0.08) * 0.08);

  ctx.fillStyle = "#5f203a";
  ctx.fillRect(-35, -35, 70, 70);
  ctx.fillStyle = data.color;
  ctx.fillRect(-27, -28, 54, 56);

  ctx.fillStyle = "#1d0d1d";
  ctx.fillRect(-17, -11, 11, 8);
  ctx.fillRect(7, -11, 11, 8);
  ctx.fillRect(-10, 10, 20, 5);

  ctx.fillStyle = "#fff";
  ctx.fillRect(-44, -43, 14, 5);
  ctx.fillRect(29, 36, 18, 5);
  ctx.fillRect(-25, 34, 9, 4);

  if (phase >= 1) {
    ctx.strokeStyle = "#ffbacb";
    ctx.lineWidth = 2;
    ctx.strokeRect(-44, -44, 88, 88);
  }
}

function drawNull(data, phase) {
  const rotation = settings.reducedMotion ? 0 : game.frame * 0.013;
  ctx.rotate(rotation);

  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI * 2 / 16;
    const inner = i % 2 ? 20 : 34;
    const outer = i % 2 ? 59 : 49;
    ctx.fillStyle = i % 2 ? "#fff6dc" : "#ff7895";
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle + 0.12) * outer, Math.sin(angle + 0.12) * outer);
    ctx.lineTo(Math.cos(angle + 0.25) * inner, Math.sin(angle + 0.25) * inner);
    ctx.fill();
  }

  ctx.fillStyle = "#100d18";
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(phase >= 2 ? "END" : "YOU", 0, 1);
  ctx.textBaseline = "alphabetic";
}

function drawDuck() {
  const player = game.player;
  if (player.invulnerable > 0 && Math.floor(player.invulnerable / 5) % 2 === 0) return;

  ctx.save();
  ctx.translate(player.x, player.y);

  if (player.attackAnimation > 0) {
    ctx.strokeStyle = "#fff7d8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + (12 - player.attackAnimation) * 3, -1.2, 1.5);
    ctx.stroke();
  }

  ctx.fillStyle = "#ffe27a";
  ctx.beginPath();
  ctx.ellipse(0, 2, 12, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff2c4";
  ctx.beginPath();
  ctx.arc(5, -7, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#19151b";
  ctx.fillRect(7, -9, 2, 2);

  ctx.fillStyle = "#ef9950";
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.lineTo(21, -1);
  ctx.lineTo(10, 2);
  ctx.fill();

  ctx.fillStyle = "#e29e49";
  ctx.fillRect(-7, 10, 5, 4);
  ctx.fillRect(5, 10, 5, 4);

  ctx.restore();
}

function drawBullet(bullet) {
  const color = settings.highContrast ? "#ffffff" : bullet.color;

  ctx.save();
  ctx.translate(bullet.x, bullet.y);
  ctx.rotate(bullet.rotation);

  if (!settings.reducedMotion) {
    ctx.shadowBlur = 9;
    ctx.shadowColor = color;
  }

  ctx.fillStyle = color;

  switch (bullet.shape) {
    case "leaf":
      ctx.beginPath();
      ctx.ellipse(0, 0, bullet.radius * 1.25, bullet.radius * 0.7, 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ecffe9";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-bullet.radius, 0);
      ctx.lineTo(bullet.radius, 0);
      ctx.stroke();
      break;

    case "drop":
      ctx.beginPath();
      ctx.moveTo(0, -bullet.radius * 1.3);
      ctx.quadraticCurveTo(bullet.radius * 1.2, 0, 0, bullet.radius);
      ctx.quadraticCurveTo(-bullet.radius * 1.2, 0, 0, -bullet.radius * 1.3);
      ctx.fill();
      break;

    case "feather":
      ctx.beginPath();
      ctx.ellipse(0, 0, bullet.radius * 1.4, bullet.radius * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff8e6";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-bullet.radius, 0);
      ctx.lineTo(bullet.radius, 0);
      ctx.stroke();
      break;

    case "sword":
      ctx.fillRect(-2, -bullet.radius - 2, 4, bullet.radius * 2 + 4);
      ctx.fillRect(-5, 1, 10, 2);
      break;

    default:
      ctx.beginPath();
      ctx.arc(0, 0, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffffaa";
      ctx.beginPath();
      ctx.arc(-bullet.radius * 0.28, -bullet.radius * 0.3, bullet.radius * 0.27, 0, Math.PI * 2);
      ctx.fill();
  }

  ctx.restore();
}

function drawWarnings() {
  for (const warning of game.warnings) {
    const remaining = 1 - warning.elapsed / warning.duration;
    const pulse = settings.reducedMotion ? 0.55 : 0.35 + Math.abs(Math.sin(game.frame * 0.17)) * 0.55;
    ctx.save();
    ctx.globalAlpha = Math.max(0.22, remaining) * pulse;
    ctx.strokeStyle = settings.highContrast ? "#fff" : "#ff8d9f";
    ctx.fillStyle = settings.highContrast ? "#fff" : "#ff8d9f";
    ctx.lineWidth = 3;

    if (warning.type === "line") {
      ctx.beginPath();
      ctx.moveTo(warning.x1, warning.y1);
      ctx.lineTo(warning.x2, warning.y2);
      ctx.stroke();
    } else if (warning.type === "horizontal") {
      ctx.fillRect(ARENA.x, warning.y - 3, ARENA.w, 6);
    } else if (warning.type === "box") {
      ctx.strokeRect(warning.x, warning.y, warning.w, warning.h);
    }

    ctx.restore();
  }
}

function drawHazards() {
  for (const hazard of game.hazards) {
    const active = hazard.elapsed >= hazard.telegraph;
    ctx.save();

    if (!active) {
      const alpha = settings.reducedMotion ? 0.3 : 0.2 + Math.abs(Math.sin(game.frame * 0.22)) * 0.55;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = hazard.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(ARENA.x, hazard.y);
      ctx.lineTo(ARENA.x + ARENA.w, hazard.y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.globalAlpha = hazard.elapsed < hazard.telegraph + 8 ? 0.77 : 0.44;
      ctx.fillStyle = hazard.color;
      ctx.fillRect(
        ARENA.x,
        hazard.y - hazard.h / 2,
        ARENA.w,
        hazard.h
      );
      ctx.fillStyle = "#fff";
      ctx.globalAlpha *= 0.45;
      ctx.fillRect(
        ARENA.x,
        hazard.y - 2,
        ARENA.w,
        4
      );
    }

    ctx.restore();
  }
}

function drawParticles() {
  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
    ctx.restore();
  }
}

function drawBar(x, y, width, height, value, maximum, color) {
  ctx.fillStyle = "#15121c";
  ctx.fillRect(x, y, width, height);

  const fillWidth = width * clamp(value / maximum, 0, 1);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, fillWidth, height);

  if (settings.highContrast) {
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
  } else {
    ctx.strokeStyle = "#d8c8d8";
    ctx.lineWidth = 1;
  }
  ctx.strokeRect(x, y, width, height);

  // Segments make health changes easier to read.
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = "#160f1a";
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    const segmentX = x + (width / 10) * i;
    ctx.beginPath();
    ctx.moveTo(segmentX, y);
    ctx.lineTo(segmentX, y + height);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawHUD() {
  const data = currentBoss();

  ctx.save();
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "left";
  ctx.fillStyle = "#fcf4e4";
  ctx.font = "bold 14px monospace";
  ctx.fillText("DUCK", 24, 28);
  drawBar(24, 36, 190, 13, game.playerHP, 100, "#ff7383");

  ctx.fillStyle = "#ded5e4";
  ctx.font = "11px monospace";
  ctx.fillText(`HP ${game.playerHP}/100`, 24, 67);

  ctx.fillStyle = "#8ae5de";
  ctx.fillText(`FOCUS ${"◆".repeat(game.focusCharges)}${"◇".repeat(Math.max(0, 3 - game.focusCharges))}`, 24, 85);

  ctx.textAlign = "right";
  ctx.fillStyle = "#fcf4e4";
  ctx.font = "bold 14px monospace";
  ctx.fillText(data.name, WIDTH - 24, 28);
  drawBar(WIDTH - 214, 36, 190, 13, game.bossHP, data.hp, data.color);

  ctx.fillStyle = "#bcb1c4";
  ctx.font = "10px monospace";
  ctx.fillText(
    `PHASE ${game.phase + 1} / 3`,
    WIDTH - 24,
    67
  );

  if (game.phaseBanner > 0 && game.scene === "fight") {
    ctx.globalAlpha = clamp(game.phaseBanner / 22, 0, 1);
    ctx.textAlign = "center";
    ctx.fillStyle = data.color;
    ctx.font = "bold 19px monospace";
    const label = game.phase === 0 ? "THE GUARDIAN stirs" : `PHASE ${game.phase + 1}`;
    ctx.fillText(label.toUpperCase(), WIDTH / 2, 265);
  }

  if (game.scene === "fight" && game.frame % 900 < 210) {
    ctx.textAlign = "center";
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = "#fff3d4";
    ctx.font = "10px monospace";
    ctx.fillText("DODGE  ·  FIND YOUR OPENING  ·  STRIKE", WIDTH / 2, HEIGHT - 16);
  }

  ctx.restore();
}

function drawScene() {
  ctx.save();

  if (game.scene === "fight" && !settings.reducedMotion && game.shake > 0.5) {
    ctx.translate(
      (Math.random() - 0.5) * game.shake,
      (Math.random() - 0.5) * game.shake
    );
  }

  drawBackground();

  if (game.bossIndex === 4 && game.scene === "fight" && !settings.reducedMotion) {
    if (Math.floor(game.frame / 8) % 11 === 0) {
      ctx.fillStyle = "rgb(255 70 120 / 8%)";
      ctx.fillRect(0, (game.frame * 13) % HEIGHT, WIDTH, 4);
    }
  }

  drawArena();
  drawWarnings();
  drawHazards();
  drawBoss();

  for (const bullet of game.bullets) drawBullet(bullet);
  drawParticles();
  drawDuck();
  drawHUD();

  if (game.tintFlash > 0 && !settings.reducedMotion) {
    ctx.fillStyle = `rgba(255,255,255,${game.tintFlash * 0.025})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  ctx.restore();
}

/* -------------------------- INPUT & UI -------------------------- */

const touch = {
  up: false,
  down: false,
  left: false,
  right: false
};

function normalizeKey(event) {
  if (event.key === " ") return "Space";
  return event.key;
}

function onKeyDown(event) {
  const key = normalizeKey(event);

  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(key)) {
    event.preventDefault();
  }

  game.keys.add(key);

  if (event.repeat) return;

  if (key === "Escape") {
    if (game.scene === "paused") resumeGame();
    else if (game.scene === "fight") pauseGame();
    else if (!ui.settings.classList.contains("hidden")) closePanel("settingsPanel");
    else if (!ui.help.classList.contains("hidden")) closePanel("helpPanel");
    return;
  }

  if (key === "Enter") {
    if (game.scene === "title") beginRun();
    else if (game.scene === "story") advanceStory();
    else if (game.scene === "paused") resumeGame();
    return;
  }

  if (key === "Space") strike();
  if (key.toLowerCase() === "x") useFocus();
}

function onKeyUp(event) {
  game.keys.delete(normalizeKey(event));
}

function pointerCoordinates(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (WIDTH / rect.width),
    y: (event.clientY - rect.top) * (HEIGHT / rect.height)
  };
}

function onCanvasPointerDown(event) {
  if (game.scene !== "fight") return;
  const point = pointerCoordinates(event);
  game.pointerHeld = true;
  game.player.targetX = clamp(point.x, ARENA.x + 10, ARENA.x + ARENA.w - 10);
  game.player.targetY = clamp(point.y, ARENA.y + 10, ARENA.y + ARENA.h - 10);
}

function onCanvasPointerMove(event) {
  if (!game.pointerHeld || game.scene !== "fight") return;
  const point = pointerCoordinates(event);
  game.player.targetX = clamp(point.x, ARENA.x + 10, ARENA.x + ARENA.w - 10);
  game.player.targetY = clamp(point.y, ARENA.y + 10, ARENA.y + ARENA.h - 10);
}

function onCanvasPointerUp() {
  game.pointerHeld = false;
}

function bindTouchButton(button, direction) {
  if (!button) return;

  const start = event => {
    event.preventDefault();
    touch[direction] = true;
  };
  const stop = event => {
    event.preventDefault();
    touch[direction] = false;
  };

  button.addEventListener("pointerdown", start);
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointercancel", stop);
  button.addEventListener("pointerleave", stop);
}

function updateTouchButtons() {
  for (const button of document.querySelectorAll("[data-move]")) {
    bindTouchButton(button, button.dataset.move);
  }

  ui.touchStrike.addEventListener("pointerdown", event => {
    event.preventDefault();
    strike();
  });

  ui.touchFocus.addEventListener("pointerdown", event => {
    event.preventDefault();
    useFocus();
  });
}

function openPanel(panelName) {
  if (game.scene === "fight") pauseGame();
  const panel = panelName === "settingsPanel" ? ui.settings : ui.help;
  panel.classList.remove("hidden");
  playSFX("menu");
}

function closePanel(panelName) {
  const panel = panelName === "settingsPanel" ? ui.settings : ui.help;
  panel.classList.add("hidden");

  if (game.scene === "paused") {
    ui.pause.classList.remove("hidden");
  } else if (game.scene === "title") {
    ui.title.classList.remove("hidden");
  }
}

function bindEvents() {
  window.addEventListener("keydown", onKeyDown, { passive: false });
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", () => {
    game.keys.clear();
    game.pointerHeld = false;
    for (const direction of Object.keys(touch)) touch[direction] = false;
    if (game.scene === "fight") pauseGame();
  });

  canvas.addEventListener("pointerdown", onCanvasPointerDown);
  canvas.addEventListener("pointermove", onCanvasPointerMove);
  window.addEventListener("pointerup", onCanvasPointerUp);

  ui.play.addEventListener("click", () => {
    playSFX("menu");
    beginRun();
  });

  ui.storyContinue.addEventListener("click", advanceStory);
  ui.resume.addEventListener("click", resumeGame);
  ui.quit.addEventListener("click", showTitle);
  ui.retry.addEventListener("click", () => startFromCheckpoint(game.bossIndex));
  ui.gameOverTitle.addEventListener("click", showTitle);
  ui.endingTitle.addEventListener("click", showTitle);

  ui.soundToggle.addEventListener("click", () => {
    settings.music = !settings.music;
    settings.sfx = settings.music;
    writeSettings();
    if (settings.music && game.scene === "fight") startMusic();
    else if (!settings.music) audio.pause();
    playSFX("menu");
  });

  ui.eraseSave.addEventListener("click", () => {
    const accepted = window.confirm("Erase your checkpoint and boss records?");
    if (!accepted) return;

    saveData = {
      checkpoint: 0,
      beaten: [],
      hasSave: false,
      endingSeen: false
    };

    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (_) {}
    writeSave();
    updateTitleHint();
  });

  for (const button of document.querySelectorAll("[data-open-panel]")) {
    button.addEventListener("click", () => openPanel(button.dataset.openPanel));
  }

  for (const button of document.querySelectorAll("[data-close-panel]")) {
    button.addEventListener("click", () => closePanel(button.dataset.closePanel));
  }

  ui.musicSetting.addEventListener("change", () => {
    settings.music = ui.musicSetting.checked;
    writeSettings();
  });

  ui.sfxSetting.addEventListener("change", () => {
    settings.sfx = ui.sfxSetting.checked;
    writeSettings();
  });

  ui.motionSetting.addEventListener("change", () => {
    settings.reducedMotion = ui.motionSetting.checked;
    writeSettings();
  });

  ui.contrastSetting.addEventListener("change", () => {
    settings.highContrast = ui.contrastSetting.checked;
    writeSettings();
  });

  ui.difficultySetting.addEventListener("change", () => {
    settings.difficulty = ui.difficultySetting.value;
    writeSettings();
  });

  ui.volumeSetting.addEventListener("input", () => {
    settings.volume = Number(ui.volumeSetting.value);
    audio.volume = settings.volume / 100;
    writeSettings();
  });

  updateTouchButtons();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.scene === "fight") pauseGame();
  });
}

/* ----------------------------- LOOP ----------------------------- */

function update() {
  if (game.scene === "fight") updateFight();
  else updateParticles();

  game.frame++;
}

function render() {
  drawScene();
}

function loop(timestamp) {
  if (!game.lastTime) game.lastTime = timestamp;

  const delta = Math.min(timestamp - game.lastTime, MAX_DELTA);
  game.lastTime = timestamp;
  game.accumulator += delta;

  while (game.accumulator >= FIXED_STEP) {
    update();
    game.accumulator -= FIXED_STEP;
  }

  render();
  window.requestAnimationFrame(loop);
}

/* ----------------------------- START ----------------------------- */

function init() {
  bindEvents();
  syncSettingsUI();
  applySettings();
  updateTitleHint();
  setScene("title");
  showScreen(ui.title);
  window.requestAnimationFrame(loop);
}

init();
