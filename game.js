// Game Canvas Setup
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const healthDisplay = document.getElementById("health");
const scoreDisplay = document.getElementById("score");

// Game State
let gameState = "playing"; // "playing", "gameover", "win"
let score = 0;
let health = 100;

// Player
const player = {
    x: 50,
    y: 500,
    width: 30,
    height: 50,
    speed: 5,
    velY: 0,
    jumping: false,
    color: "#00f",
    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    },
    update() {
        // Movement
        if (keys["ArrowLeft"] || keys["a"]) this.x -= this.speed;
        if (keys["ArrowRight"] || keys["d"]) this.x += this.speed;

        // Jump
        if ((keys["ArrowUp"] || keys["w"] || keys[" "]) && !this.jumping) {
            this.velY = -12;
            this.jumping = true;
        }

        // Gravity
        this.velY += 0.5;
        this.y += this.velY;

        // Ground collision
        if (this.y + this.height > canvas.height - 50) {
            this.y = canvas.height - 50 - this.height;
            this.velY = 0;
            this.jumping = false;
        }

        // Keep in bounds
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;
    }
};

// Enemies
const enemies = [];
function spawnEnemy() {
    enemies.push({
        x: canvas.width,
        y: canvas.height - 50 - 30,
        width: 30,
        height: 30,
        speed: 3,
        color: "#f00",
        update() {
            this.x -= this.speed;
            if (this.x < -this.width) enemies.shift();
        },
        draw() {
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.width, this.height);
        }
    });
}

// Boss (Sans)
const boss = {
    x: canvas.width / 2,
    y: 100,
    width: 80,
    height: 100,
    health: 200,
    attackCooldown: 0,
    color: "#80f",
    update() {
        if (this.attackCooldown > 0) this.attackCooldown--;

        // Random attacks
        if (this.attackCooldown === 0 && Math.random() < 0.02) {
            this.attackCooldown = 60;
            // Spawn projectiles
            projectiles.push({
                x: this.x + this.width / 2,
                y: this.y + this.height,
                width: 10,
                height: 10,
                speed: 5,
                color: "#0ff"
            });
        }
    },
    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        // Health bar
        ctx.fillStyle = "#f00";
        ctx.fillRect(this.x, this.y - 20, this.width, 10);
        ctx.fillStyle = "#0f0";
        ctx.fillRect(this.x, this.y - 20, (this.health / 200) * this.width, 10);
    }
};

// Projectiles
const projectiles = [];
function updateProjectiles() {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        projectiles[i].x += projectiles[i].speed;
        if (projectiles[i].x > canvas.width) projectiles.splice(i, 1);
    }
}

// Collision Detection
function checkCollision(rect1, rect2) {
    return (
        rect1.x < rect2.x + rect2.width &&
        rect1.x + rect1.width > rect2.x &&
        rect1.y < rect2.y + rect2.height &&
        rect1.y + rect1.height > rect2.y
    );
}

// Keyboard Input
const keys = {};
document.addEventListener("keydown", (e) => keys[e.key] = true);
document.addEventListener("keyup", (e) => keys[e.key] = false);

// Game Loop
function gameLoop() {
    if (gameState !== "playing") return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Spawn enemies randomly
    if (Math.random() < 0.01) spawnEnemy();

    // Update game objects
    player.update();
    enemies.forEach(e => e.update());
    boss.update();
    updateProjectiles();

    // Draw game objects
    player.draw();
    enemies.forEach(e => e.draw());
    boss.draw();
    projectiles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.width, p.height);
    });

    // Collision with enemies
    enemies.forEach((enemy, i) => {
        if (checkCollision(player, enemy)) {
            health -= 10;
            enemies.splice(i, 1);
            if (health <= 0) gameState = "gameover";
        }
    });

    // Collision with projectiles
    projectiles.forEach((proj, i) => {
        if (checkCollision(player, proj)) {
            health -= 5;
            projectiles.splice(i, 1);
            if (health <= 0) gameState = "gameover";
        }
    });

    // Boss collision
    if (checkCollision(player, boss)) {
        health -= 20;
        if (health <= 0) gameState = "gameover";
    }

    // Update UI
    healthDisplay.textContent = `❤️ ${health}`;
    scoreDisplay.textContent = `Score: ${score}`;

    // Win condition (reach boss)
    if (player.x + player.width > boss.x && player.x < boss.x + boss.width) {
        gameState = "win";
    }

    requestAnimationFrame(gameLoop);
}

// Start game
gameLoop();
