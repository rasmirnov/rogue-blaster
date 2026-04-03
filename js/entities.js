// entities.js — Player, Enemy, Bullet constructors and update functions

// ─── Player ──────────────────────────────────────────────────────────────────

function createPlayer() {
  return {
    x: CANVAS_W / 2,
    y: CANVAS_H / 2,
    vx: 0, vy: 0,
    speed: PLAYER_CONFIG.speed,
    angle: 0,        // aim angle (toward mouse)
    facingAngle: 0,  // body facing (toward movement)
    hp: PLAYER_CONFIG.hp,
    maxHp: PLAYER_CONFIG.hp,
    width:  PLAYER_CONFIG.width,
    height: PLAYER_CONFIG.height,
    invincibleTimer: 0,
    flashTimer:      0,
    gun: {
      recoilOffset:  0,
      fireCooldown:  0,
      fireRate:      PLAYER_CONFIG.fireRate,
      bulletSpeed:   PLAYER_CONFIG.bulletSpeed,
      damage:        PLAYER_CONFIG.damage,
    },
    anim: {
      frame:         0,
      timer:         0,
      frameDuration: 0.1,
      moving:        false,
    },
  }
}

function updatePlayer(player, dt) {
  // Aim angle
  const dx = Input.mouseX - player.x
  const dy = Input.mouseY - player.y
  player.angle = Math.atan2(dy, dx)

  // Movement
  const { dx: mx, dy: my } = Input.getMovement()
  const moving = mx !== 0 || my !== 0
  player.anim.moving = moving

  if (moving) {
    player.facingAngle = Math.atan2(my, mx)
  }

  player.vx = mx * player.speed
  player.vy = my * player.speed
  player.x  = clamp(player.x + player.vx * dt, player.width  / 2, CANVAS_W - player.width  / 2)
  player.y  = clamp(player.y + player.vy * dt, player.height / 2, CANVAS_H - player.height / 2)

  // Walk animation
  if (moving) {
    player.anim.timer += dt
    if (player.anim.timer >= player.anim.frameDuration) {
      player.anim.timer -= player.anim.frameDuration
      player.anim.frame  = (player.anim.frame + 1) % 4
    }
  } else {
    player.anim.frame = 0
    player.anim.timer = 0
  }

  // Timers
  if (player.invincibleTimer > 0) player.invincibleTimer -= dt
  if (player.flashTimer      > 0) player.flashTimer      -= dt
  if (player.gun.fireCooldown > 0) player.gun.fireCooldown -= dt

  // Gun recoil lerp
  player.gun.recoilOffset = lerp(player.gun.recoilOffset, 0, dt * 18)
}

// Get world position of gun muzzle tip
function getGunMuzzlePos(player) {
  const gunLength = 18 - player.gun.recoilOffset
  return {
    x: player.x + Math.cos(player.angle) * (gunLength + 6),
    y: player.y + Math.sin(player.angle) * (gunLength + 6),
  }
}

// ─── Bullet ──────────────────────────────────────────────────────────────────

function createBullet(x, y, angle, speed, damage, fromPlayer) {
  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle,
    speed,
    damage,
    fromPlayer: fromPlayer !== false,
    lifetime: BULLET_CONFIG.lifetime,
    age:      0,
    width:    BULLET_CONFIG.width,
    height:   BULLET_CONFIG.height,
    trail:    [],
    trailMax: BULLET_CONFIG.trailLength,
    dead:     false,
  }
}

function updateBullet(bullet, dt) {
  // Store trail
  bullet.trail.unshift({ x: bullet.x, y: bullet.y })
  if (bullet.trail.length > bullet.trailMax) bullet.trail.pop()

  bullet.x   += bullet.vx * dt
  bullet.y   += bullet.vy * dt
  bullet.age += dt

  if (bullet.age >= bullet.lifetime ||
      bullet.x < -40 || bullet.x > CANVAS_W + 40 ||
      bullet.y < -40 || bullet.y > CANVAS_H + 40) {
    bullet.dead = true
  }
}

// ─── Enemy ───────────────────────────────────────────────────────────────────

function createEnemy(type, x, y, targetAngle) {
  const cfg = ENEMY_CONFIGS[type]
  const enemy = {
    x, y,
    vx: 0, vy: 0,
    angle:  targetAngle || 0,
    hp:     cfg.hp,
    maxHp:  cfg.hp,
    speed:  cfg.speed,
    damage: cfg.damage,
    scoreValue: cfg.scoreValue,
    type,
    color:  cfg.color,
    width:  cfg.width,
    height: cfg.height,
    state:  'alive',          // 'alive' | 'dying' | 'dead'
    deathTimer:    0,
    deathDuration: cfg.deathDuration,
    deathParticlesSpawned: false,
    flashTimer: 0,
    anim: {
      frame:         0,
      timer:         0,
      frameDuration: Math.max(0.06, 80 / cfg.speed),
    },
    behaviorState: 'chase',
    behaviorTimer:  0,
    // type-specific fields
    fireCooldown:  0,
    fuseTimer:     0,
    fuseArmed:     false,
    dartAngle:     targetAngle || 0, // dart fires in fixed direction
  }
  return enemy
}

function updateEnemy(enemy, player, bullets, newEnemies, dt) {
  if (enemy.state === 'dying') {
    enemy.deathTimer += dt
    if (enemy.deathTimer >= enemy.deathDuration) {
      enemy.state = 'dead'
    }
    return
  }

  if (enemy.flashTimer > 0) enemy.flashTimer -= dt

  const cfg = ENEMY_CONFIGS[enemy.type]
  const dx  = player.x - enemy.x
  const dy  = player.y - enemy.y
  const d   = Math.sqrt(dx * dx + dy * dy)

  switch (enemy.type) {
    case 'runner':
    case 'mini_runner':
      chasePlayer(enemy, player, dt)
      break

    case 'dart':
      // Straight line charge, no tracking
      enemy.x += Math.cos(enemy.dartAngle) * enemy.speed * dt
      enemy.y += Math.sin(enemy.dartAngle) * enemy.speed * dt
      // Dead if off screen
      if (enemy.x < -60 || enemy.x > CANVAS_W + 60 ||
          enemy.y < -60 || enemy.y > CANVAS_H + 60) {
        enemy.state = 'dead'
      }
      break

    case 'tank':
      enemy.fireCooldown -= dt
      if (d <= cfg.fireRange) {
        // Stop and shoot
        if (enemy.fireCooldown <= 0) {
          enemy.fireCooldown = cfg.fireRate
          const shotAngle = Math.atan2(dy, dx) + randRange(-0.08, 0.08)
          bullets.push(createBullet(enemy.x, enemy.y, shotAngle, cfg.projectileSpeed, cfg.projectileDamage, false))
        }
      } else {
        chasePlayer(enemy, player, dt)
      }
      break

    case 'splitter':
      chasePlayer(enemy, player, dt)
      break

    case 'bomber':
      if (d < cfg.approachRange) {
        // Arm fuse
        if (!enemy.fuseArmed) {
          enemy.fuseArmed  = true
          enemy.fuseTimer  = cfg.fuseTime
        }
        enemy.fuseTimer -= dt
        if (enemy.fuseTimer <= 0) {
          // EXPLODE
          if (dist(enemy.x, enemy.y, player.x, player.y) <= cfg.explodeRadius) {
            player.hp -= cfg.explodeDamage
            if (player.invincibleTimer <= 0) {
              player.invincibleTimer = PLAYER_CONFIG.invincibleDuration
              player.flashTimer      = PLAYER_CONFIG.flashDuration
            }
          }
          Particles.explosion(enemy.x, enemy.y)
          enemy.state = 'dead'
          return
        }
        // Slow down while fuse is ticking
        enemy.vx = lerp(enemy.vx, 0, dt * 4)
        enemy.vy = lerp(enemy.vy, 0, dt * 4)
      } else {
        // Defuse if player escapes
        if (d > cfg.escapeRange) {
          enemy.fuseArmed = false
        }
        chasePlayer(enemy, player, dt)
      }
      break
  }

  // Walk animation
  enemy.anim.timer += dt
  if (enemy.anim.timer >= enemy.anim.frameDuration) {
    enemy.anim.timer -= enemy.anim.frameDuration
    enemy.anim.frame  = (enemy.anim.frame + 1) % 4
  }
}

function chasePlayer(enemy, player, dt) {
  const dx = player.x - enemy.x
  const dy = player.y - enemy.y
  const d  = Math.sqrt(dx * dx + dy * dy)
  if (d > 0) {
    enemy.angle = Math.atan2(dy, dx)
    enemy.vx = (dx / d) * enemy.speed
    enemy.vy = (dy / d) * enemy.speed
  }
  enemy.x += enemy.vx * dt
  enemy.y += enemy.vy * dt
}

function hitEnemy(enemy, damage, newEnemies) {
  if (enemy.state !== 'alive') return 0

  enemy.hp -= damage
  enemy.flashTimer = 0.1
  Particles.blood(enemy.x, enemy.y, enemy.color)

  if (enemy.hp <= 0) {
    killEnemy(enemy, newEnemies)
    return enemy.scoreValue
  }
  return 0
}

function killEnemy(enemy, newEnemies) {
  enemy.state = 'dying'
  enemy.deathTimer = 0
  Particles.debris(enemy.x, enemy.y, enemy.color)

  if (enemy.type === 'splitter') {
    // Spawn 2 mini runners
    for (let i = 0; i < 2; i++) {
      const angle = Math.random() * Math.PI * 2
      const offset = 16
      const mini = createEnemy('mini_runner',
        enemy.x + Math.cos(angle) * offset,
        enemy.y + Math.sin(angle) * offset,
        angle
      )
      newEnemies.push(mini)
    }
  }
}
