class Welcome {
  constructor(root, screen, { attribute = 'data-welcome', skippers = ['pointerdown', 'wheel', 'touchmove', 'keydown'] } = {}) {
    this.root = root;
    this.screen = screen;
    this.attribute = attribute;
    this.skippers = skippers;
    this.skip = this.skip.bind(this);
    this.onLeave = null;
    this.blooming = false;
  }

  static create(root, options) {
    const screen = document.querySelector('.welcome');
    return screen && root.hasAttribute('data-welcome') ? new Welcome(root, screen, options) : null;
  }

  start(onLeave) {
    this.onLeave = onLeave;
    this.screen.addEventListener('animationstart', (event) => this.owns(event) && this.leave());
    this.screen.addEventListener('animationend', (event) => this.owns(event) && this.finish());
    this.screen.addEventListener('animationcancel', (event) => this.owns(event) && !this.blooming && this.finish());
    this.skippers.forEach((name) => window.addEventListener(name, this.skip, { passive: true }));
    const exit = this.exit();
    if (!exit || exit.playState === 'finished') {
      this.finish();
    } else if (this.remaining(exit) <= 0) {
      this.leave();
    } else {
      setTimeout(() => this.onLeave && !this.exit() && this.finish(), this.remaining(exit) + 400);
    }
    return true;
  }

  owns(event) {
    return event.target === this.screen && !event.pseudoElement;
  }

  exit() {
    return (this.screen.getAnimations && this.screen.getAnimations()[0]) || null;
  }

  remaining(exit) {
    return exit.effect.getTiming().delay - (exit.currentTime || 0);
  }

  skip() {
    const exit = this.exit();
    const wait = exit ? this.remaining(exit) : 0;
    if (wait > 0) {
      this.screen.getAnimations({ subtree: true }).forEach((animation) => {
        animation.currentTime = (animation.currentTime || 0) + wait;
      });
    }
  }

  leave() {
    if (!this.onLeave) {
      return;
    }
    const arrive = this.onLeave;
    this.onLeave = null;
    this.skippers.forEach((name) => window.removeEventListener(name, this.skip));
    this.screen.style.pointerEvents = 'none';
    const exit = this.exit();
    this.blooming = Boolean(exit) && this.remaining(exit) > -280 && Bloom.supported();
    const blocks = arrive(this.blooming);
    if (this.blooming) {
      this.bloom(blocks || []);
    }
  }

  bloom(blocks) {
    const bloom = new Bloom(this.screen, blocks);
    this.screen.classList.add('welcome--bloom');
    try {
      bloom.run(() => this.finish());
    } catch (error) {
      console.error(error);
      bloom.clear();
      this.finish();
    }
  }

  finish() {
    this.root.removeAttribute(this.attribute);
    this.screen.style.pointerEvents = '';
    this.screen.classList.remove('welcome--bloom');
    this.leave();
  }
}
