/**
 * Sand Sea & Surf components (no dependencies).
 *
 * <sss-scroller>  Horizontal product track with previous/next buttons.
 *   Markup: [data-sss-track] (scroll container), [data-sss-prev], [data-sss-next] (buttons).
 * <sss-tabs>      Accessible tabs (WAI-ARIA tabs pattern, automatic activation, arrow keys/Home/End).
 *   Markup: [role="tab"][aria-controls] buttons and [role="tabpanel"] panels.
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

if (!customElements.get('sss-scroller')) customElements.define('sss-scroller', SssScroller);
if (!customElements.get('sss-tabs')) customElements.define('sss-tabs', SssTabs);
