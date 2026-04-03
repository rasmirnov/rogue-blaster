// constants.js — all magic numbers and config

const CANVAS_W = 960
const CANVAS_H = 540

const COLORS = {
  bg:          '#1a1a2e',
  grid:        '#1f2040',
  player:      '#4af',
  playerHead:  '#5bf',
  playerGun:   '#888',
  playerLegs:  '#36b',
  bullet:      '#ffe44d',
  bulletTrail: '#ff8800',
  hpGreen:     '#3d9',
  hpYellow:    '#fd3',
  hpRed:       '#f44',
  hpBg:        '#333',
  uiBg:        'rgba(0,0,0,0.6)',
  uiText:      '#eee',
  uiTitle:     '#4af',
  uiHighlight: '#ff8',
  white:       '#fff',
  runner:      '#e44',
  tank:        '#a33',
  dart:        '#fa0',
  splitter:    '#b4f',
  bomber:      '#f80',
  explosion:   '#f60',
}

const LEVEL_BG_COLORS = [
  '#1a1a2e', // level 1 — dark navy
  '#16213e', // level 2 — deep blue
  '#0f3460', // level 3 — navy blue
  '#1a0a2e', // level 4 — dark purple
  '#2e0a0a', // level 5 — dark red
]

const PLAYER_CONFIG = {
  speed:       180,
  hp:          100,
  fireRate:    0.18,
  bulletSpeed: 520,
  damage:      25,
  width:       20,
  height:      20,
  invincibleDuration: 0.8,
  flashDuration:      0.15,
}

const BULLET_CONFIG = {
  speed:       520,
  lifetime:    1.4,
  width:       8,
  height:      3,
  trailLength: 8,
}

const ENEMY_CONFIGS = {
  runner: {
    hp: 40, speed: 130, damage: 12, scoreValue: 10,
    color: COLORS.runner, width: 18, height: 18,
    deathDuration: 0.4,
  },
  tank: {
    hp: 200, speed: 55, damage: 25, scoreValue: 30,
    color: COLORS.tank, width: 28, height: 28,
    deathDuration: 0.8,
    fireRate: 3.0, projectileSpeed: 180, projectileDamage: 20,
    fireRange: 300,
  },
  dart: {
    hp: 20, speed: 260, damage: 8, scoreValue: 15,
    color: COLORS.dart, width: 12, height: 12,
    deathDuration: 0.2,
  },
  splitter: {
    hp: 80, speed: 90, damage: 15, scoreValue: 25,
    color: COLORS.splitter, width: 22, height: 22,
    deathDuration: 0.5,
  },
  bomber: {
    hp: 60, speed: 70, damage: 0, scoreValue: 20,
    color: COLORS.bomber, width: 20, height: 20,
    deathDuration: 0.3,
    approachRange: 120,
    escapeRange:   160,
    fuseTime:      1.5,
    explodeRadius: 90,
    explodeDamage: 50,
  },
  // mini runner spawned by splitter death
  mini_runner: {
    hp: 20, speed: 150, damage: 6, scoreValue: 5,
    color: '#e77', width: 12, height: 12,
    deathDuration: 0.3,
  },
}

const WAVE_COMPLETE_DURATION = 2.0
