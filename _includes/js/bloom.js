class Bloom {
  constructor(screen, blocks, { root = document.documentElement, attribute = 'data-bloom', lead = 880, length = 1050, step = 24 } = {}) {
    this.screen = screen;
    this.blocks = blocks.filter((block) => !blocks.some((other) => other !== block && other.contains(block)));
    this.root = root;
    this.attribute = attribute;
    this.lead = lead;
    this.length = length;
    this.step = step;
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

  static textBox(element) {
    const range = document.createRange();
    range.selectNodeContents(element);
    return Bloom.box(range);
  }

  static trace(element, words) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const spots = [];
    let from = 0;
    while (spots.length < words.length && (from || walker.nextNode())) {
      const node = walker.currentNode;
      const word = words[spots.length];
      const start = node.data.indexOf(word, from);
      from = 0;
      if (start >= 0) {
        from = start + word.length;
        range.setStart(node, start);
        range.setEnd(node, from);
        spots.push(Bloom.box(range));
      }
    }
    return spots.length === words.length ? spots : null;
  }

  static without(element, spots) {
    const frame = element.getBoundingClientRect();
    const height = parseFloat(getComputedStyle(element).lineHeight);
    const hole = ({ x, y, width }) => {
      const left = x - width / 2 - frame.left - 0.5;
      const top = y - height / 2 - frame.top;
      return 'M' + left + ' ' + top + 'h' + (width + 1) + 'v' + height + 'h' + -(width + 1) + 'z';
    };
    return 'path(evenodd, "M-9 -9H' + (frame.width + 9) + 'V' + (frame.height + 9) + 'H-9z' + spots.map(hole).join('') + '")';
  }

  static shift(x, y, size) {
    return 'translate(' + x + 'px, ' + y + 'px) scale(' + size + ')';
  }

  static path(from, to, lead) {
    if (Math.abs(to.y - lead.to.y) < to.height / 2) {
      return ['none', Bloom.shift(to.x - from.x, to.y - from.y, to.height / from.height)];
    }
    const mix = (start, end, part) => start + (end - start) * part;
    return Array.from({ length: 13 }, (_, index) => {
      const part = index / 12;
      const size = mix(from.height, to.height, part);
      const place = (axis, bend) => mix(lead.from[axis], lead.to[axis], part) + size * mix((from[axis] - lead.from[axis]) / from.height, (to[axis] - lead.to[axis]) / to.height, bend);
      return Bloom.shift(place('x', part * part) - from.x, place('y', 1 - Math.pow(1 - part, 3)) - from.y, size / from.height);
    });
  }

  run(done) {
    this.done = done;
    this.spring = Motion.supportsSpring() ? Motion.curve('spring-calm') : 'cubic-bezier(0.3, 0.2, 0.1, 1)';
    this.bounce = Motion.supportsSpring() ? Motion.curve('spring') : 'cubic-bezier(0.34, 1.4, 0.64, 1)';
    this.ease = Motion.curve('ease');
    this.plan();
    this.root.setAttribute(this.attribute, '');
    this.animations = this.flights.map(({ element, frames, options }) => element.animate(frames, Object.assign({ fill: 'both' }, options)));
    this.interruptions.forEach((name) => window.addEventListener(name, this.finish, { passive: true }));
    Promise.all(this.animations.map((animation) => animation.finished)).then(this.finish, () => {});
  }

  fly(element, frames, options) {
    this.flights.push({ element, frames, options });
  }

  moves(element) {
    return this.flights.some((flight) => flight.element === element);
  }

  shown(root, selector) {
    return Array.from(root.querySelectorAll(selector)).filter((element) => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight && getComputedStyle(element).visibility !== 'hidden';
    });
  }

  plan() {
    const center = Bloom.box(this.screen.querySelector('.welcome__card'));
    const photo = this.screen.querySelector('.welcome__photo');
    const words = this.shown(this.screen, '.welcome__word');
    this.blocks.filter((block) => block.matches('.author__avatar')).slice(0, 1).forEach((block) => this.carry(photo, block));
    this.blocks.filter((block) => block.matches('.hero__text > p')).some((block) => this.sayInto(words, block));
    this.shown(document, '.masthead .nav-glass, .masthead .nav-indicator, .masthead .visible-links, .masthead .nav-page.is-active, .greedy-nav > button').forEach((element) => this.drop(element, 160));
    this.shown(document, '.author__urls_sm a').forEach((element, index) => this.pop(element, 340 + index * 45, 0.5));
    this.shown(document, '.lang-switch__icon, .lang-switch__group, .accent-picker').forEach((element, index) => this.pop(element, 340 + index * 50, 0.84));
    const rest = this.blocks.filter((block) => !this.moves(block));
    const avatar = this.shown(document, '.sidebar .author__avatar').map(Bloom.box)[0] || center;
    this.spread(rest.filter((block) => !block.closest('.sidebar')), center, 300, 0.2);
    this.spread(rest.filter((block) => block.closest('.sidebar')), avatar, 380, 0.1);
    [photo].concat(words, this.shown(this.screen, '.welcome__hand, .welcome__wish')).filter((element) => !this.moves(element)).forEach((element) => this.dissolve(element));
  }

  travel(element, frames, wait, duration = this.length) {
    this.fly(element, { transform: frames }, { duration, delay: wait, easing: this.spring });
  }

  appear(element, wait, duration = 420) {
    this.fly(element, { opacity: [0, getComputedStyle(element).opacity] }, { duration, delay: wait, easing: this.ease });
  }

  carry(photo, block) {
    const image = block.querySelector('img') || block;
    const own = getComputedStyle(image);
    const from = Bloom.box(photo);
    const to = Bloom.box(image);
    const size = from.width / (to.width - 2 * (parseFloat(own.paddingLeft) + parseFloat(own.borderLeftWidth)));
    this.travel(image, [Bloom.shift(from.x - to.x, from.y - to.y, size), 'none'], 0, this.lead);
    this.travel(photo, ['none', Bloom.shift(to.x - from.x, to.y - from.y, 1 / size)], 0, this.lead);
    this.fly(photo, { opacity: [1, 0] }, { duration: 260, delay: 60, easing: this.ease });
    this.fly(block, { opacity: [1, 1] }, { duration: 1 });
  }

  sayInto(words, block) {
    const spots = Bloom.trace(block, words.map((word) => word.textContent));
    if (!spots) {
      return false;
    }
    const starts = words.map(Bloom.textBox);
    words.forEach((word, index) => this.travel(word, Bloom.path(starts[index], spots[index], { from: starts[0], to: spots[0] }), 50, this.lead));
    const open = Bloom.without(block, spots);
    this.fly(block, { clipPath: [open, open] }, { duration: 1 });
    this.appear(block, 540, 400);
    return true;
  }

  drop(element, wait) {
    this.travel(element, ['translateY(-1.3rem)', 'none'], wait);
    this.appear(element, wait);
  }

  pop(element, wait, size) {
    this.fly(element, { transform: ['scale(' + size + ')', 'none'] }, { duration: 800, delay: wait, easing: this.bounce });
    this.appear(element, wait);
  }

  spread(elements, center, wait, pull) {
    const far = ({ box }) => Math.hypot(box.x - center.x, box.y - center.y);
    elements
      .map((element) => ({ element, box: Bloom.box(element) }))
      .sort((first, second) => far(first) - far(second))
      .forEach(({ element, box }, index) => {
        const start = wait + Math.min(index, 14) * this.step;
        this.travel(element, [Bloom.shift((center.x - box.x) * pull, (center.y - box.y) * pull, 0.93), 'none'], start);
        this.appear(element, start + 30, 460);
      });
  }

  dissolve(element) {
    this.fly(element, { opacity: [1, 0], transform: ['none', 'scale(1.06)'], filter: ['blur(0)', 'blur(6px)'] }, { duration: 280, easing: this.ease });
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
