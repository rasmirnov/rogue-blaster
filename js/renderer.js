// renderer.js — all sprite drawing (pure draw, no game logic)

// ─── Background ──────────────────────────────────────────────────────────────

function drawBackground(ctx, bgColor) {
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  // Subtle grid
  ctx.strokeStyle = hexToRgba('#8888ff', 0.06)
  ctx.lineWidth   = 1
  const gridSize  = 40
  for (let x = 0; x < CANVAS_W; x += gridSize) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, CANVAS_H)
    ctx.stroke()
  }
  for (let y = 0; y < CANVAS_H; y += gridSize) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(CANVAS_W, y)
    ctx.stroke()
  }
}

// ─── Player ──────────────────────────────────────────────────────────────────

function drawPlayer(ctx, player) {
  const px = Math.floor(player.x)
  const py = Math.floor(player.y)
  const flash = player.flashTimer > 0

  ctx.save()
  ctx.translate(px, py)

  // Draw body facing movement direction
  ctx.save()
  ctx.rotate(player.facingAngle + Math.PI / 2)

  // Legs (walk cycle)
  const frame = player.anim.frame
  const legOffsets = [
    [0,   0],   // frame 0 standing
    [-3,  3],   // frame 1
    [0,   0],   // frame 2
    [3,  -3],   // frame 3
  ]
  const [lOff, rOff] = legOffsets[frame]

  ctx.fillStyle = flash ? '#fff' : COLORS.playerLegs
  // Left leg
  ctx.fillRect(-7, 4 + lOff, 6, 9)
  // Right leg
  ctx.fillRect( 1, 4 + rOff, 6, 9)

  // Body / torso
  ctx.fillStyle = flash ? '#fff' : COLORS.player
  ctx.fillRect(-8, -6, 16, 14)

  // Head
  ctx.fillStyle = flash ? '#fff' : COLORS.playerHead
  ctx.fillRect(-5, -14, 10, 10)

  // Eyes (look toward aim direction, corrected for body rotation offset)
  if (!flash) {
    const eyeAngleLocal = player.angle - (player.facingAngle + Math.PI / 2)
    const eyeOX = Math.cos(eyeAngleLocal) * 2
    const eyeOY = Math.sin(eyeAngleLocal) * 2
    ctx.fillStyle = '#fff'
    ctx.fillRect(Math.floor(-3 + eyeOX), Math.floor(-11 + eyeOY), 2, 2)
    ctx.fillRect(Math.floor( 1 + eyeOX), Math.floor(-11 + eyeOY), 2, 2)
  }

  ctx.restore()

  // Gun arm (rotates to mouse angle, independent of body)
  ctx.save()
  ctx.rotate(player.angle)

  const recoil = Math.floor(player.gun.recoilOffset)

  // Arm
  ctx.fillStyle = flash ? '#fff' : COLORS.player
  ctx.fillRect(2 - recoil, -3, 8, 6)

  // Gun body
  ctx.fillStyle = flash ? '#fff' : COLORS.playerGun
  ctx.fillRect(8 - recoil, -3, 12, 5)

  // Barrel
  ctx.fillStyle = flash ? '#fff' : '#aaa'
  ctx.fillRect(18 - recoil, -2, 6, 3)

  ctx.restore()

  // Invincibility flicker — draw semi-transparent circle
  if (player.invincibleTimer > 0 && Math.floor(player.invincibleTimer * 12) % 2 === 0) {
    ctx.strokeStyle = hexToRgba('#4af', 0.4)
    ctx.lineWidth   = 2
    ctx.beginPath()
    ctx.arc(0, 0, 18, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.restore()
}

// ─── Enemies ─────────────────────────────────────────────────────────────────

function drawEnemy(ctx, enemy) {
  if (enemy.state === 'dead') return

  const px    = Math.floor(enemy.x)
  const py    = Math.floor(enemy.y)
  const flash = enemy.flashTimer > 0
  const t     = enemy.state === 'dying' ? enemy.deathTimer / enemy.deathDuration : 0
  const scale = 1 + t * 0.6
  const alpha = 1 - t

  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(px, py)
  ctx.scale(scale, scale)

  switch (enemy.type) {
    case 'runner':
    case 'mini_runner':
      drawRunner(ctx, enemy, flash)
      break
    case 'tank':
      drawTank(ctx, enemy, flash)
      break
    case 'dart':
      drawDart(ctx, enemy, flash)
      break
    case 'splitter':
      drawSplitter(ctx, enemy, flash)
      break
    case 'bomber':
      drawBomber(ctx, enemy, flash)
      break
  }

  // Health bar (only for alive enemies with > 1 max hp)
  if (enemy.state === 'alive' && enemy.maxHp > 10 && enemy.hp < enemy.maxHp) {
    const barW = enemy.width + 4
    const barH = 3
    const barX = -barW / 2
    const barY = -enemy.height / 2 - 7
    ctx.fillStyle = COLORS.hpBg
    ctx.fillRect(barX, barY, barW, barH)
    const ratio = Math.max(0, enemy.hp / enemy.maxHp)
    ctx.fillStyle = ratio > 0.5 ? COLORS.hpGreen : ratio > 0.25 ? COLORS.hpYellow : COLORS.hpRed
    ctx.fillRect(barX, barY, Math.floor(barW * ratio), barH)
  }

  ctx.restore()
}

function drawRunner(ctx, enemy, flash) {
  const frame   = enemy.anim.frame
  const bobY    = (frame === 1 || frame === 3) ? -1 : 0
  ctx.save()
  ctx.rotate(enemy.angle + Math.PI / 2)

  // legs
  const lOff = (frame === 1) ? -2 : (frame === 3) ?  2 : 0
  const rOff = (frame === 1) ?  2 : (frame === 3) ? -2 : 0
  ctx.fillStyle = flash ? '#fff' : darkenHex(enemy.color, 0.6)
  ctx.fillRect(-5, 4 + lOff, 4, 6)
  ctx.fillRect( 1, 4 + rOff, 4, 6)

  // body
  ctx.fillStyle = flash ? '#fff' : enemy.color
  ctx.fillRect(-6, -5, 12, 11)

  // head with bob
  ctx.fillRect(-4, -12 + bobY, 8, 8)

  // eyes (angry glint)
  if (!flash) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(-3, -10 + bobY, 2, 2)
    ctx.fillRect( 1, -10 + bobY, 2, 2)
    ctx.fillStyle = '#f00'
    ctx.fillRect(-2, -9 + bobY, 1, 1)
    ctx.fillRect( 2, -9 + bobY, 1, 1)
  }
  ctx.restore()
}

function drawTank(ctx, enemy, flash) {
  ctx.save()
  ctx.rotate(enemy.angle + Math.PI / 2)

  // treads (animated)
  const treadOff = (enemy.anim.frame % 2) * 3
  ctx.fillStyle = flash ? '#fff' : '#333'
  for (let i = -12; i <= 10; i += 5) {
    ctx.fillRect(-14, i + treadOff - 4, 5, 4)
    ctx.fillRect(  9, i + treadOff - 4, 5, 4)
  }

  // main body
  ctx.fillStyle = flash ? '#fff' : enemy.color
  ctx.fillRect(-10, -10, 20, 20)

  // border
  if (!flash) {
    ctx.strokeStyle = darkenHex(enemy.color, 0.5)
    ctx.lineWidth   = 2
    ctx.strokeRect(-10, -10, 20, 20)
  }

  // turret base
  ctx.fillStyle = flash ? '#fff' : darkenHex(enemy.color, 0.8)
  ctx.fillRect(-5, -5, 10, 10)

  ctx.restore()

  // Barrel always points toward player (uses enemy.angle)
  ctx.save()
  ctx.rotate(enemy.angle)
  ctx.fillStyle = flash ? '#fff' : '#666'
  ctx.fillRect(4, -2, 16, 4)
  ctx.restore()
}

function drawDart(ctx, enemy, flash) {
  // Draw motion ghost trail first
  ctx.save()
  ctx.rotate(enemy.dartAngle)
  for (let i = 1; i <= 3; i++) {
    ctx.save()
    ctx.globalAlpha *= (1 - i * 0.25)
    ctx.translate(-i * 8, 0)
    ctx.fillStyle = flash ? '#fff' : enemy.color
    ctx.fillRect(-4, -4, 8, 8)
    ctx.restore()
  }
  ctx.restore()

  // Diamond shape
  ctx.save()
  ctx.rotate(enemy.dartAngle + Math.PI / 4)
  ctx.fillStyle = flash ? '#fff' : enemy.color
  ctx.fillRect(-5, -5, 10, 10)
  // inner bright core
  if (!flash) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(-2, -2, 4, 4)
  }
  ctx.restore()
}

function drawSplitter(ctx, enemy, flash) {
  // Pulse scale effect
  const pulse = 1 + Math.sin(Date.now() * 0.005) * 0.05
  ctx.save()
  ctx.rotate(enemy.angle + Math.PI / 4)
  ctx.scale(pulse, pulse)

  const hw = enemy.width  / 2
  const hh = enemy.height / 2

  // Left half
  ctx.fillStyle = flash ? '#fff' : enemy.color
  ctx.fillRect(-hw, -hh, hw, enemy.height)

  // Right half slightly lighter
  ctx.fillStyle = flash ? '#ddd' : lightenHex(enemy.color, 0.15)
  ctx.fillRect(0, -hh, hw, enemy.height)

  // Crack line
  if (!flash) {
    ctx.strokeStyle = '#111'
    ctx.lineWidth   = 2
    ctx.beginPath()
    ctx.moveTo(0, -hh)
    ctx.lineTo(0,  hh)
    ctx.stroke()
  }

  ctx.restore()
}

function drawBomber(ctx, enemy, flash) {
  const cfg = ENEMY_CONFIGS.bomber
  const primed = enemy.fuseArmed
  const fuseRatio = primed ? (1 - enemy.fuseTimer / cfg.fuseTime) : 0

  // Explosion radius indicator when primed
  if (primed) {
    const ringAlpha = 0.15 + fuseRatio * 0.3
    ctx.strokeStyle = hexToRgba('#ff4400', ringAlpha)
    ctx.lineWidth   = 1
    ctx.beginPath()
    ctx.arc(0, 0, cfg.explodeRadius, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Body (flashes red when primed)
  const bodyColor = primed && (Math.floor(enemy.fuseTimer * 8) % 2 === 0)
    ? '#ff2200'
    : enemy.color
  ctx.fillStyle = flash ? '#fff' : bodyColor
  ctx.fillRect(-10, -10, 20, 20)

  // Highlight
  if (!flash) {
    ctx.fillStyle = lightenHex(bodyColor, 0.2)
    ctx.fillRect(-8, -8, 8, 8)
  }

  // Fuse (squiggly line on top)
  if (!flash) {
    ctx.strokeStyle = primed ? '#ff0' : '#aaa'
    ctx.lineWidth   = 2
    ctx.beginPath()
    ctx.moveTo(0, -10)
    const fuseLen = 10
    for (let i = 0; i <= fuseLen; i++) {
      const fx = Math.sin(i * 1.5 + Date.now() * 0.01) * 3
      ctx.lineTo(fx, -10 - i)
    }
    ctx.stroke()

    // Fuse spark at tip when primed
    if (primed) {
      ctx.fillStyle = '#ff0'
      const sparkY = -10 - fuseLen * fuseRatio
      ctx.fillRect(-2, Math.floor(sparkY) - 2, 4, 4)
    }
  }
}

// ─── Bullet ──────────────────────────────────────────────────────────────────

function drawBullet(ctx, bullet) {
  if (bullet.dead) return

  // Trail
  for (let i = 0; i < bullet.trail.length; i++) {
    const t   = bullet.trail[i]
    const fac = (bullet.trail.length - i) / bullet.trail.length
    const sz  = Math.max(1, Math.floor(bullet.height * fac * 0.7))
    ctx.save()
    ctx.globalAlpha = fac * 0.5
    ctx.fillStyle   = COLORS.bulletTrail
    ctx.translate(Math.floor(t.x), Math.floor(t.y))
    ctx.rotate(bullet.angle)
    ctx.fillRect(-sz / 2, -sz / 2, sz * 1.5, sz)
    ctx.restore()
  }

  // Bullet body
  ctx.save()
  ctx.translate(Math.floor(bullet.x), Math.floor(bullet.y))
  ctx.rotate(bullet.angle)
  if (bullet.fromPlayer) {
    ctx.fillStyle = COLORS.bullet
    ctx.fillRect(-bullet.width / 2, -bullet.height / 2, bullet.width, bullet.height)
    ctx.fillStyle = '#fff'
    ctx.fillRect(-bullet.width / 2 + 1, -1, 3, 2)
  } else {
    // Enemy bullet — red
    ctx.fillStyle = '#f44'
    ctx.fillRect(-5, -3, 10, 6)
    ctx.fillStyle = '#f88'
    ctx.fillRect(-4, -2, 4, 2)
  }
  ctx.restore()
}

// ─── Color helpers ───────────────────────────────────────────────────────────

function darkenHex(hex, factor) {
  let r = parseInt(hex.slice(1, 3), 16)
  let g = parseInt(hex.slice(3, 5), 16)
  let b = parseInt(hex.slice(5, 7), 16)
  r = Math.floor(r * factor)
  g = Math.floor(g * factor)
  b = Math.floor(b * factor)
  return '#' + r.toString(16).padStart(2,'0') + g.toString(16).padStart(2,'0') + b.toString(16).padStart(2,'0')
}

function lightenHex(hex, amount) {
  let r = parseInt(hex.slice(1, 3), 16)
  let g = parseInt(hex.slice(3, 5), 16)
  let b = parseInt(hex.slice(5, 7), 16)
  r = Math.min(255, Math.floor(r + 255 * amount))
  g = Math.min(255, Math.floor(g + 255 * amount))
  b = Math.min(255, Math.floor(b + 255 * amount))
  return '#' + r.toString(16).padStart(2,'0') + g.toString(16).padStart(2,'0') + b.toString(16).padStart(2,'0')
}
