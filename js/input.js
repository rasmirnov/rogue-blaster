// input.js — keyboard and mouse state snapshot (poll-based, no game logic)

const Input = {
  keys:         {},
  mouseX:       CANVAS_W / 2,
  mouseY:       CANVAS_H / 2,
  mouseDown:    false,
  mouseClicked: false,  // true for exactly one frame after a click
  _canvas:      null,

  init(canvas) {
    this._canvas = canvas

    window.addEventListener('keydown', e => {
      this.keys[e.key] = true
      // prevent arrow keys from scrolling page
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) {
        e.preventDefault()
      }
    })

    window.addEventListener('keyup', e => {
      this.keys[e.key] = false
    })

    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect()
      const scaleX = CANVAS_W / rect.width
      const scaleY = CANVAS_H / rect.height
      this.mouseX = (e.clientX - rect.left) * scaleX
      this.mouseY = (e.clientY - rect.top)  * scaleY
    })

    canvas.addEventListener('mousedown', e => {
      if (e.button === 0) {
        this.mouseDown    = true
        this.mouseClicked = true
      }
    })

    window.addEventListener('mouseup', e => {
      if (e.button === 0) {
        this.mouseDown = false
      }
    })

    // prevent context menu on right-click on canvas
    canvas.addEventListener('contextmenu', e => e.preventDefault())
  },

  // Call at END of each game frame to reset one-frame flags
  endFrame() {
    this.mouseClicked = false
  },

  isDown(...keys) {
    return keys.some(k => !!this.keys[k])
  },

  // Returns normalized movement vector from WASD / arrows
  getMovement() {
    let dx = 0, dy = 0
    if (this.isDown('ArrowUp',    'w', 'W')) dy -= 1
    if (this.isDown('ArrowDown',  's', 'S')) dy += 1
    if (this.isDown('ArrowLeft',  'a', 'A')) dx -= 1
    if (this.isDown('ArrowRight', 'd', 'D')) dx += 1
    const len = Math.sqrt(dx * dx + dy * dy)
    if (len > 0) { dx /= len; dy /= len }
    return { dx, dy }
  },
}
