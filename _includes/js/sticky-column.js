class StickyColumn {
  constructor(column, { wideQuery, watched, slack = 1, margin = 8, fillClass = 'sidebar--fill', briefClass = 'sidebar--brief', tallClass = 'sidebar--tall', measureClass = 'sidebar--measuring' }) {
    this.column = column;
    this.wide = window.matchMedia(wideQuery);
    this.watched = watched;
    this.slack = slack;
    this.margin = margin;
    this.fillClass = fillClass;
    this.briefClass = briefClass;
    this.tallClass = tallClass;
    this.measureClass = measureClass;
  }

  start() {
    window.addEventListener('resize', () => this.update());
    window.addEventListener('load', () => this.update());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this.update());
    }
    if (window.ResizeObserver) {
      const watch = new ResizeObserver(() => this.update());
      [this.column, this.column.querySelector(this.watched)].filter(Boolean).forEach((element) => watch.observe(element));
    }
    this.update();
  }

  fits() {
    const last = this.column.lastElementChild;
    return last.offsetTop + last.offsetHeight <= this.column.clientHeight + this.slack;
  }

  update() {
    const classes = this.column.classList;
    classes.remove(this.fillClass, this.briefClass, this.tallClass);
    this.column.style.removeProperty('top');
    if (!this.wide.matches) {
      return;
    }
    classes.add(this.fillClass, this.measureClass);
    if (!this.fits()) {
      classes.add(this.briefClass);
    }
    if (!this.fits()) {
      classes.remove(this.fillClass);
      classes.add(this.tallClass);
      this.column.style.top = window.innerHeight - this.column.offsetHeight - this.margin + 'px';
    }
    classes.remove(this.measureClass);
  }
}
