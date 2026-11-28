// Keyboard + pointer input. Edge-triggered actions (jump/dash/hide) are
// consumed by the game loop each frame so one press is exactly one action.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered, cleared by consume()
    this.onKey = null; // (code) => void, for Enter/P/R/M handled by main
    this.canvas = canvas;
    this._down = (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.keys.add(e.code);
        this.pressed.add(e.code);
      }
      if (this.onKey) this.onKey(e.code);
    };
    this._up = (e) => this.keys.delete(e.code);
    this._blur = () => {
      this.keys.clear();
      this.pressed.clear();
    };
    this._pointer = (e) => {
      e.preventDefault();
      this.pressed.add('PointerJump');
      if (this.onKey) this.onKey('PointerJump');
    };
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    window.addEventListener('blur', this._blur);
    canvas.addEventListener('pointerdown', this._pointer);
  }

  down(code) {
    return this.keys.has(code);
  }

  // True once per physical press; the game loop consumes it.
  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  consume() {
    this.pressed.clear();
  }

  get jumpPressed() {
    return this.wasPressed('Space', 'ArrowUp', 'KeyW', 'PointerJump');
  }

  get dashPressed() {
    return this.wasPressed('ShiftLeft', 'ShiftRight', 'KeyX');
  }

  get hideHeld() {
    return this.down('ArrowDown') || this.down('KeyS');
  }

  get hidePressed() {
    return this.wasPressed('ArrowDown', 'KeyS');
  }
}
