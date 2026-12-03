const c = document.getElementById("c");
const ctx = c.getContext("2d");
const ui = document.getElementById("ui");

// Game state
let px = 100, py = 500, pvx = 0, pvy = 0, ph = 100, pm = 50;
let enemies = [];
let projectiles = [];
let boss = {x:400,y:100,w:80,h:120,hp:300,phase:0,attack:0};
let keys = {};
let score = 0;
let gameOver = false;

// Player
function drawPlayer() {
    ctx.fillStyle = "#00f";
    ctx.fillRect(px, py, 30, 50);
    ctx.fillStyle = "#f00";
    ctx.fillRect(px, py-10, 30*(ph/100), 5);
}

// Enemies
function spawnEnemy() {
    enemies.push({x:800,y:550,w:30,h:30,col:"#f00"});
}

// Boss attacks
function bossAttack() {
    if (boss.attack <= 0) {
        boss.attack = 60;
        if (boss.phase === 0) {
            projectiles.push({x:boss.x+40,y:boss.y+60,w:10,h:10,col:"#0ff",vx:-5});
            projectiles.push({x:boss.x+40,y:boss.y+60,w:10,h:10,col:"#0ff",vx:5});
        }
    }
    boss.attack--;
}

// Collision
function collide(a,b) {
    return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
}

// Game loop
function gameLoop() {
    if (gameOver) return;

    // Clear
    ctx.fillStyle = "#000";
    ctx.fillRect(0,0,800,600);

    // Player movement
    if (keys["ArrowLeft"] || keys["a"]) px -= 5;
    if (keys["ArrowRight"] || keys["d"]) px += 5;
    if ((keys["ArrowUp"] || keys[" "]) && py >= 550) pvy = -12;
    pvy += 0.5;
    py += pvy;
    if (py > 550) { py = 550; pvy = 0; }

    // Spawn enemies
    if (Math.random() < 0.01) spawnEnemy();

    // Update enemies
    enemies = enemies.filter(e => {
        e.x -= 3;
        ctx.fillStyle = e.col;
        ctx.fillRect(e.x, e.y, e.w, e.h);
        if (collide({x:px,y:py,w:30,h:50}, e)) {
            ph -= 10;
            if (ph <= 0) gameOver = true;
            return false;
        }
        return e.x > -30;
    });

    // Update projectiles
    projectiles = projectiles.filter(p => {
        p.x += p.vx;
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        if (collide({x:px,y:py,w:30,h:50}, p)) {
            ph -= 5;
            if (ph <= 0) gameOver = true;
            return false;
        }
        return p.x > -10 && p.x < 800;
    });

    // Boss
    bossAttack();
    ctx.fillStyle = "#80f";
    ctx.fillRect(boss.x, boss.y, boss.w, boss.h);
    ctx.fillStyle = "#f00";
    ctx.fillRect(boss.x, boss.y-20, boss.w, 10);
    ctx.fillStyle = "#0f0";
    ctx.fillRect(boss.x, boss.y-20, boss.w*(boss.hp/300), 10);

    // Player
    drawPlayer();

    // UI
    ui.textContent = `❤️${ph} 🔮${pm}`;

    requestAnimationFrame(gameLoop);
}

// Input
document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

// Start
gameLoop();
