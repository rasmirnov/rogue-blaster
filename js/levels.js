// levels.js — level configurations and wave spawn queue builder

const LEVELS = [
  {
    id: 1,
    bgColor:      LEVEL_BG_COLORS[0],
    playerHpRestore: 35,
    waves: [
      { count: 6,  types: ['runner','runner','runner','runner','runner','runner'],
        spawnInterval: 2.0 },
      { count: 9,  types: ['runner','runner','runner','runner','dart','dart','runner','runner','dart'],
        spawnInterval: 1.8 },
      { count: 11, types: ['runner','runner','dart','runner','dart','runner','runner','dart','runner','runner','dart'],
        spawnInterval: 1.5 },
    ],
  },
  {
    id: 2,
    bgColor:      LEVEL_BG_COLORS[1],
    playerHpRestore: 30,
    waves: [
      { count: 8,  types: ['runner','runner','tank','runner','runner','dart','runner','tank'],
        spawnInterval: 1.8 },
      { count: 10, types: ['dart','runner','splitter','dart','runner','dart','splitter','runner','dart','runner'],
        spawnInterval: 1.5 },
      { count: 12, types: ['runner','tank','dart','runner','splitter','tank','dart','runner','splitter','runner','tank','dart'],
        spawnInterval: 1.2 },
    ],
  },
  {
    id: 3,
    bgColor:      LEVEL_BG_COLORS[2],
    playerHpRestore: 25,
    waves: [
      { count: 10, types: ['splitter','runner','dart','dart','splitter','runner','dart','splitter','runner','dart'],
        spawnInterval: 1.5 },
      { count: 12, types: ['tank','bomber','runner','tank','runner','bomber','dart','tank','runner','bomber','runner','tank'],
        spawnInterval: 1.3 },
      { count: 14, types: ['splitter','bomber','dart','tank','runner','splitter','bomber','dart','tank','runner','splitter','bomber','dart','tank'],
        spawnInterval: 1.0 },
    ],
  },
  {
    id: 4,
    bgColor:      LEVEL_BG_COLORS[3],
    playerHpRestore: 20,
    waves: [
      { count: 12, types: ['runner','dart','splitter','tank','runner','bomber','dart','splitter','runner','tank','dart','bomber'],
        spawnInterval: 1.3 },
      { count: 14, types: ['tank','splitter','bomber','runner','dart','tank','splitter','bomber','runner','dart','tank','splitter','bomber','runner'],
        spawnInterval: 1.1 },
      { count: 16, types: ['splitter','bomber','tank','dart','runner','splitter','bomber','tank','dart','runner','splitter','bomber','tank','dart','runner','tank'],
        spawnInterval: 0.9 },
    ],
  },
  {
    id: 5,
    bgColor:      LEVEL_BG_COLORS[4],
    playerHpRestore: 0,
    waves: [
      { count: 14, types: ['tank','tank','bomber','splitter','dart','runner','tank','bomber','splitter','dart','runner','tank','bomber','splitter'],
        spawnInterval: 1.1 },
      { count: 16, types: ['bomber','tank','splitter','dart','runner','bomber','tank','splitter','dart','runner','bomber','tank','splitter','dart','runner','bomber'],
        spawnInterval: 0.9 },
      { count: 20, types: ['tank','bomber','splitter','dart','runner','tank','bomber','splitter','dart','runner','tank','bomber','splitter','dart','runner','tank','bomber','splitter','dart','runner'],
        spawnInterval: 0.7 },
    ],
  },
]

// Build a shuffled spawn queue array from a wave config
function buildSpawnQueue(waveConfig) {
  return shuffle([...waveConfig.types])
}

// Get level config (1-indexed)
function getLevel(levelId) {
  return LEVELS[Math.min(levelId, LEVELS.length) - 1]
}

// Get wave config within a level (1-indexed)
function getWave(levelId, waveId) {
  const level = getLevel(levelId)
  return level.waves[Math.min(waveId, level.waves.length) - 1]
}

function getTotalLevels() {
  return LEVELS.length
}

function getWavesPerLevel(levelId) {
  return getLevel(levelId).waves.length
}
