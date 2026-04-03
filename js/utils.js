// utils.js — math helpers and collision utilities

function lerp(a, b, t) {
  return a + (b - a) * t
}

function dist(x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  return Math.sqrt(dx * dx + dy * dy)
}

function dist2(x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  return dx * dx + dy * dy
}

function normalize(dx, dy) {
  const len = Math.sqrt(dx * dx + dy * dy)
  if (len === 0) return { x: 0, y: 0 }
  return { x: dx / len, y: dy / len }
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val))
}

function randRange(min, max) {
  return min + Math.random() * (max - min)
}

function randInt(min, max) {
  return Math.floor(randRange(min, max + 1))
}

function randChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// AABB collision check — both entities need x, y (center), width, height
function aabbCollide(a, b) {
  const aHW = a.width  / 2
  const aHH = a.height / 2
  const bHW = b.width  / 2
  const bHH = b.height / 2
  return (
    Math.abs(a.x - b.x) < aHW + bHW &&
    Math.abs(a.y - b.y) < aHH + bHH
  )
}

// Get random spawn position just off screen edges
function randomEdgePosition() {
  const margin = 32
  const edge = randInt(0, 3)
  switch (edge) {
    case 0: return { x: randRange(0, CANVAS_W), y: -margin }
    case 1: return { x: CANVAS_W + margin,      y: randRange(0, CANVAS_H) }
    case 2: return { x: randRange(0, CANVAS_W), y: CANVAS_H + margin }
    case 3: return { x: -margin,                y: randRange(0, CANVAS_H) }
  }
}

// Parse hex color to rgba string with alpha
function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

// Pad number with leading zeros
function zeroPad(n, len) {
  return String(Math.floor(n)).padStart(len, '0')
}
