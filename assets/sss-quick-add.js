/**
 * <sss-quick-add> — add a product to the cart from a card without leaving the page.
 *
 * Markup (rendered by snippets/sss-quick-add.liquid):
 *   <sss-quick-add>
 *     <script type="application/json" data-variants>[{id, available, options:[...]}, ...]</script>
 *     <button data-open>Add</button>
 *     <div data-panel hidden>
 *       <fieldset data-option-index="0"> <button data-value="Green">…</button> … </fieldset>
 *       …
 *       <button data-close>…</button>
 *       <p data-status role="status"></p>
 *     </div>
 *   </sss-quick-add>
 *
 * Single-variant products add straight away. Otherwise the panel opens: the shopper picks a value per
 * option (the first available combination is preselected) and the add happens when the last option
 * (usually Size) is chosen. Uses Horizon's cart event so the cart drawer refreshes and opens itself.
 */
import { CartLinesUpdateEvent } from '@shopify/events';

class SssQuickAdd extends HTMLElement {
  /** @type {{id:number, available:boolean, options:string[]}[]} */
  #variants = [];
  /** @type {string[]} */
  #selected = [];
  #busy = false;

  connectedCallback() {
    try {
      this.#variants = JSON.parse(this.querySelector('[data-variants]')?.textContent || '[]');
    } catch {
      this.#variants = [];
    }
    const first = this.#variants.find((v) => v.available) || this.#variants[0];
    this.#selected = first ? [...first.options] : [];
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.#close(true);
    });
    this.#sync();
  }

  get #panel() {
    return /** @type {HTMLElement | null} */ (this.querySelector('[data-panel]'));
  }

  /** @param {MouseEvent} event */
  #onClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('[data-open]')) {
      event.preventDefault();
      if (this.#variants.length === 1) this.#add(this.#variants[0]);
      else this.#open();
      return;
    }
    if (target.closest('[data-close]')) {
      event.preventDefault();
      this.#close(true);
      return;
    }
    const valueButton = target.closest('[data-value]');
    if (valueButton instanceof HTMLButtonElement && !valueButton.disabled) {
      event.preventDefault();
      const fieldset = valueButton.closest('[data-option-index]');
      const index = Number(fieldset?.getAttribute('data-option-index'));
      this.#selected[index] = valueButton.dataset.value || '';
      // keep other options valid: if the combination doesn't exist, jump to the first available one with this value
      if (!this.#match()) {
        const alt = this.#variants.find((v) => v.available && v.options[index] === this.#selected[index]);
        if (alt) this.#selected = [...alt.options];
      }
      this.#sync();
      const isLast = index === this.#optionCount - 1;
      const variant = this.#match();
      if (isLast && variant?.available) this.#add(variant);
    }
  };

  get #optionCount() {
    return this.#variants[0]?.options.length || 0;
  }

  #match() {
    return this.#variants.find((v) => v.options.every((o, i) => o === this.#selected[i]));
  }

  #open() {
    const panel = this.#panel;
    if (!panel) return;
    panel.hidden = false;
    this.toggleAttribute('open', true);
    this.querySelector('[data-open]')?.setAttribute('aria-expanded', 'true');
    /** @type {HTMLElement | null} */ (panel.querySelector('button:not([disabled])'))?.focus();
  }

  /** @param {boolean} [restoreFocus] */
  #close(restoreFocus = false) {
    const panel = this.#panel;
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    this.removeAttribute('open');
    const opener = /** @type {HTMLElement | null} */ (this.querySelector('[data-open]'));
    opener?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) opener?.focus();
  }

  /** Marks selected values and disables values with no available variant for the other selections. */
  #sync() {
    this.querySelectorAll('[data-option-index]').forEach((fieldset) => {
      const index = Number(fieldset.getAttribute('data-option-index'));
      fieldset.querySelectorAll('[data-value]').forEach((button) => {
        if (!(button instanceof HTMLButtonElement)) return;
        const value = button.dataset.value;
        const selected = this.#selected[index] === value;
        button.setAttribute('aria-pressed', String(selected));
        const candidate = this.#selected.map((s, i) => (i === index ? value : s));
        const isLast = index === this.#optionCount - 1;
        // the last option (size) is checked against the current selection; earlier ones only need any available variant
        const available = isLast
          ? this.#variants.some((v) => v.available && v.options.every((o, i) => o === candidate[i]))
          : this.#variants.some((v) => v.available && v.options[index] === value);
        button.disabled = !available;
      });
    });
  }

  /** @param {{id:number}} variant */
  async #add(variant) {
    if (this.#busy) return;
    this.#busy = true;
    this.toggleAttribute('busy', true);
    const status = this.querySelector('[data-status]');
    const deferred = CartLinesUpdateEvent.createPromise();
    this.dispatchEvent(
      new CartLinesUpdateEvent({
        action: 'add',
        context: 'product',
        lines: [{ merchandiseId: String(variant.id), quantity: 1 }],
        promise: deferred.promise,
      })
    );
    try {
      const root = (window.Shopify?.routes?.root || '/').replace(/\/?$/, '/');
      const response = await fetch(`${root}cart/add.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items: [{ id: variant.id, quantity: 1 }] }),
      });
      const result = await response.json().catch(() => ({ status: response.status }));
      const cart = await fetch(`${root}cart.js`, { headers: { Accept: 'application/json' } })
        .then((r) => r.json())
        .catch(() => ({ items: [], item_count: 0, total_price: 0 }));
      const failed = !response.ok || result.status;
      deferred.resolve({
        cart: CartLinesUpdateEvent.createCartFromAjaxResponse(cart),
        detail: { items: cart.items, source: 'sss-quick-add', itemCount: 1, didError: Boolean(failed) },
      });
      if (failed) {
        if (status) status.textContent = result.description || result.message || this.dataset.errorText || '';
      } else {
        if (status) status.textContent = this.dataset.addedText || '';
        this.#close();
      }
    } catch (error) {
      deferred.reject(error);
      if (status) status.textContent = this.dataset.errorText || '';
    } finally {
      this.#busy = false;
      this.removeAttribute('busy');
    }
  }
}

if (!customElements.get('sss-quick-add')) customElements.define('sss-quick-add', SssQuickAdd);
