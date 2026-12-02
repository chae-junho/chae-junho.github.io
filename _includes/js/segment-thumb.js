class SegmentThumb {
  constructor(group, { className, slidingClass }) {
    this.group = group;
    this.slidingClass = slidingClass;
    this.element = document.createElement('span');
    this.element.className = className;
    this.element.setAttribute('aria-hidden', 'true');
    this.placed = false;
  }

  start() {
    this.group.insertBefore(this.element, this.group.firstChild);
    window.addEventListener('resize', () => this.slide());
    window.addEventListener('load', () => this.slide());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this.slide());
    }
  }

  slide() {
    const active = this.group.querySelector('button[aria-pressed="true"]');
    if (!active || !active.offsetWidth) {
      return;
    }
    const apply = () => {
      this.element.style.width = active.offsetWidth + 'px';
      this.element.style.height = active.offsetHeight + 'px';
      this.element.style.transform = 'translate(' + active.offsetLeft + 'px, ' + active.offsetTop + 'px)';
    };
    if (this.placed) {
      apply();
      return;
    }
    this.group.classList.add(this.slidingClass);
    Dom.withoutTransition(this.element, apply);
    this.placed = true;
  }
}
