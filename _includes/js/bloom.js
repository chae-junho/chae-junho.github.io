class Bloom {
  constructor(screen, blocks, { root = document.documentElement, attribute = 'data-bloom', length = 1150, step = 24 } = {}) {
    this.screen = screen;
    this.blocks = blocks.filter((block) => !blocks.some((other) => other !== block && other.contains(block)));
    this.root = root;
    this.attribute = attribute;
    this.length = length;
    this.step = step;
    this.paper = Array.from(screen.querySelectorAll('.welcome__paper')).filter((paper) => paper.offsetHeight)[0];
    this.flights = [];
    this.animations = [];
    this.interruptions = ['resize', 'scroll', 'wheel', 'touchmove', 'keydown'];
    this.finish = this.finish.bind(this);
  }

  static supported() {
    return Boolean(Element.prototype.animate && Element.prototype.getAnimations) && !Motion.prefersReducedMotion();
  }

  static box(element) {
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, width: box.width, height: box.height };
  }

  static words(element) {
    const range = document.createRange();
    range.selectNodeContents(element);
    return Bloom.box(range);
  }

  static find(element, text) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const start = walker.currentNode.data.indexOf(text);
      if (start >= 0) {
        const range = document.createRange();
        range.setStart(walker.currentNode, start);
        range.setEnd(walker.currentNode, start + text.length);
        return Bloom.box(range);
      }
    }
    return null;
  }

  static shift(x, y, width, height = width) {
    return 'translate(' + x + 'px, ' + y + 'px) scale(' + width + ', ' + height + ')';
  }

  run(done) {
    this.done = done;
    this.spring = Motion.supportsSpring() ? Motion.curve('spring-soft') : 'cubic-bezier(0.22, 1, 0.36, 1)';
    this.bounce = Motion.supportsSpring() ? Motion.curve('spring') : 'cubic-bezier(0.34, 1.4, 0.64, 1)';
    this.ease = Motion.curve('ease');
    this.part = (name) => this.paper.querySelector('.welcome__' + name);
    this.plan();
    this.root.setAttribute(this.attribute, '');
    this.animations = this.flights.map(({ element, frames, options }) => element.animate(frames, Object.assign({ fill: 'both' }, options)));
    this.interruptions.forEach((name) => window.addEventListener(name, this.finish, { passive: true }));
    Promise.all(this.animations.map((animation) => animation.finished)).then(this.finish, () => {});
  }

  fly(element, frames, options) {
    this.flights.push({ element, frames, options });
  }

  visible(selector) {
    return Array.from(document.querySelectorAll(selector)).filter((element) => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight && getComputedStyle(element).visibility !== 'hidden';
    });
  }

  plan() {
    const [thick, thin] = Array.from(this.paper.querySelectorAll('.welcome__rule'));
    this.visible('.nav-glass').forEach((element) => this.open(element, thick, thin));
    this.visible('.masthead .visible-links, .masthead .nav-page.is-active').forEach((element) => this.appear(element, 330));
    this.visible('.nav-indicator, .greedy-nav > button').forEach((element) => this.appear(element, 420));
    this.visible('.lang-switch__icon, .lang-switch__group, .accent-picker').forEach((element, index) => this.pop(element, 300 + index * 50, 0.84));
    this.blocks.filter((block) => block.matches('.author__avatar')).forEach((block) => this.melt(block, this.part('hand'), 0));
    this.blocks.filter((block) => block.matches('.author__name')).forEach((block) => this.glide(block, this.part('author'), 20));
    this.blocks.filter((block) => block.matches('.author__bio')).forEach((block) => this.glide(block, this.part('place'), 40));
    this.visible('.author__urls_sm a').forEach((element, index) => this.pop(element, 260 + index * 45));
    const center = Bloom.box(this.paper);
    this.blocks
      .filter((block) => !this.moves(block))
      .map((element) => ({ element, box: Bloom.box(element) }))
      .sort((first, second) => Math.hypot(first.box.x - center.x, first.box.y - center.y) - Math.hypot(second.box.x - center.x, second.box.y - center.y))
      .forEach((block, index) => this.spread(block, center, 170 + Math.min(index, 14) * this.step));
    this.dissolve([thick, thin, this.part('hand'), this.part('author'), this.part('place')].filter((source) => !this.moves(source)));
  }

  moves(element) {
    return this.flights.some((flight) => flight.element === element);
  }

  open(element, thick, thin) {
    const box = Bloom.box(element);
    const top = Bloom.box(thick);
    const bottom = Bloom.box(thin);
    const travel = { duration: this.length, easing: this.spring };
    this.fly(element, { transform: [Bloom.shift(top.x - box.x, top.y - box.y, top.width / box.width, top.height / box.height), 'none'] }, travel);
    this.fly(element, { backgroundColor: [Dom.token('accent'), getComputedStyle(element).backgroundColor] }, { duration: 460, delay: 60, easing: this.ease });
    this.fly(thick, { opacity: [0, 0] }, { duration: 1 });
    this.fly(thin, { transform: ['none', Bloom.shift(box.x - bottom.x, box.y + box.height / 2 - bottom.y, box.width / bottom.width * 0.94, 1)] }, travel);
    this.fly(thin, { opacity: [1, 0] }, { duration: 280, delay: 40, easing: this.ease });
  }

  appear(element, wait) {
    this.fly(element, { opacity: [0, getComputedStyle(element).opacity] }, { duration: 420, delay: wait, easing: this.ease });
  }

  pop(element, wait, size = 0.5) {
    this.fly(element, { transform: ['scale(' + size + ')', 'none'] }, { duration: 800, delay: wait, easing: this.bounce });
    this.appear(element, wait);
  }

  melt(element, source, wait) {
    const from = Bloom.box(source);
    const to = Bloom.box(element.querySelector('img') || element);
    const size = from.height / to.height;
    const travel = { duration: this.length, delay: wait, easing: this.spring };
    const own = Bloom.box(element);
    this.fly(element, { transform: [Bloom.shift(from.x - own.x - (to.x - own.x) * size, from.y - own.y - (to.y - own.y) * size, size), 'none'] }, travel);
    this.fly(element, { opacity: [0, 1] }, { duration: 260, delay: wait + 60, easing: this.ease });
    this.fly(source, { transform: ['none', Bloom.shift(to.x - from.x, to.y - from.y, 1 / size)] }, travel);
    this.fly(source, { opacity: [1, 0], filter: ['blur(0)', 'blur(3px)'] }, { duration: 260, delay: wait + 60, easing: this.ease });
  }

  glide(element, source, wait) {
    const from = Bloom.words(source);
    const own = Bloom.box(element);
    const exact = Bloom.find(element, source.textContent.trim());
    const to = exact || Bloom.words(element);
    const size = exact ? from.height / to.height : Math.min(1.25, from.height / parseFloat(getComputedStyle(element).lineHeight));
    const travel = { duration: this.length, delay: wait, easing: this.spring };
    this.fly(element, { transform: [Bloom.shift(from.x - own.x - (to.x - own.x) * size, from.y - own.y - (to.y - own.y) * size, size), 'none'] }, travel);
    this.fly(element, { opacity: [0, 1] }, { duration: 300, delay: wait + 120, easing: this.ease });
    this.fly(source, { transform: ['none', Bloom.shift(to.x - from.x, to.y - from.y, 1 / size)] }, travel);
    this.fly(source, { opacity: [1, 0] }, { duration: exact ? 200 : 300, delay: wait + (exact ? 320 : 100), easing: this.ease });
  }

  spread({ element, box }, center, wait) {
    const pull = 0.2;
    this.fly(element, { transform: [Bloom.shift((center.x - box.x) * pull, (center.y - box.y) * pull, 0.93), 'none'] }, { duration: this.length, delay: wait, easing: this.spring });
    this.fly(element, { opacity: [0, getComputedStyle(element).opacity] }, { duration: 460, delay: wait + 30, easing: this.ease });
  }

  dissolve(alone) {
    const leave = (element, frames, wait) => element && this.fly(element, Object.assign({ opacity: [1, 0] }, frames), { duration: 300, delay: wait, easing: this.ease });
    leave(this.part('title-words'), { transform: ['none', 'scale(1.12)'], filter: ['blur(0)', 'blur(8px)'] }, 0);
    leave(this.part('heading'), { transform: ['none', 'scale(1.08)'], filter: ['blur(0)', 'blur(6px)'] }, 20);
    leave(this.part('abstract'), { transform: ['none', 'scale(1.08)'], filter: ['blur(0)', 'blur(6px)'] }, 40);
    leave(this.screen.querySelector('.welcome__stamp'), {}, 0);
    alone.forEach((element) => leave(element, {}, 0));
  }

  clear() {
    this.interruptions.forEach((name) => window.removeEventListener(name, this.finish));
    this.animations.forEach((animation) => animation.cancel());
    this.root.removeAttribute(this.attribute);
  }

  finish() {
    if (!this.done) {
      return;
    }
    const done = this.done;
    this.done = null;
    done();
    this.clear();
  }
}
