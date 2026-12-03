"use strict";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const storyBox = document.querySelector("#story");
const endBox = document.querySelector("#end");
const statusText = document.querySelector("#status");
const music = document.querySelector("#bossMusic");

const W = canvas.width;
const H = canvas.height;
const arena = { x: 205, y: 260, w: 390, h: 245 };

const bosses = [
  {
    name: "MUD DUCK", title: "The Soggy Sentinel", color: "#90e6a4",
    hp: 112, pattern: 0,
    intro: "A duck guards a door beneath the marsh.\nIt honks once. The floor starts shaking.",
    defeat: "The Mud Duck waddles aside. “The bell below is louder than I remember.”"
  },
  {
    name: "SIR QUACK", title: "Knight of the Sunken Gate", color: "#ff9866",
    hp: 138, pattern: 1,
    intro: "A rusted gate swings open. A tiny knight blocks the way.\nIts blade is much larger than it is.",
    defeat: "Sir Quack lowers the sword. “You have earned the right to be extremely tired.”"
  },
  {
    name: "THE VOID GOOSE", title: "The Ruin's Last Light", color: "#c69aff",
    hp: 168, pattern: 2,
    intro: "Down where the old bell sleeps, something huge unfolds its wings.\nIt looks deeply disappointed in you.",
    defeat: "The Void Goose closes its eyes. The ruins finally fall silent."
  },
  {
    name: "THE UNMAKER", title: "The Fifth-Wall Tyrant", color: "#ff486f",
    hp: 220, pattern: 3,
    intro: "The game window shudders. A voice comes from beyond the screen:\n\n“Cute little duck. You thought the story ended at three?”",
    defeat: "The Unmaker's voice splinters across the screen: “You are not supposed to be able to win.”"
  },
  {
    name: "NULL / EVERYWHERE", title: "The Omnipresent", color: "#ffffff",
    hp: 280, pattern: 4,
    intro: "There is no arena now. No sky. No safe corner.\nThe thing that made the rules has noticed you.\n\n“Player,” it says. “Stop moving.”",
    defeat: "The fifth wall breaks. Beyond it: silence, and one very small duck."
  }
];

const player = { x: 400, y: 455, r: 7, speed: 3.05 };

let bossIndex = 0;
let bossHP = bosses[0].hp;
let playerHP = 100;
let heals = 3;
let scene = "story";
let frame = 0;
let waveTimer = 0;
let hitCooldown = 0;
let attackCooldown = 0;
let attackFlash = 0;
let bullets = [];
let particles = [];
let keys = {};
let soundOn = true;
let audioContext = null;
let shake = 0;

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const boss = () => bosses[bossIndex];

function setStory(chapter, title, text, button = "Enter the arena") {
  document.querySelector("#chapter").textContent = chapter;
  document.querySelector("#storyTitle").textContent = title;
  document.querySelector("#storyText").textContent = text;
  document.querySelector("#continue").textContent = button;
  storyBox.classList.remove("hidden");
  endBox.classList.add("hidden");
  scene = chapter === "GUARDIAN DEFEATED" ? "between" : "story";
}

function startFight() {
  storyBox.classList.add("hidden");
  endBox.classList.add("hidden");
  scene = "fight";
  bossHP = boss().hp;
  bullets = [];
  waveTimer = 0;
  player.x = 400;
  player.y = 455;

  if (soundOn) {
    music.play().catch(() => {
      statusText.textContent = "Music couldn't play. Check assets/bossmusic.mp4.";
    });
  }
}

function continueStory() {
  if (scene === "between") {
    bossIndex++;
    const chapterNames = ["ONE", "TWO", "THREE", "FOUR", "FIVE"];
    setStory(
      `CHAPTER ${chapterNames[bossIndex]}`,
      boss().title,
      boss().intro
    );
  } else if (scene === "story") {
    startFight();
  }
}

function defeatedBoss() {
  bullets = [];

  if (bossIndex === bosses.length - 1) {
    scene = "won";
    music.pause();
    document.querySelector("#endTitle").textContent = "YOU BROKE THE FIFTH WALL";
    document.querySelector("#endText").textContent =
      `${boss().defeat}\n\nAll five bosses defeated. DuckRuins remembers.`;
    endBox.classList.remove("hidden");
    return;
  }

  setStory(
    "GUARDIAN DEFEATED",
    boss().name,
    boss().defeat,
    `Continue to ${bosses[bossIndex + 1].name}`
  );
}

function addBullet(x, y, vx, vy, color = boss().color, radius = 7) {
  bullets.push({ x, y, vx, vy, color, r: radius });
}

function aimedFan(count, speed, spread, color = boss().color) {
  const angle = Math.atan2(player.y - 292, player.x - 400);

  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * spread;
    addBullet(
      400, 292,
      Math.cos(angle + offset) * speed,
      Math.sin(angle + offset) * speed,
      color, 7
    );
  }
}

function spawnWave() {
  const cx = 400;
  const cy = 292;
  const b = boss();

  if (b.pattern === 0) {
    for (let i = 0; i < 6; i++) {
      if (Math.random() < 0.22) continue;
      const x = arena.x + 20 + i * 70 + (Math.floor(frame / 600) % 2 ? 30 : 0);
      addBullet(x, arena.y - 8, 0, 3.3 + Math.random() * 0.45, b.color, 8);
    }
  } else if (b.pattern === 1) {
    aimedFan(3, 3.8, 0.22);
    if (Math.random() < 0.4) {
      addBullet(
        arena.x - 8,
        arena.y + 40 + Math.random() * 150,
        3.5, 0, "#fff0c9", 6
      );
    }
  } else if (b.pattern === 2) {
    for (let i = 0; i < 12; i++) {
      const angle = frame * 0.035 + i * Math.PI * 2 / 12;
      addBullet(cx, cy, Math.cos(angle) * 3.1, Math.sin(angle) * 3.1, b.color, 7);
    }
    if (Math.random() < 0.5) aimedFan(1, 4.2, 0, "#fff");
  } else if (b.pattern === 3) {
    // Rotating ring with a narrow gap and additional aimed volleys.
    const count = 16;
    const gap = Math.floor(frame / 45) % count;

    for (let i = 0; i < count; i++) {
      if (i === gap) continue;
      const angle = frame * 0.055 + i * Math.PI * 2 / count;
      addBullet(cx, cy, Math.cos(angle) * 3.5, Math.sin(angle) * 3.5, b.color, 7);
    }
    if (Math.random() < 0.72) aimedFan(3, 4.3, 0.18, "#ffcf66");
  } else {
    // Dense rotating rings and attacks aimed at the player's position.
    const count = 15;
    const gap = Math.floor(frame / 32) % count;

    for (let i = 0; i < count; i++) {
      if (i === gap) continue;
      const angle = frame * 0.045 + i * Math.PI * 2 / count;
      const color = i % 3 === 0 ? "#ff597e" : "#f5f2ff";
      addBullet(cx, cy, Math.cos(angle) * 3.65, Math.sin(angle) * 3.65, color, 7);
    }

    aimedFan(5, 4.5, 0.15, "#ff597e");

    // Horizontal sweeps approach from alternating sides.
    if (Math.random() < 0.45) {
      const fromLeft = Math.random() < 0.5;
      const x = fromLeft ? arena.x - 10 : arena.x + arena.w + 10;
      const y = arena.y + 25 + Math.random() * (arena.h - 50);
      addBullet(x, y, fromLeft ? 4.0 : -4.0, 0, "#ffd466", 8);
    }
  }
}

function sound(frequency, duration, type) {
  if (!soundOn) return;

  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (_) {
    // Sound effects are optional.
  }
}

function damagePlayer() {
  if (hitCooldown > 0 || scene !== "fight") return;

  playerHP = Math.max(0, playerHP - 17);
  hitCooldown = 42;
  shake = 8;
  sound(145, 0.09, "square");
  statusText.textContent = "Hit! Keep moving.";

  if (playerHP === 0) {
    scene = "dead";
    music.pause();
    document.querySelector("#endTitle").textContent = "QUACK. YOU FELL.";
    document.querySelector("#endText").textContent =
      "The ruins reset the fight. Your knowledge is the only thing you keep.";
    endBox.classList.remove("hidden");
  }
}

function strike() {
  if (scene !== "fight" || attackCooldown > 0) return;

  attackCooldown = 25;
  attackFlash = 9;
  sound(440, 0.055, "triangle");

  // You must stay in the upper part of the arena to hit the boss.
  if (player.y < arena.y + 155) {
    bossHP = Math.max(0, bossHP - 8);

    for (let i = 0; i < 7; i++) {
      particles.push({
        x: 400,
        y: 194,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: 22,
        color: boss().color
      });
    }

    if (bossHP === 0) defeatedBoss();
  } else {
    statusText.textContent = "Too far away. Move up to strike!";
  }
}

function focus() {
  if (scene !== "fight") return;

  if (heals <= 0) {
    statusText.textContent = "No focus charges left.";
    return;
  }
  if (playerHP >= 100) {
    statusText.textContent = "Save that focus charge for later.";
    return;
  }

  heals--;
  playerHP = Math.min(100, playerHP + 24);
  statusText.textContent = `Focused: +24 HP. Charges left: ${heals}`;
  sound(680, 0.12, "sine");
}

function drawBar(x, y, width, height, value, max, color) {
  ctx.fillStyle = "#302f3c";
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * clamp(value / max, 0, 1), height);
  ctx.strokeStyle = "#ddd";
  ctx.strokeRect(x, y, width, height);
}

function drawBoss() {
  const b = boss();
  const x = 400;
  const y = 190 + Math.sin(frame * 0.055) * 4;

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = b.color;

  if (b.pattern === 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 31, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#172a1b";
    ctx.fillRect(-15, -7, 5, 6);
    ctx.fillRect(8, -7, 5, 6);

    ctx.fillStyle = "#ffc65f";
    ctx.beginPath();
    ctx.moveTo(18, 1);
    ctx.lineTo(36, 6);
    ctx.lineTo(18, 11);
    ctx.fill();

    ctx.fillStyle = "#d69e39";
    ctx.fillRect(-18, 19, 8, 12);
    ctx.fillRect(10, 19, 8, 12);
  } else if (b.pattern === 1) {
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(31, 0);
    ctx.lineTo(0, 31);
    ctx.lineTo(-31, 0);
    ctx.fill();

    ctx.fillStyle = "#341a16";
    ctx.fillRect(-13, -5, 7, 5);
    ctx.fillRect(7, -5, 7, 5);

    ctx.strokeStyle = "#ffe5bd";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(26, -9);
    ctx.lineTo(45, -39);
    ctx.stroke();
  } else if (b.pattern === 2) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#372548";
    ctx.beginPath();
    ctx.arc(-11, -3, 5, 0, Math.PI * 2);
    ctx.arc(11, -3, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e5d6ff";
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(41, 7);
    ctx.lineTo(18, 12);
    ctx.fill();
  } else if (b.pattern === 3) {
    // Glitching geometric boss.
    ctx.rotate(Math.sin(frame * 0.1) * 0.2);
    ctx.fillRect(-28, -28, 56, 56);
    ctx.fillStyle = "#180a18";
    ctx.fillRect(-16, -8, 9, 6);
    ctx.fillRect(7, -8, 9, 6);
    ctx.fillStyle = "#ffecf0";
    ctx.fillRect(-7, 9, 14, 4);
    ctx.fillStyle = "#fff";
    ctx.fillRect(-38, -38, 12, 5);
    ctx.fillRect(26, 31, 15, 5);
  } else {
    // The final boss visibly breaks its normal shape.
    ctx.rotate(frame * 0.025);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const inner = i % 2 ? 22 : 46;
      const outer = i % 2 ? 45 : 26;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle + 0.18) * 70, Math.sin(angle + 0.18) * 70);
      ctx.lineTo(Math.cos(angle + 0.38) * outer, Math.sin(angle + 0.38) * outer);
      ctx.fill();
    }

    ctx.fillStyle = "#080910";
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("YOU", 0, 4);
  }

  ctx.restore();
}

function drawDuck() {
  ctx.save();
  ctx.translate(player.x, player.y);

  ctx.fillStyle = "#ffe173";
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(4, -7, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#16131a";
  ctx.fillRect(5, -9, 2, 2);

  ctx.fillStyle = "#ff9e48";
  ctx.beginPath();
  ctx.moveTo(8, -5);
  ctx.lineTo(16, -3);
  ctx.lineTo(8, -1);
  ctx.fill();

  ctx.restore();
}

function draw() {
  ctx.save();

  if (shake > 0 && scene === "fight") {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  ctx.fillStyle = "#090a12";
  ctx.fillRect(0, 0, W, H);

  // Fifth boss distorts the background.
  if (bossIndex >= 3 && scene === "fight" && frame % 6 < 3) {
    ctx.fillStyle = "rgba(255, 35, 95, 0.08)";
    ctx.fillRect(Math.random() * W, 0, 3, H);
  }

  for (let i = 0; i < 50; i++) {
    ctx.fillStyle = i % 4 ? "#252638" : "#45445b";
    ctx.fillRect((i * 167 + 32) % W, (i * 97 + 19) % H, 2, 2);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#f5f1e9";
  ctx.font = "bold 19px monospace";
  ctx.fillText(boss().name, 400, 30);
  drawBar(215, 42, 370, 11, bossHP, boss().hp, boss().color);

  ctx.textAlign = "left";
  ctx.font = "14px monospace";
  ctx.fillStyle = "#fff";
  ctx.fillText("YOU", 28, 37);
  drawBar(28, 44, 145, 11, playerHP, 100, "#ff5364");
  ctx.fillText(`HP ${playerHP}/100`, 28, 77);
  ctx.fillStyle = "#ffd466";
  ctx.fillText(`FOCUS × ${heals}`, 28, 98);

  ctx.strokeStyle = "#f4f0e8";
  ctx.lineWidth = 3;
  ctx.strokeRect(arena.x, arena.y, arena.w, arena.h);

  drawBoss();

  for (const bullet of bullets) {
    ctx.fillStyle = bullet.color;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff90";
    ctx.fillRect(bullet.x - 2, bullet.y - 2, 3, 3);
  }

  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / 22);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, 4, 4);
  }
  ctx.globalAlpha = 1;

  if (hitCooldown % 8 < 4) drawDuck();

  if (attackFlash > 0) {
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 22 + (9 - attackFlash) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function update() {
  frame++;

  if (hitCooldown > 0) hitCooldown--;
  if (attackCooldown > 0) attackCooldown--;
  if (attackFlash > 0) attackFlash--;
  if (shake > 0) shake *= 0.82;

  if (scene === "fight") {
    let dx = 0;
    let dy = 0;

    if (keys.ArrowLeft || keys.a) dx--;
    if (keys.ArrowRight || keys.d) dx++;
    if (keys.ArrowUp || keys.w) dy--;
    if (keys.ArrowDown || keys.s) dy++;

    if (dx && dy) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }

    player.x = clamp(player.x + dx * player.speed, arena.x + 12, arena.x + arena.w - 12);
    player.y = clamp(player.y + dy * player.speed, arena.y + 12, arena.y + arena.h - 12);

    waveTimer++;
    const interval = Math.max(29, 65 - bossIndex * 8);
    if (waveTimer >= interval) {
      waveTimer = 0;
      spawnWave();
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const bullet = bullets[i];
      bullet.x += bullet.vx;
      bullet.y += bullet.vy;

      if (Math.hypot(player.x - bullet.x, player.y - bullet.y) < player.r + bullet.r - 2) {
        damagePlayer();
        bullets.splice(i, 1);
        continue;
      }

      if (
        bullet.x < arena.x - 35 ||
        bullet.x > arena.x + arena.w + 35 ||
        bullet.y < arena.y - 35 ||
        bullet.y > arena.y + arena.h + 35
      ) {
        bullets.splice(i, 1);
      }
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.life--;
    if (particle.life <= 0) particles.splice(i, 1);
  }

  draw();
  requestAnimationFrame(update);
}

function resetGame() {
  bossIndex = 0;
  playerHP = 100;
  heals = 3;
  bullets = [];
  particles = [];
  statusText.textContent = "";
  music.pause();
  music.currentTime = 0;
  setStory("CHAPTER ONE", bosses[0].title, bosses[0].intro);
}

document.addEventListener("keydown", event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
    event.preventDefault();
  }

  keys[key] = true;
  if (event.repeat) return;

  if (key === " " || key === "Spacebar") strike();
  if (key === "x") focus();
  if (key === "Enter" && (scene === "story" || scene === "between")) continueStory();
});

document.addEventListener("keyup", event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys[key] = false;
});

document.querySelector("#continue").addEventListener("click", continueStory);
document.querySelector("#restart").addEventListener("click", resetGame);

document.querySelector("#soundButton").addEventListener("click", event => {
  soundOn = !soundOn;
  event.currentTarget.textContent = `Sound: ${soundOn ? "On" : "Off"}`;

  if (!soundOn) {
    music.pause();
  } else if (scene === "fight") {
    music.play().catch(() => {});
  }
});

resetGame();
update();
