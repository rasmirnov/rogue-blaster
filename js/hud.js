// hud.js — HUD, menu, game-over, level-complete, pause screens

// ─── HUD (in-game overlay) ────────────────────────────────────────────────────

function drawHUD(ctx, player, gs) {
  ctx.save()
  ctx.font      = 'bold 13px monospace'
  ctx.textAlign = 'left'

  // ── HP bar ──
  const barX = 12, barY = 12, barW = 130, barH = 12
  ctx.fillStyle = COLORS.uiBg
  ctx.fillRect(barX - 2, barY - 2, barW + 4 + 36, barH + 4)
  ctx.fillStyle = COLORS.hpBg
  ctx.fillRect(barX, barY, barW, barH)
  const hpRatio = Math.max(0, player.hp / player.maxHp)
  ctx.fillStyle = hpRatio > 0.5 ? COLORS.hpGreen : hpRatio > 0.25 ? COLORS.hpYellow : COLORS.hpRed
  ctx.fillRect(barX, barY, Math.floor(barW * hpRatio), barH)
  ctx.strokeStyle = '#555'
  ctx.lineWidth   = 1
  ctx.strokeRect(barX, barY, barW, barH)
  ctx.fillStyle = COLORS.uiText
  ctx.fillText('HP', barX + barW + 6, barY + 10)

  // ── Level / Wave ──
  ctx.textAlign  = 'center'
  ctx.fillStyle  = COLORS.uiBg
  const midX     = CANVAS_W / 2
  ctx.fillRect(midX - 80, 8, 160, 22)
  ctx.fillStyle  = COLORS.uiTitle
  ctx.fillText(`LEVEL ${gs.level}`, midX - 42, 23)
  ctx.fillStyle  = COLORS.uiText
  ctx.fillText(`|`, midX, 23)
  ctx.fillStyle  = COLORS.uiHighlight
  ctx.fillText(`WAVE ${gs.wave}/${getWavesPerLevel(gs.level)}`, midX + 42, 23)

  // ── Score ──
  ctx.textAlign  = 'right'
  ctx.fillStyle  = COLORS.uiBg
  ctx.fillRect(CANVAS_W - 170, 8, 160, 22)
  ctx.fillStyle  = COLORS.uiText
  ctx.fillText(`SCORE: ${zeroPad(player.score, 5)}`, CANVAS_W - 14, 23)

  // ── Enemy count ──
  ctx.textAlign  = 'right'
  ctx.fillStyle  = hexToRgba('#fff', 0.4)
  ctx.font       = 'bold 11px monospace'
  const remaining = gs.enemies.filter(e => e.state !== 'dead').length + gs.spawnQueue.length
  ctx.fillText(`${remaining} remaining`, CANVAS_W - 14, 44)

  ctx.restore()
}

// ─── Menu ─────────────────────────────────────────────────────────────────────

function drawMenu(ctx, highScore, hovStart) {
  // Dark overlay
  ctx.fillStyle = 'rgba(0,0,0,0.85)'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  // Scanlines effect
  for (let y = 0; y < CANVAS_H; y += 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)'
    ctx.fillRect(0, y, CANVAS_W, 1)
  }

  const cx = CANVAS_W / 2

  // Title
  ctx.save()
  ctx.textAlign = 'center'

  // Shadow
  ctx.fillStyle = '#002233'
  ctx.font      = 'bold 64px monospace'
  ctx.fillText('ROGUE', cx + 3, 163)
  ctx.fillText('BLASTER', cx + 3, 233)

  // Main title
  ctx.fillStyle = COLORS.uiTitle
  ctx.font      = 'bold 64px monospace'
  ctx.fillText('ROGUE', cx, 160)
  ctx.fillStyle = COLORS.hpRed
  ctx.fillText('BLASTER', cx, 230)

  // Subtitle
  ctx.fillStyle = hexToRgba('#4af', 0.6)
  ctx.font      = 'bold 16px monospace'
  ctx.fillText('TOP-DOWN SHOOTER', cx, 265)

  // Start button
  const btnW = 200, btnH = 48
  const btnX = cx - btnW / 2
  const btnY = 320
  ctx.fillStyle = hovStart ? COLORS.uiTitle : '#1a3a5a'
  ctx.fillRect(btnX, btnY, btnW, btnH)
  ctx.strokeStyle = hovStart ? '#8ef' : COLORS.uiTitle
  ctx.lineWidth   = 2
  ctx.strokeRect(btnX, btnY, btnW, btnH)
  ctx.fillStyle   = COLORS.white
  ctx.font        = 'bold 22px monospace'
  ctx.fillText('▶  START', cx, btnY + 32)

  // Controls hint
  ctx.fillStyle = hexToRgba('#fff', 0.5)
  ctx.font      = 'bold 12px monospace'
  ctx.fillText('WASD / ARROWS — move   |   MOUSE — aim & shoot', cx, 410)

  // High score
  if (highScore > 0) {
    ctx.fillStyle = COLORS.uiHighlight
    ctx.font      = 'bold 14px monospace'
    ctx.fillText(`BEST: ${zeroPad(highScore, 5)}`, cx, 450)
  }

  ctx.restore()
}

// Returns true if point (x,y) is inside the Start button
function isMenuStartHit(x, y) {
  const cx   = CANVAS_W / 2
  const btnW = 200, btnH = 48
  const btnX = cx - btnW / 2
  const btnY = 320
  return x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH
}

// ─── Wave Complete ────────────────────────────────────────────────────────────

function drawWaveComplete(ctx, wave, timer) {
  const alpha = Math.min(1, timer * 4) * Math.min(1, (WAVE_COMPLETE_DURATION - timer) * 4)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.textAlign   = 'center'
  ctx.fillStyle   = COLORS.uiTitle
  ctx.font        = 'bold 36px monospace'
  ctx.fillText(`WAVE ${wave} CLEARED!`, CANVAS_W / 2, CANVAS_H / 2 - 10)
  ctx.fillStyle = hexToRgba('#fff', 0.6)
  ctx.font      = 'bold 14px monospace'
  ctx.fillText('Next wave incoming...', CANVAS_W / 2, CANVAS_H / 2 + 24)
  ctx.restore()
}

// ─── Level Complete ───────────────────────────────────────────────────────────

function drawLevelComplete(ctx, level, score, hpRestored, isLastLevel) {
  ctx.fillStyle = 'rgba(0,0,0,0.75)'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  ctx.save()
  ctx.textAlign = 'center'
  const cx = CANVAS_W / 2, cy = CANVAS_H / 2

  ctx.fillStyle = COLORS.uiHighlight
  ctx.font      = 'bold 42px monospace'
  ctx.fillText(isLastLevel ? 'YOU WIN!' : `LEVEL ${level} COMPLETE!`, cx, cy - 80)

  ctx.fillStyle = COLORS.uiText
  ctx.font      = 'bold 18px monospace'
  ctx.fillText(`SCORE: ${zeroPad(score, 5)}`, cx, cy - 30)

  if (hpRestored > 0) {
    ctx.fillStyle = COLORS.hpGreen
    ctx.font      = 'bold 16px monospace'
    ctx.fillText(`+${hpRestored} HP RESTORED`, cx, cy + 10)
  }

  if (!isLastLevel) {
    // Blinking prompt
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.fillStyle = hexToRgba('#fff', 0.7)
      ctx.font      = 'bold 16px monospace'
      ctx.fillText('CLICK or SPACE to continue', cx, cy + 55)
    }
  } else {
    ctx.fillStyle = COLORS.uiTitle
    ctx.font      = 'bold 20px monospace'
    ctx.fillText('CONGRATULATIONS, SOLDIER!', cx, cy + 55)
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.fillStyle = hexToRgba('#fff', 0.7)
      ctx.font      = 'bold 16px monospace'
      ctx.fillText('CLICK or SPACE for menu', cx, cy + 85)
    }
  }

  ctx.restore()
}

// ─── Game Over ────────────────────────────────────────────────────────────────

function drawGameOver(ctx, score, highScore, hovRetry, hovMenu) {
  ctx.fillStyle = 'rgba(0,0,0,0.85)'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  ctx.save()
  ctx.textAlign = 'center'
  const cx = CANVAS_W / 2, cy = CANVAS_H / 2

  ctx.fillStyle = COLORS.hpRed
  ctx.font      = 'bold 56px monospace'
  ctx.fillText('GAME OVER', cx, cy - 90)

  ctx.fillStyle = COLORS.uiText
  ctx.font      = 'bold 20px monospace'
  ctx.fillText(`SCORE: ${zeroPad(score, 5)}`, cx, cy - 30)

  if (score >= highScore && score > 0) {
    ctx.fillStyle = COLORS.uiHighlight
    ctx.font      = 'bold 16px monospace'
    ctx.fillText('NEW HIGH SCORE!', cx, cy)
  } else if (highScore > 0) {
    ctx.fillStyle = hexToRgba('#fff', 0.5)
    ctx.font      = 'bold 14px monospace'
    ctx.fillText(`BEST: ${zeroPad(highScore, 5)}`, cx, cy)
  }

  // Retry button
  drawMenuButton(ctx, cx - 110, cy + 40, 200, 44, '↺  RETRY', hovRetry, COLORS.uiTitle)
  // Menu button
  drawMenuButton(ctx, cx + 10,  cy + 40, 200, 44, '⌂  MENU',  hovMenu,  '#4a4a6a')

  ctx.restore()
}

function drawMenuButton(ctx, x, y, w, h, label, hovered, normalColor) {
  ctx.fillStyle = hovered ? lightenHex(normalColor, 0.15) : normalColor
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = hovered ? '#8ef' : lightenHex(normalColor, 0.3)
  ctx.lineWidth   = 2
  ctx.strokeRect(x, y, w, h)
  ctx.fillStyle = COLORS.white
  ctx.font      = 'bold 18px monospace'
  ctx.fillText(label, x + w / 2, y + 28)
}

// ─── Pause ────────────────────────────────────────────────────────────────────

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  ctx.save()
  ctx.textAlign = 'center'
  ctx.fillStyle = COLORS.uiTitle
  ctx.font      = 'bold 40px monospace'
  ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2 - 10)
  ctx.fillStyle = hexToRgba('#fff', 0.5)
  ctx.font      = 'bold 14px monospace'
  ctx.fillText('Press P to resume', CANVAS_W / 2, CANVAS_H / 2 + 24)
  ctx.restore()
}

// ─── Hit helpers ──────────────────────────────────────────────────────────────

// Geometry helper for game-over button hit detection
function isGameOverRetryHit(x, y) {
  const cx = CANVAS_W / 2, cy = CANVAS_H / 2
  return x >= cx - 110 && x <= cx + 90 && y >= cy + 40 && y <= cy + 84
}
function isGameOverMenuHit(x, y) {
  const cx = CANVAS_W / 2, cy = CANVAS_H / 2
  return x >= cx + 10 && x <= cx + 210 && y >= cy + 40 && y <= cy + 84
}
function isMenuStartHovered(x, y) {
  return isMenuStartHit(x, y)
}
