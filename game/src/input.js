// Pointer and keyboard state, in the canvas's virtual coordinates (theme.js W and H), so the
// renderer and its hit boxes never deal with window sizes.
export class Input {
  constructor(canvas, W, H) {
    this.canvas = canvas;
    this.W = W;
    this.H = H;
    this.x = -1;
    this.y = -1;
    this.down = false;
    this.clicks = [];
    this.keys = new Set();
  }

  setPointer(x, y, down) {
    this.x = x;
    this.y = y;
    if (down) this.down = true;
  }

  release() {
    this.down = false;
  }

  over(x, y, w, h) {
    return this.x >= x && this.x <= x + w && this.y >= y && this.y <= y + h;
  }

  endFrame() {
    this.clicks.length = 0;
  }
}
