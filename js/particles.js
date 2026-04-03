// particles.js — particle pool, spawn helpers, update and render

const Particles = {
  pool: [],

  _spawn(type, x, y, opts) {
    const count  = opts.count  || 1
    const colors = opts.colors || ['#fff']
    for (let i = 0; i < count; i++) {
      const life = randRange(opts.lifeMin || 0.2, opts.lifeMax || 0.5)
      const spd  = randRange(opts.spdMin  || 40,  opts.spdMax  || 150)
      const angle = opts.angle !== undefined
        ? opts.angle + randRange(-(opts.spread || Math.PI), opts.spread || Math.PI)
        : randRange(0, Math.PI * 2)
      const size = randRange(opts.sizeMin || 2, opts.sizeMax || 6)
      this.pool.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life,
        maxLife:       life,
        size,
        sizeDecay:     opts.sizeDecay || 1.2,
        color:         randChoice(colors),
        alpha:         1,
        rotation:      randRange(0, Math.PI * 2),
        rotationSpeed: randRange(opts.rotMin || -5, opts.rotMax || 5),
        gravity:       opts.gravity || 0,
        type,
      })
    }
  },

  blood(x, y, enemyColor) {
    this._spawn('blood', x, y, {
      count:   8,
      colors:  [enemyColor, '#700', '#f44'],
      lifeMin: 0.15, lifeMax: 0.4,
      spdMin:  40,   spdMax:  130,
      sizeMin: 2,    sizeMax: 5,
    })
  },

  debris(x, y, enemyColor) {
    this._spawn('debris', x, y, {
      count:   14,
      colors:  [enemyColor, '#fff', '#333'],
      lifeMin: 0.3,  lifeMax: 0.7,
      spdMin:  60,   spdMax:  210,
      sizeMin: 3,    sizeMax: 8,
      rotMin:  -8,   rotMax:  8,
    })
  },

  muzzleFlash(x, y, angle) {
    this._spawn('muzzle_flash', x, y, {
      count:   1,
      colors:  ['#fff'],
      lifeMin: 0.06, lifeMax: 0.09,
      spdMin:  0,    spdMax:  0,
      sizeMin: 12,   sizeMax: 16,
      angle,         spread: 0,
    })
  },

  spark(x, y, angle) {
    this._spawn('spark', x, y, {
      count:   5,
      colors:  ['#ff8', '#fa0', '#fff'],
      lifeMin: 0.1,  lifeMax: 0.3,
      spdMin:  30,   spdMax:  120,
      sizeMin: 1,    sizeMax: 3,
      angle,         spread: Math.PI * 0.6,
    })
  },

  explosion(x, y) {
    this._spawn('explosion', x, y, {
      count:   28,
      colors:  ['#f80', '#f40', '#ff0', '#fff', '#f60'],
      lifeMin: 0.4,  lifeMax: 1.0,
      spdMin:  80,   spdMax:  320,
      sizeMin: 4,    sizeMax: 14,
    })
    // smoke rings
    this._spawn('smoke', x, y, {
      count:   10,
      colors:  ['#555', '#444', '#333'],
      lifeMin: 0.5, lifeMax: 1.1,
      spdMin:  20,  spdMax:  80,
      sizeMin: 8,   sizeMax: 18,
      sizeDecay: 0.3,
    })
  },

  hitSpark(x, y) {
    this._spawn('spark', x, y, {
      count:  4,
      colors: ['#ff8', '#fff'],
      lifeMin: 0.08, lifeMax: 0.2,
      spdMin:  50, spdMax: 150,
      sizeMin: 1,  sizeMax: 3,
    })
  },

  update(dt) {
    for (let i = this.pool.length - 1; i >= 0; i--) {
      const p = this.pool[i]
      p.life -= dt
      if (p.life <= 0) {
        this.pool.splice(i, 1)
        continue
      }
      p.x  += p.vx * dt
      p.y  += p.vy * dt
      p.vy += p.gravity * dt
      // friction
      p.vx *= Math.pow(0.1, dt)
      p.vy *= Math.pow(0.1, dt)
      p.size     = Math.max(0, p.size - p.sizeDecay * dt)
      p.rotation += p.rotationSpeed * dt
      p.alpha     = p.life / p.maxLife
    }
  },

  render(ctx) {
    for (const p of this.pool) {
      ctx.save()
      ctx.globalAlpha = p.alpha
      ctx.translate(Math.floor(p.x), Math.floor(p.y))
      ctx.rotate(p.rotation)
      ctx.fillStyle = p.color

      if (p.type === 'muzzle_flash') {
        ctx.strokeStyle = p.color
        ctx.lineWidth   = 2
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size)
          ctx.stroke()
        }
        // center glow
        ctx.fillStyle = '#fff'
        ctx.fillRect(-3, -3, 6, 6)
      } else {
        const h = Math.max(1, p.size)
        ctx.fillRect(-h / 2, -h / 2, h, h)
      }
      ctx.restore()
    }
  },

  clear() {
    this.pool.length = 0
  },
}
