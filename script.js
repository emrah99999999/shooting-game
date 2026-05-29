cat > script.js << 'EOF'
(function(){
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  let width, height;
  let animationId = null;
  let gameRunning = false;
  let score = 0;
  let highScore = localStorage.getItem('galacticHighScore') ? parseInt(localStorage.getItem('galacticHighScore')) : 0;
  let enemies = [];
  let particles = [];
  let baseSpeed = 1.8;
  let enemySpawnCounter = 0;
  let enemySpawnDelay = 35;

  const scoreSpan = document.getElementById('scoreValue');
  const highScoreSpan = document.getElementById('highScoreValue');
  const gameOverlay = document.getElementById('gameOverlay');
  const finalScoreSpan = document.getElementById('finalScore');
  const restartBtn = document.getElementById('restartButton');
  const startHintDiv = document.getElementById('startHint');

  highScoreSpan.innerText = highScore;

  class Enemy {
    constructor(x, y, radius, speed, color1, color2) {
      this.x = x; this.y = y; this.radius = radius; this.speed = speed;
      this.color1 = color1; this.color2 = color2;
    }
    draw() {
      ctx.save();
      ctx.shadowBlur = 18;
      ctx.shadowColor = `rgba(255, 100, 0, 0.6)`;
      const grad = ctx.createRadialGradient(this.x-5, this.y-5, 3, this.x, this.y, this.radius);
      grad.addColorStop(0, this.color1);
      grad.addColorStop(1, this.color2);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
      ctx.fill();
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius-2, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,200,100,0.3)';
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(this.x-3, this.y-3, 4, 0, Math.PI*2);
      ctx.fillStyle = '#ffffffaa';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(this.x+3, this.y-3, 4, 0, Math.PI*2);
      ctx.fill();
    }
    update() { this.y += this.speed; }
  }

  class Particle {
    constructor(x, y, vx, vy, size, color) {
      this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.size = size; this.color = color; this.life = 1.0;
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = this.life;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
    update() {
      this.x += this.vx; this.y += this.vy; this.vy += 0.2; this.life -= 0.025; this.size *= 0.98;
      return this.life <= 0;
    }
  }

  function resizeCanvas() {
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = width; canvas.height = height;
  }

  function addEnemy() {
    const radius = 28 + Math.random() * 12;
    const x = 40 + Math.random() * (width - 80);
    const y = -radius;
    const speed = baseSpeed + Math.random() * 1.2;
    const hue1 = Math.random() * 40 + 320;
    const hue2 = (hue1 + 30) % 360;
    const color1 = `hsl(${hue1}, 85%, 65%)`;
    const color2 = `hsl(${hue2}, 90%, 55%)`;
    enemies.push(new Enemy(x, y, radius, speed, color1, color2));
  }

  function spawnEnemyLogic() {
    if (!gameRunning) return;
    if (enemySpawnCounter >= enemySpawnDelay) {
      addEnemy();
      enemySpawnCounter = 0;
      let newDelay = Math.max(18, 35 - Math.floor(score / 250));
      enemySpawnDelay = newDelay;
    } else enemySpawnCounter++;
  }

  function updateEnemies() {
    for (let i=0; i<enemies.length; i++) {
      enemies[i].update();
      if (enemies[i].y - enemies[i].radius > height) { gameOver(); return; }
    }
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0,0, width*0.8, height);
    grad.addColorStop(0, '#050b17'); grad.addColorStop(0.6, '#111827');
    ctx.fillStyle = grad; ctx.fillRect(0,0,width,height);
    ctx.fillStyle = 'rgba(255,255,200,0.7)';
    for (let i=0; i<120; i++) {
      ctx.beginPath();
      ctx.arc( (i*131)%width, (i*253)%height, 1+(i%3), 0, Math.PI*2);
      ctx.fill();
    }
  }

  function drawEnemies() { for (let e of enemies) e.draw(); }
  function updateParticles() { for (let i=0; i<particles.length; i++) if (particles[i].update()) particles.splice(i--,1); }
  function drawParticles() { for (let p of particles) p.draw(); }

  function createExplosion(x,y) {
    const count = 18 + Math.floor(Math.random()*12);
    for (let i=0; i<count; i++) {
      const angle = Math.random()*Math.PI*2;
      const speed = 2+Math.random()*6;
      const vx = Math.cos(angle)*speed, vy = Math.sin(angle)*speed;
      const size = 4+Math.random()*7;
      const hue = Math.random()*60+20;
      const color = `hsl(${hue}, 100%, 60%)`;
      particles.push(new Particle(x,y,vx,vy,size,color));
    }
  }

  function checkHit(touchX, touchY) {
    if (!gameRunning) return false;
    let hitIndex = -1;
    for (let i=0; i<enemies.length; i++) {
      const e = enemies[i];
      const dist = Math.hypot(touchX - e.x, touchY - e.y);
      if (dist < e.radius + 15) { hitIndex = i; break; }
    }
    if (hitIndex !== -1) {
      const hit = enemies[hitIndex];
      createExplosion(hit.x, hit.y);
      enemies.splice(hitIndex,1);
      score++;
      scoreSpan.innerText = score;
      if (score > highScore) {
        highScore = score;
        highScoreSpan.innerText = highScore;
        localStorage.setItem('galacticHighScore', highScore);
      }
      if (score % 8 === 0) baseSpeed = Math.min(5.2, baseSpeed + 0.12);
      return true;
    }
    return false;
  }

  function handleCanvasTap(e) {
    e.preventDefault();
    if (!gameRunning) { startGame(); return; }
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    let tx, ty;
    if (e.touches) { tx = (e.touches[0].clientX - rect.left)*scaleX; ty = (e.touches[0].clientY - rect.top)*scaleY; }
    else { tx = (e.clientX - rect.left)*scaleX; ty = (e.clientY - rect.top)*scaleY; }
    checkHit(tx, ty);
  }

  function startGame() {
    gameRunning = true; score = 0; baseSpeed = 1.8; enemySpawnDelay = 35; enemySpawnCounter = 0;
    enemies = []; particles = [];
    scoreSpan.innerText = "0";
    gameOverlay.style.display = "none";
    startHintDiv.style.display = "none";
    if (animationId) cancelAnimationFrame(animationId);
    function gameLoop() {
      if (!gameRunning) return;
      updateEnemies(); spawnEnemyLogic(); updateParticles();
      drawBackground(); drawEnemies(); drawParticles();
      animationId = requestAnimationFrame(gameLoop);
    }
    animationId = requestAnimationFrame(gameLoop);
  }

  function gameOver() {
    if (!gameRunning) return;
    gameRunning = false;
    cancelAnimationFrame(animationId);
    finalScoreSpan.innerText = score;
    gameOverlay.style.display = "flex";
    startHintDiv.style.display = "block";
    drawBackground();
    ctx.font = "bold 36px system-ui"; ctx.fillStyle = "#fff";
    ctx.fillText("GAME OVER", width/2-100, height/2-80);
  }

  function restartGame() { gameOver(); startGame(); }

  function attachEvents() {
    canvas.addEventListener('touchstart', handleCanvasTap, {passive: false});
    canvas.addEventListener('mousedown', handleCanvasTap);
    restartBtn.addEventListener('click', () => restartGame());
    window.addEventListener('resize', () => { resizeCanvas(); if (!gameRunning) drawBackground(); });
  }

  function init() {
    resizeCanvas(); attachEvents(); drawBackground();
    startHintDiv.style.display = "block"; gameOverlay.style.display = "none";
  }
  init();
})();
EOF