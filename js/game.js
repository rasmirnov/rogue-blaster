// game.js — main game loop, state machine, collision, orchestration

// ─── Game State ──────────────────────────────────────────────────────────────

const GameState = {
  current:         'menu',
  level:            1,
  wave:             1,
  enemies:          [],
  bullets:          [],
  waveCompleteTimer: 0,
  spawnQueue:       [],
  spawnTimer:       0,
  spawnInterval:    2.0,
  highScore:        0,
  player:           null,
  levelCompleteWaiting: false,
  newEnemiesBuffer: [],  // enemies to add after frame (e.g. from splitter death)
}

// ─── Init ─────────────────────────────────────────────────────────────────────

let canvas, ctx, lastTime

function init() {
  canvas = document.getElementById('gameCanvas')
  ctx    = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false

  Input.init(canvas)

  // Load high score
  try {
    GameState.highScore = parseInt(localStorage.getItem('rogueBlasterHS') || '0', 10)
  } catch (e) {}

  lastTime = performance.now()
  requestAnimationFrame(gameLoop)
}

// ─── Main Loop ───────────────────────────────────────────────────────────────

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05)
  lastTime = timestamp

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

  switch (GameState.current) {
    case 'menu':          updateMenu(dt);         renderMenu();         break
    case 'playing':       updateGame(dt);         renderGame();         break
    case 'wave_complete': updateWaveComplete(dt); renderGame();
                          drawWaveComplete(ctx, GameState.wave - 1, GameState.waveCompleteTimer); break
    case 'level_complete':renderGame();           renderLevelComplete(); break
    case 'game_over':     renderGame();           renderGameOverScreen(); break
    case 'paused':        renderGame();           drawPause(ctx);        break
    case 'win':           renderGame();           renderWin();           break
  }

  Input.endFrame()
  requestAnimationFrame(gameLoop)
}

// ─── State: Menu ─────────────────────────────────────────────────────────────

function updateMenu(dt) {
  const hov = isMenuStartHit(Input.mouseX, Input.mouseY)
  if (Input.mouseClicked && hov) {
    startGame()
  }
}

function renderMenu() {
  // Animate a subtle background
  ctx.fillStyle = '#0d0d1a'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  drawBackground(ctx, '#0d0d1a')
  const hov = isMenuStartHovered(Input.mouseX, Input.mouseY)
  drawMenu(ctx, GameState.highScore, hov)
}

// ─── State: Playing ──────────────────────────────────────────────────────────

function updateGame(dt) {
  const player = GameState.player

  // Pause toggle
  if (Input.keys['p'] || Input.keys['P']) {
    Input.keys['p'] = false
    Input.keys['P'] = false
    GameState.current = 'paused'
    return
  }

  updatePlayer(player, dt)

  // Firing
  if (Input.mouseDown && player.gun.fireCooldown <= 0 && player.hp > 0) {
    fireBullet(player)
  }

  // Update enemies
  GameState.newEnemiesBuffer.length = 0
  for (const enemy of GameState.enemies) {
    if (enemy.state !== 'dead') {
      updateEnemy(enemy, player, GameState.bullets, GameState.newEnemiesBuffer, dt)
    }
  }

  // Update bullets
  for (const bullet of GameState.bullets) {
    if (!bullet.dead) updateBullet(bullet, dt)
  }

  Particles.update(dt)

  // Update spawner
  updateSpawner(dt)

  // Collision (may also add to newEnemiesBuffer, e.g. splitter mini-runners)
  checkCollisions(player)

  // Flush all new enemies created this frame (from updateEnemy and checkCollisions)
  for (const e of GameState.newEnemiesBuffer) {
    GameState.enemies.push(e)
  }
  GameState.newEnemiesBuffer.length = 0

  // Cull dead entities
  GameState.enemies = GameState.enemies.filter(e => e.state !== 'dead')
  GameState.bullets = GameState.bullets.filter(b => !b.dead)

  // Check player death
  if (player.hp <= 0) {
    player.hp = 0
    saveHighScore(player.score)
    GameState.current = 'game_over'
    return
  }

  // Check wave complete
  checkWaveComplete()
}

function renderGame() {
  const level = getLevel(GameState.level)
  drawBackground(ctx, level.bgColor)

  // Draw bullets, enemies, player, particles
  for (const bullet of GameState.bullets) drawBullet(ctx, bullet)
  for (const enemy  of GameState.enemies) drawEnemy(ctx, enemy)
  drawPlayer(ctx, GameState.player)
  Particles.render(ctx)

  // HUD
  drawHUD(ctx, GameState.player, GameState)
}

// ─── State: Wave Complete ────────────────────────────────────────────────────

function updateWaveComplete(dt) {
  GameState.waveCompleteTimer += dt
  if (GameState.waveCompleteTimer >= WAVE_COMPLETE_DURATION) {
    advanceWave()
  }
}

// ─── State: Level Complete ───────────────────────────────────────────────────

function renderLevelComplete() {
  const isLast = GameState.level >= getTotalLevels()
  const restore = getLevel(GameState.level).playerHpRestore
  drawLevelComplete(ctx, GameState.level, GameState.player.score, restore, isLast)
}

function updateLevelComplete() {
  // Handled via click/key in the main loop input check
}

// ─── State: Game Over ────────────────────────────────────────────────────────

function renderGameOverScreen() {
  const mx = Input.mouseX, my = Input.mouseY
  drawGameOver(ctx, GameState.player.score, GameState.highScore,
    isGameOverRetryHit(mx, my),
    isGameOverMenuHit(mx, my))
}

// ─── State: Win ──────────────────────────────────────────────────────────────

function renderWin() {
  drawLevelComplete(ctx, getTotalLevels(), GameState.player.score, 0, true)
}

// ─── Input routing for non-playing states ────────────────────────────────────

// These checks run before the switch in gameLoop for states that need click handling
;(function patchGameLoop() {
  const orig = gameLoop
  // We can't easily patch — instead handle in each update function or add global handler
})()

// Actually, let's handle level_complete and game_over clicks via a document click listener
// (simpler than patching the loop)
document.addEventListener('mousedown', e => {
  if (e.button !== 0) return
  const rect   = (canvas || document.getElementById('gameCanvas')).getBoundingClientRect()
  const scaleX = CANVAS_W / rect.width
  const scaleY = CANVAS_H / rect.height
  const mx     = (e.clientX - rect.left) * scaleX
  const my     = (e.clientY - rect.top)  * scaleY

  if (GameState.current === 'level_complete') {
    advanceLevel(mx, my)
  }
  if (GameState.current === 'win') {
    GameState.current = 'menu'
  }
  if (GameState.current === 'game_over') {
    if (isGameOverRetryHit(mx, my)) retryGame()
    if (isGameOverMenuHit(mx, my))  GameState.current = 'menu'
  }
  if (GameState.current === 'paused') {
    // click resumes
  }
})

document.addEventListener('keydown', e => {
  if (GameState.current === 'level_complete' && (e.key === ' ' || e.key === 'Enter')) {
    advanceLevel()
  }
  if (GameState.current === 'win' && (e.key === ' ' || e.key === 'Enter')) {
    GameState.current = 'menu'
  }
  if (GameState.current === 'paused' && (e.key === 'p' || e.key === 'P')) {
    GameState.current = 'playing'
  }
})

// ─── Game Flow ────────────────────────────────────────────────────────────────

function startGame() {
  GameState.level   = 1
  GameState.wave    = 1
  GameState.enemies.length = 0
  GameState.bullets.length = 0
  Particles.clear()
  GameState.player  = createPlayer()
  loadWave(1, 1)
  GameState.current = 'playing'
}

function retryGame() {
  startGame()
}

function loadWave(levelId, waveId) {
  const waveCfg = getWave(levelId, waveId)
  GameState.spawnQueue    = buildSpawnQueue(waveCfg)
  GameState.spawnTimer    = 0
  GameState.spawnInterval = waveCfg.spawnInterval
  GameState.enemies.length = 0
  GameState.bullets.length = 0
}

function updateSpawner(dt) {
  if (GameState.spawnQueue.length === 0) return
  GameState.spawnTimer -= dt
  if (GameState.spawnTimer <= 0) {
    GameState.spawnTimer = GameState.spawnInterval
    const type = GameState.spawnQueue.shift()
    const pos  = randomEdgePosition()
    const angle = Math.atan2(
      GameState.player.y - pos.y,
      GameState.player.x - pos.x
    )
    GameState.enemies.push(createEnemy(type, pos.x, pos.y, angle))
  }
}

function checkWaveComplete() {
  if (GameState.spawnQueue.length > 0) return
  if (GameState.enemies.some(e => e.state !== 'dead')) return

  // Wave cleared!
  GameState.wave++
  GameState.waveCompleteTimer = 0
  GameState.current = 'wave_complete'
}

function advanceWave() {
  const maxWaves = getWavesPerLevel(GameState.level)
  if (GameState.wave > maxWaves) {
    // Level complete
    const lvl    = getLevel(GameState.level)
    GameState.player.hp = Math.min(GameState.player.maxHp, GameState.player.hp + lvl.playerHpRestore)
    GameState.current   = 'level_complete'
  } else {
    loadWave(GameState.level, GameState.wave)
    GameState.current = 'playing'
  }
}

function advanceLevel(mx, my) {
  if (GameState.level >= getTotalLevels()) {
    GameState.current = 'win'
    return
  }
  GameState.level++
  GameState.wave = 1
  loadWave(GameState.level, GameState.wave)
  GameState.current = 'playing'
}

// ─── Shooting ────────────────────────────────────────────────────────────────

function fireBullet(player) {
  const muzzle = getGunMuzzlePos(player)
  const spread = 0.04
  const angle  = player.angle + randRange(-spread, spread)
  GameState.bullets.push(createBullet(muzzle.x, muzzle.y, angle, player.gun.bulletSpeed, player.gun.damage, true))
  player.gun.fireCooldown = player.gun.fireRate
  player.gun.recoilOffset = 8
  Particles.muzzleFlash(muzzle.x, muzzle.y, angle)
}

// ─── Collision ───────────────────────────────────────────────────────────────

function checkCollisions(player) {
  // Player bullets vs enemies
  for (const bullet of GameState.bullets) {
    if (!bullet.fromPlayer || bullet.dead) continue
    for (const enemy of GameState.enemies) {
      if (enemy.state !== 'alive') continue
      if (aabbCollide(bullet, enemy)) {
        bullet.dead = true
        Particles.hitSpark(bullet.x, bullet.y)
        const pts = hitEnemy(enemy, bullet.damage, GameState.newEnemiesBuffer)
        GameState.player.score += pts
        break
      }
    }
  }

  // Enemy bullets vs player
  for (const bullet of GameState.bullets) {
    if (bullet.fromPlayer || bullet.dead) continue
    if (player.invincibleTimer > 0) continue
    if (aabbCollide(bullet, player)) {
      bullet.dead = true
      damagePlayer(player, bullet.damage)
      Particles.hitSpark(bullet.x, bullet.y)
    }
  }

  // Enemy contact damage
  if (player.invincibleTimer <= 0) {
    for (const enemy of GameState.enemies) {
      if (enemy.state !== 'alive') continue
      if (aabbCollide(enemy, player)) {
        damagePlayer(player, enemy.damage * 0.016 * 60) // per-second → per-frame (~60fps)
        break
      }
    }
  }
}

function damagePlayer(player, amount) {
  if (player.invincibleTimer > 0) return
  player.hp -= amount
  player.flashTimer      = PLAYER_CONFIG.flashDuration
  player.invincibleTimer = PLAYER_CONFIG.invincibleDuration
}

// ─── Persistence ─────────────────────────────────────────────────────────────

function saveHighScore(score) {
  if (score > GameState.highScore) {
    GameState.highScore = score
    try { localStorage.setItem('rogueBlasterHS', String(score)) } catch (e) {}
  }
}

// ─── Start ───────────────────────────────────────────────────────────────────

window.addEventListener('load', init)
