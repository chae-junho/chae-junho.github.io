class FitRow {
  constructor(row, { fitClass, slack = 0.97, smallest = 0.5 }) {
    this.row = row;
    this.fitClass = fitClass;
    this.slack = slack;
    this.smallest = smallest;
  }

  start() {
    this.row.classList.add(this.fitClass);
    window.addEventListener('resize', () => this.fit());
    window.addEventListener('load', () => this.fit());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this.fit());
    }
    this.fit();
  }

  natural() {
    const parts = Array.from(this.row.children);
    const gap = parseFloat(getComputedStyle(this.row).columnGap) || 0;
    return parts.reduce((sum, part) => sum + part.offsetWidth, 0) + gap * Math.max(0, parts.length - 1);
  }

  fit() {
    this.row.style.removeProperty('font-size');
    const room = this.row.clientWidth;
    if (!room || this.natural() <= room) {
      return;
    }
    const base = parseFloat(getComputedStyle(this.row).fontSize);
    for (let step = 0; step < 3; step += 1) {
      const natural = this.natural();
      if (natural <= room) {
        return;
      }
      const size = parseFloat(getComputedStyle(this.row).fontSize);
      this.row.style.fontSize = Math.max(base * this.smallest, (size * room * this.slack) / natural) + 'px';
    }
  }
}
