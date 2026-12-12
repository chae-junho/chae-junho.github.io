class LanguageSwitch {
  constructor(hero, { root = document.documentElement, attribute = 'data-device-lang', onChange = () => {} } = {}) {
    this.hero = hero;
    this.root = root;
    this.attribute = attribute;
    this.group = hero.querySelector('.lang-switch__group');
    this.buttons = Array.from(hero.querySelectorAll('.lang-switch button'));
    this.codes = this.buttons.map((button) => button.getAttribute('data-lang'));
    this.onChange = onChange;
    this.thumb = new SegmentThumb(this.group, { className: 'lang-switch__thumb', slidingClass: 'lang-switch--slide' });
  }

  start() {
    this.thumb.start();
    this.show(this.initialCode());
    this.buttons.forEach((button) => {
      button.addEventListener('click', () => this.choose(button.getAttribute('data-lang')));
    });
  }

  initialCode() {
    const device = String(this.root.getAttribute(this.attribute)).split('-')[0];
    return this.codes.indexOf(device) >= 0 ? device : this.codes[0];
  }

  choose(code) {
    this.show(code);
    this.onChange(code);
  }

  show(code) {
    this.hero.setAttribute('data-lang', code);
    this.buttons.forEach((button) => {
      button.setAttribute('aria-pressed', button.getAttribute('data-lang') === code ? 'true' : 'false');
    });
    this.thumb.slide();
  }
}
