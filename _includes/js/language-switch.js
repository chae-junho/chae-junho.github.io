class LanguageSwitch {
  constructor(hero, { storageKey = 'hero-lang', codes = ['en', 'ko', 'zh'], onChange = () => {} } = {}) {
    this.hero = hero;
    this.group = hero.querySelector('.lang-switch__group');
    this.buttons = Array.from(hero.querySelectorAll('.lang-switch button'));
    this.preference = new Preference(storageKey);
    this.codes = codes;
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
    const saved = this.preference.read();
    if (this.codes.indexOf(saved) >= 0) {
      return saved;
    }
    const browser = String((navigator.languages && navigator.languages[0]) || navigator.language || 'en').toLowerCase();
    if (browser.indexOf('ko') === 0) {
      return 'ko';
    }
    return browser.indexOf('zh') === 0 ? 'zh' : 'en';
  }

  choose(code) {
    this.show(code);
    this.onChange(code);
    this.preference.write(code);
  }

  show(code) {
    this.hero.setAttribute('data-lang', code);
    this.buttons.forEach((button) => {
      button.setAttribute('aria-pressed', button.getAttribute('data-lang') === code ? 'true' : 'false');
    });
    this.thumb.slide();
  }
}
