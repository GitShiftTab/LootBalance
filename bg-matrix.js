class SymbolStarfieldBackground {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ+*#%@&';
    this.cellSize = 11;
    this.grid = [];
    this.stars = [];
    this.cols = 0;
    this.rows = 0;
    this.lastCharTick = 0;

    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);

    window.addEventListener('resize', this.resize);
    this.resize();
    requestAnimationFrame(this.animate);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.cols = Math.ceil(this.width / this.cellSize);
    this.rows = Math.ceil(this.height / this.cellSize);

    this.buildStars();
    this.buildGrid();
  }

  buildStars() {
    this.stars = [];
    const centerWidth = Math.min(1080, this.width * 0.72);
    const sideWidth = (this.width - centerWidth) / 2;
    if (sideWidth < 40) return;

    // Размещаем звёзды в левой и правой боковых зонах как на референсе
    const leftZones = [
      { x: sideWidth * 0.42, y: this.height * 0.14, r: 68, rot: -0.2 },
      { x: sideWidth * 0.72, y: this.height * 0.32, r: 46, rot: 0.25 },
      { x: sideWidth * 0.26, y: this.height * 0.50, r: 74, rot: 0.1 },
      { x: sideWidth * 0.65, y: this.height * 0.70, r: 58, rot: -0.15 },
      { x: sideWidth * 0.34, y: this.height * 0.89, r: 64, rot: 0.2 }
    ];

    const rightBase = this.width - sideWidth;
    const rightZones = [
      { x: rightBase + sideWidth * 0.58, y: this.height * 0.12, r: 72, rot: 0.18 },
      { x: rightBase + sideWidth * 0.28, y: this.height * 0.30, r: 48, rot: -0.22 },
      { x: rightBase + sideWidth * 0.68, y: this.height * 0.49, r: 70, rot: -0.1 },
      { x: rightBase + sideWidth * 0.35, y: this.height * 0.69, r: 62, rot: 0.2 },
      { x: rightBase + sideWidth * 0.62, y: this.height * 0.88, r: 66, rot: -0.16 }
    ];

    this.stars = [...leftZones, ...rightZones];
  }

  isInsideStar(px, py) {
    for (const s of this.stars) {
      const dx = px - s.x;
      const dy = py - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist > s.r) continue;

      const angle = Math.atan2(dy, dx) - s.rot + Math.PI / 2;
      // Полярное уравнение 5-конечной звезды
      const sector = ((angle % ((Math.PI * 2) / 5)) + (Math.PI * 2) / 5) % ((Math.PI * 2) / 5);
      const halfSector = Math.PI / 5;
      const distFromTip = Math.abs(sector - halfSector) / halfSector;
      const starRadius = s.r * (0.42 + 0.58 * distFromTip);

      if (dist <= starRadius) {
        return true;
      }
    }
    return false;
  }

  buildGrid() {
    this.grid = [];
    for (let r = 0; r < this.rows; r++) {
      const row = [];
      for (let c = 0; c < this.cols; c++) {
        const x = c * this.cellSize + this.cellSize / 2;
        const y = r * this.cellSize + this.cellSize / 2;
        row.push({
          x,
          y,
          char: this.randomChar(),
          inStar: this.isInsideStar(x, y),
          phase: (c * 0.17 + r * 0.11) + Math.random() * 1.4
        });
      }
      this.grid.push(row);
    }
  }

  randomChar() {
    return this.chars[Math.floor(Math.random() * this.chars.length)];
  }

  getShimmerColor(phase, timeSec, inStar) {
    // Плавный перелив: золото -> янтарь -> бирюза -> фиолетовый -> золото
    const t = (timeSec * 0.55 + phase * 0.35) % 4;
    const palette = [
      [245, 185, 66],  // золото
      [255, 132, 56],  // янтарь
      [76, 201, 240],  // ледяной голубой
      [168, 108, 255]  // фиолетовый
    ];
    const idx = Math.floor(t);
    const nextIdx = (idx + 1) % palette.length;
    const frac = t - idx;

    const r = Math.round(palette[idx][0] + (palette[nextIdx][0] - palette[idx][0]) * frac);
    const g = Math.round(palette[idx][1] + (palette[nextIdx][1] - palette[idx][1]) * frac);
    const b = Math.round(palette[idx][2] + (palette[nextIdx][2] - palette[idx][2]) * frac);

    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.4 + phase * 2.0);
    const alpha = inStar ? 0.38 + pulse * 0.55 : 0.06 + pulse * 0.09;
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  }

  animate(timestamp) {
    const timeSec = timestamp * 0.001;
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    // Периодически обновляем часть символов как живую матрицу
    if (timestamp - this.lastCharTick > 110) {
      this.lastCharTick = timestamp;
      for (let i = 0; i < 90; i++) {
        const rr = Math.floor(Math.random() * this.rows);
        const cc = Math.floor(Math.random() * this.cols);
        if (this.grid[rr]?.[cc]) {
          this.grid[rr][cc].char = this.randomChar();
        }
      }
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        this.ctx.fillStyle = this.getShimmerColor(cell.phase, timeSec, cell.inStar);
        this.ctx.fillText(cell.char, cell.x, cell.y);
      }
    }

    requestAnimationFrame(this.animate);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new SymbolStarfieldBackground('symbol-bg-canvas');
});