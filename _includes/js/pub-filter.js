class PubFilter {
  constructor(bar, list, { shownClass = null, fadeDuration = 200, shortDuration = 420, springDuration = 850, step = 45 } = {}) {
    this.bar = bar;
    this.list = list;
    this.buttons = Array.from(bar.querySelectorAll('button[data-filter]'));
    this.rows = Array.from(list.children).map((element) => ({
      element,
      roles: (element.getAttribute('data-roles') || '').split(' ').filter(Boolean),
    }));
    this.thumb = new SegmentThumb(bar, { className: 'pub-filter__thumb', slidingClass: 'pub-filter--slide' });
    this.shownClass = shownClass;
    this.fadeDuration = fadeDuration;
    this.shortDuration = shortDuration;
    this.springDuration = springDuration;
    this.step = step;
    this.current = 'all';
    this.leaving = [];
    this.animations = [];
    this.run = 0;
  }

  static createAll(root, options) {
    return Array.from(root.querySelectorAll('.pub-filter')).map((bar) => {
      const list = document.getElementById(bar.getAttribute('aria-controls'));
      return list ? new PubFilter(bar, list, options) : null;
    }).filter(Boolean);
  }

  static animated() {
    return Boolean(Element.prototype.animate) && !Motion.prefersReducedMotion();
  }

  start() {
    this.thumb.start();
    this.rows.forEach((row) => {
      row.element.hidden = false;
    });
    this.press(this.current);
    this.buttons.forEach((button) => {
      button.addEventListener('click', () => this.choose(button.getAttribute('data-filter')));
    });
  }

  choose(key) {
    const next = key === this.current ? 'all' : key;
    if (next === this.current) {
      return;
    }
    this.current = next;
    this.press(next);
    this.apply(next);
  }

  press(key) {
    this.buttons.forEach((button) => {
      button.setAttribute('aria-pressed', button.getAttribute('data-filter') === key ? 'true' : 'false');
    });
    this.thumb.slide();
  }

  matches(row, key) {
    return key === 'all' || row.roles.indexOf(key) >= 0;
  }

  parts(row, cells) {
    return cells ? Array.from(row.element.children) : [row.element];
  }

  apply(key) {
    const cells = getComputedStyle(this.list).display === 'grid';
    if (cells && key !== 'all') {
      this.lockColumn();
    }
    if (!PubFilter.animated()) {
      this.settle();
      this.rows.forEach((row) => {
        row.element.hidden = !this.matches(row, key);
      });
      this.unlockColumn(key);
      return;
    }
    const before = new Map();
    this.rows.filter((row) => !row.element.hidden).forEach((row) => {
      this.parts(row, cells).forEach((part) => {
        before.set(part, { rect: part.getBoundingClientRect(), opacity: parseFloat(getComputedStyle(part).opacity) });
      });
    });
    const from = this.list.getBoundingClientRect().height;
    this.settle();
    const shown = this.rows.filter((row) => !row.element.hidden);
    const leaving = shown.filter((row) => !this.matches(row, key));
    const staying = shown.filter((row) => this.matches(row, key));
    const entering = this.rows.filter((row) => row.element.hidden && this.matches(row, key));
    const origin = this.list.getBoundingClientRect();
    this.leaving = leaving.map((row) => ({ row, parts: this.parts(row, cells) }));
    this.leaving.forEach(({ parts }) => parts.forEach((part) => this.lift(part, before.get(part).rect, origin)));
    entering.forEach((row) => {
      row.element.hidden = false;
      if (this.shownClass) {
        this.parts(row, cells).forEach((part) => part.classList.add(this.shownClass));
      }
    });
    this.unlockColumn(key);
    const to = this.list.getBoundingClientRect().height;
    const spring = this.timing();
    const run = ++this.run;
    this.clip();
    this.animations.push(this.list.animate({ height: [from + 'px', to + 'px'] }, spring));
    this.leaving.forEach(({ parts }) => parts.forEach((part) => {
      this.animations.push(part.animate({ opacity: [before.get(part).opacity, 0] }, { duration: this.fadeDuration, easing: Motion.curve('ease'), fill: 'forwards' }));
    }));
    staying.forEach((row) => this.parts(row, cells).forEach((part) => this.move(part, before.get(part), spring)));
    entering.forEach((row, index) => this.parts(row, cells).forEach((part) => {
      this.animations.push(part.animate(
        { opacity: [0, 1], transform: ['translateY(0.6rem)', 'none'] },
        Object.assign({}, spring, { delay: this.fadeDuration * 0.6 + Math.min(index, 6) * this.step, fill: 'backwards' })
      ));
    }));
    Promise.all(this.animations.map((animation) => animation.finished)).then(() => {
      if (run === this.run) {
        this.settle();
      }
    }, () => {});
  }

  lockColumn() {
    if (this.list.style.gridTemplateColumns) {
      return;
    }
    const style = getComputedStyle(this.list);
    const first = parseFloat(style.gridTemplateColumns);
    const size = parseFloat(style.fontSize);
    if (first > 0 && size > 0) {
      this.list.style.gridTemplateColumns = first / size + 'em minmax(0, 1fr)';
    }
  }

  unlockColumn(key) {
    if (key === 'all') {
      this.list.style.removeProperty('grid-template-columns');
    }
  }

  timing() {
    if (Motion.supportsSpring()) {
      return { duration: this.springDuration, easing: Motion.curve('spring') };
    }
    return { duration: this.shortDuration, easing: Motion.curve('ease') };
  }

  lift(part, rect, origin) {
    part.style.position = 'absolute';
    part.style.top = rect.top - origin.top - this.list.clientTop + 'px';
    part.style.left = rect.left - origin.left - this.list.clientLeft + 'px';
    part.style.width = rect.width + 'px';
    part.style.margin = '0';
    part.style.boxSizing = 'border-box';
    part.style.pointerEvents = 'none';
  }

  drop(part) {
    ['position', 'top', 'left', 'width', 'margin', 'box-sizing', 'pointer-events'].forEach((name) => part.style.removeProperty(name));
  }

  move(part, first, spring) {
    const last = part.getBoundingClientRect();
    const dx = first.rect.left - last.left;
    const dy = first.rect.top - last.top;
    const frames = {};
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
      frames.transform = ['translate(' + dx + 'px, ' + dy + 'px)', 'none'];
    }
    if (first.opacity < 1) {
      frames.opacity = [first.opacity, 1];
    }
    if (Object.keys(frames).length) {
      this.animations.push(part.animate(frames, spring));
    }
  }

  clip() {
    const clips = window.CSS && CSS.supports && CSS.supports('overflow', 'clip');
    this.list.style.overflow = clips ? 'clip' : 'hidden';
    if (clips) {
      this.list.style.overflowClipMargin = '0.5em';
    }
  }

  settle() {
    this.animations.forEach((animation) => animation.cancel());
    this.animations = [];
    this.leaving.forEach(({ row, parts }) => {
      row.element.hidden = true;
      parts.forEach((part) => this.drop(part));
    });
    this.leaving = [];
    this.list.style.removeProperty('overflow');
    this.list.style.removeProperty('overflow-clip-margin');
  }
}
