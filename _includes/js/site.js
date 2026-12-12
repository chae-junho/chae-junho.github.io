const HEADING = '.page__content > h1';
const LARGE_SCREEN = '(min-width: 57.8125em)';

class Site {
  constructor(root) {
    this.root = root;
    this.jump = null;
  }

  static clean() {
    document.querySelectorAll('.nav-glass, .nav-indicator, .nav-page, .section-glow, .globe-stage, .mmvst_outer, #mmvst_globe, .lang-switch__thumb, .pub-filter__thumb, .accent-picker__thumb').forEach((element) => element.remove());
    const refraction = document.getElementById('glass-refraction');
    if (refraction && refraction.ownerSVGElement) {
      refraction.ownerSVGElement.remove();
    }
  }

  start() {
    Site.clean();
    this.attempt(() => new ScrollFlag(this.root).start());
    this.attempt(() => new InputModality(this.root).start());
    this.attempt(() => new PhdYear(document).start());
    this.attempt(() => Fold.startAll(document));
    const reveal = this.attempt(() => Reveal.create(this.root, {
      openingSelector: '.hero .hero__text > p',
      sidebarSelector: '.sidebar',
      headingSelector: HEADING,
    }));
    const filters = this.attempt(() => PubFilter.createAll(document, { shownClass: reveal ? reveal.shownClass : null })) || [];
    filters.forEach((filter) => this.attempt(() => filter.start()));
    const tint = new GlobeTint();
    this.attempt(() => this.startToolRow());
    this.attempt(() => this.startLanguageSwitch(reveal));
    this.attempt(() => this.startAccentPicker(tint));
    this.attempt(() => this.startVisitors(tint));
    this.attempt(() => this.startNavigation(reveal));
    this.enter(reveal);
    const gate = this.attempt(() => CopyGate.create(() => new PageSaver().run()));
    if (gate) {
      this.attempt(() => gate.start());
      if (PageSaver.requested()) {
        this.attempt(() => gate.open());
      }
    }
  }

  enter(reveal) {
    const welcome = this.attempt(() => Welcome.create(this.root));
    const arrive = (atOnce) => reveal && this.attempt(() => (atOnce ? reveal.settle() : reveal.start()));
    if (welcome && reveal) {
      reveal.hold();
    }
    if (!welcome || !this.attempt(() => welcome.start(arrive))) {
      arrive();
    }
  }

  attempt(step) {
    try {
      return step();
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  startToolRow() {
    const row = document.querySelector('.hero__tools');
    if (row) {
      new FitRow(row, { fitClass: 'hero__tools--fit' }).start();
    }
  }

  startLanguageSwitch(reveal) {
    const hero = document.querySelector('.hero');
    if (hero) {
      new LanguageSwitch(hero, { onChange: () => this.changeLanguage(reveal) }).start();
    }
  }

  changeLanguage(reveal) {
    if (this.jump) {
      this.jump.cancel();
    }
    if (reveal) {
      reveal.replayOpeningText();
    }
  }

  startAccentPicker(tint) {
    const group = document.querySelector('.accent-picker');
    if (group) {
      new AccentPicker(group, { onChange: () => tint.follow(900) }).start();
    }
  }

  startVisitors(tint) {
    const column = document.querySelector('.sidebar');
    const sticky = column ? new StickyColumn(column, { wideQuery: LARGE_SCREEN, watched: '.profile_box' }) : null;
    const box = document.querySelector('.visitors');
    const globe = box && VisitorGlobe.create({
      wideQuery: LARGE_SCREEN,
      widgetUrl: box.getAttribute('data-widget'),
      tint,
      onLayout: () => sticky && sticky.update(),
    });
    if (sticky) {
      sticky.start();
    }
    if (globe) {
      globe.start();
    }
    const log = VisitLog.create(box);
    if (log) {
      log.start();
    }
  }

  startNavigation(reveal) {
    const nav = document.getElementById('site-nav');
    const links = nav && new SectionLinks(nav);
    if (!links || !links.ids.length) {
      return;
    }
    const masthead = document.querySelector('.masthead');
    const content = document.querySelector('.page__content');
    const bar = new NavBar(nav, links);
    const spy = new ScrollSpy(links.ids, { masthead, nav, onChange: (id) => bar.setCurrent(id) });
    const select = (id) => {
      if (links.has(id)) {
        spy.select(id);
      }
    };
    const jump = reveal && this.createJump(reveal, bar, masthead, content);
    this.jump = jump || null;
    new InPageLinks({
      onNavigate: ({ id, target, anchor, origin }) => {
        if (jump) {
          jump.arrive(target, origin);
        }
        bar.menu.closeAfterChoosing(anchor);
        select(id);
      },
    }).start();
    new SectionClicks({ content, firstId: links.ids[0], onSelect: select }).start();
    bar.start();
    spy.start();
    new GlassRefraction(bar.glass.element).start();
  }

  createJump(reveal, bar, masthead, content) {
    const band = new SectionBand({ content, masthead, headingSelector: HEADING, leadSelector: '.hero .lang-switch', excludedSelector: '.visitors' });
    band.start();
    return new SectionJump({ reveal, band, lens: bar.lens });
  }
}

new Site(document.documentElement).start();
