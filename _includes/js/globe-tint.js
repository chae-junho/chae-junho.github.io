class GlobeTint {
  constructor({ className = 'is-tinted' } = {}) {
    this.className = className;
  }

  static supported() {
    return Boolean(window.CSS && CSS.supports && (CSS.supports('mask-image', 'none') || CSS.supports('-webkit-mask-image', 'none')));
  }

  attach(layers) {
    if (!GlobeTint.supported()) {
      return;
    }
    layers.forEach((layer) => {
      const own = getComputedStyle(layer);
      if (own.backgroundImage.indexOf('url(') !== 0) {
        return;
      }
      [['image', own.backgroundImage], ['position', own.backgroundPosition], ['size', own.backgroundSize], ['repeat', own.backgroundRepeat]].forEach(([name, value]) => {
        layer.style.setProperty('-webkit-mask-' + name, value);
        layer.style.setProperty('mask-' + name, value);
      });
      layer.classList.add(this.className);
    });
  }
}
