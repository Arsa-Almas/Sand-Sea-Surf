/**
 * Sand Sea & Surf components (no dependencies).
 *
 * <sss-scroller>  Horizontal product track with previous/next buttons.
 *   Markup: [data-sss-track] (scroll container), [data-sss-prev], [data-sss-next] (buttons).
 * <sss-tabs>      Accessible tabs (WAI-ARIA tabs pattern, automatic activation, arrow keys/Home/End).
 *   Markup: [role="tab"][aria-controls] buttons and [role="tabpanel"] panels.
 * <sss-slider>    Fading hero slideshow. Markup: [data-slide] slides, [data-dot] buttons, [data-prev]/[data-next].
 *   Attributes: data-autoplay ("true"), data-interval (ms). Pauses on hover/focus, off with reduced motion.
 * <sss-finder>    "I'm shopping for X in Y" product finder: builds the collection URL (+ optional filter) on submit.
 * <sss-recently-viewed>  Remembers product handles in localStorage and shows the shopper's recent products.
 *   Attributes: data-current (handle of the product on this page, or empty), data-limit, data-root (shop root URL).
 *   Markup: [data-sss-track] list to fill. Cards are server-rendered by the "sss-card" product view.
 */

class SssScroller extends HTMLElement {
  /** @type {AbortController | undefined} */
  #controller;

  connectedCallback() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    const track = this.querySelector('[data-sss-track]');
    const prev = this.querySelector('[data-sss-prev]');
    const next = this.querySelector('[data-sss-next]');
    if (!(track instanceof HTMLElement)) return;

    const step = () => Math.max(track.clientWidth * 0.85, 200);
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev instanceof HTMLButtonElement) prev.disabled = track.scrollLeft <= 2;
      if (next instanceof HTMLButtonElement) next.disabled = track.scrollLeft >= max;
      this.toggleAttribute('data-overflowing', max > 0);
    };

    prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }), { signal });
    next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }), { signal });
    track.addEventListener('scroll', update, { passive: true, signal });
    window.addEventListener('resize', update, { passive: true, signal });
    update();
  }

  disconnectedCallback() {
    this.#controller?.abort();
  }
}

class SssTabs extends HTMLElement {
  /** @type {AbortController | undefined} */
  #controller;

  connectedCallback() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    this.addEventListener('click', (event) => {
      const tab = event.target instanceof Element ? event.target.closest('[role="tab"]') : null;
      if (tab instanceof HTMLElement && this.contains(tab)) this.select(tab);
    }, { signal });
    this.addEventListener('keydown', (event) => this.#onKeydown(event), { signal });
  }

  disconnectedCallback() {
    this.#controller?.abort();
  }

  get tabs() {
    return /** @type {HTMLElement[]} */ (Array.from(this.querySelectorAll('[role="tab"]')));
  }

  /** @param {HTMLElement} tab */
  select(tab, focus = false) {
    for (const t of this.tabs) {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      const panel = this.querySelector(`#${CSS.escape(t.getAttribute('aria-controls') || '')}`);
      if (panel instanceof HTMLElement) panel.hidden = !selected;
    }
    if (focus) tab.focus();
  }

  /** @param {KeyboardEvent} event */
  #onKeydown(event) {
    const tabs = this.tabs;
    const index = tabs.indexOf(/** @type {HTMLElement} */ (document.activeElement));
    if (index === -1) return;
    const keys = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const target = tabs[(keys[/** @type {keyof typeof keys} */ (event.key)] + tabs.length) % tabs.length];
    if (target) this.select(target, true);
  }
}

class SssRecentlyViewed extends HTMLElement {
  static KEY = 'sss:recently-viewed';
  static MAX = 12;

  connectedCallback() {
    const current = this.dataset.current || '';
    const limit = Number(this.dataset.limit) || 4;
    const handles = SssRecentlyViewed.read();
    if (current) SssRecentlyViewed.write([current, ...handles.filter((h) => h !== current)]);
    const show = handles.filter((h) => h !== current).slice(0, limit);
    if (show.length) this.#render(show);
  }

  /** @returns {string[]} */
  static read() {
    try {
      const value = JSON.parse(localStorage.getItem(SssRecentlyViewed.KEY) || '[]');
      return Array.isArray(value) ? value.filter((h) => typeof h === 'string' && /^[a-z0-9-]+$/.test(h)) : [];
    } catch {
      return [];
    }
  }

  /** @param {string[]} handles */
  static write(handles) {
    try {
      localStorage.setItem(SssRecentlyViewed.KEY, JSON.stringify(handles.slice(0, SssRecentlyViewed.MAX)));
    } catch {
      /* storage unavailable (private mode): feature quietly off */
    }
  }

  /** @param {string[]} handles */
  async #render(handles) {
    const track = this.querySelector('[data-sss-track]');
    if (!(track instanceof HTMLElement)) return;
    const root = (this.dataset.root || '/').replace(/\/?$/, '/');
    const results = await Promise.all(handles.map(async (handle) => {
      try {
        const response = await fetch(`${root}products/${handle}?view=sss-card`, { headers: { Accept: 'text/html' } });
        if (!response.ok) return null;
        const html = (await response.text()).trim();
        return html.startsWith('<article') ? html : null;
      } catch {
        return null;
      }
    }));
    const cards = results.filter(Boolean);
    if (!cards.length) return;
    track.innerHTML = cards.map((html) => `<li class="sss-scroller__item">${html}</li>`).join('');
    this.hidden = false;
    // let the surrounding <sss-scroller> re-measure its arrows now the track has content
    window.dispatchEvent(new Event('resize'));
  }
}

class SssSlider extends HTMLElement {
  /** @type {AbortController | undefined} */
  #controller;
  #index = 0;
  /** @type {number | undefined} */
  #timer;
  #paused = false;

  connectedCallback() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    if (this.slides.length < 2) return;
    this.show(0);
    this.querySelector('[data-prev]')?.addEventListener('click', () => this.show(this.#index - 1, true), { signal });
    this.querySelector('[data-next]')?.addEventListener('click', () => this.show(this.#index + 1, true), { signal });
    this.querySelectorAll('[data-dot]').forEach((dot) =>
      dot.addEventListener('click', () => this.show(Number(dot.getAttribute('data-dot')), true), { signal })
    );
    const pause = () => { this.#paused = true; this.#stop(); };
    const resume = () => { this.#paused = false; this.#play(); };
    this.addEventListener('mouseenter', pause, { signal });
    this.addEventListener('mouseleave', resume, { signal });
    this.addEventListener('focusin', pause, { signal });
    this.addEventListener('focusout', resume, { signal });
    // simple swipe
    let startX = 0;
    this.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true, signal });
    this.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) this.show(this.#index + (dx < 0 ? 1 : -1), true);
    }, { passive: true, signal });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.#stop() : this.#play()), { signal });
    this.#play();
  }

  disconnectedCallback() {
    this.#controller?.abort();
    this.#stop();
  }

  get slides() {
    return /** @type {HTMLElement[]} */ (Array.from(this.querySelectorAll('[data-slide]')));
  }

  get #autoplay() {
    return this.dataset.autoplay === 'true' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** @param {number} index @param {boolean} [user] */
  show(index, user = false) {
    const slides = this.slides;
    this.#index = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === this.#index;
      slide.toggleAttribute('data-active', active);
      slide.toggleAttribute('inert', !active);
      slide.setAttribute('aria-hidden', String(!active));
    });
    this.querySelectorAll('[data-dot]').forEach((dot, i) => dot.setAttribute('aria-selected', String(i === this.#index)));
    if (user) { this.#stop(); this.#play(); }
  }

  #play() {
    if (!this.#autoplay || this.#paused || this.#timer) return;
    // restart the progress animation on the active dot
    this.removeAttribute('data-playing');
    void this.offsetWidth;
    this.toggleAttribute('data-playing', true);
    this.#timer = window.setInterval(() => {
      this.show(this.#index + 1);
      this.removeAttribute('data-playing');
      void this.offsetWidth;
      this.toggleAttribute('data-playing', true);
    }, Number(this.dataset.interval) || 6000);
  }

  #stop() {
    window.clearInterval(this.#timer);
    this.#timer = undefined;
    this.removeAttribute('data-playing');
  }
}

class SssFinder extends HTMLElement {
  connectedCallback() {
    const form = this.querySelector('form');
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const collection = String(data.get('collection') || '/collections/all');
      const url = new URL(collection, window.location.origin);
      const param = this.dataset.filterParam;
      const value = String(data.get('filter') || '');
      if (param && value) url.searchParams.set(param, value);
      window.location.assign(url.toString());
    });
  }
}

if (!customElements.get('sss-slider')) customElements.define('sss-slider', SssSlider);
if (!customElements.get('sss-finder')) customElements.define('sss-finder', SssFinder);
if (!customElements.get('sss-recently-viewed')) customElements.define('sss-recently-viewed', SssRecentlyViewed);
if (!customElements.get('sss-scroller')) customElements.define('sss-scroller', SssScroller);
if (!customElements.get('sss-tabs')) customElements.define('sss-tabs', SssTabs);
