/* Bar pack picker: choose a set number of bars, then add them to the cart in one tap. */
class BarPack extends HTMLElement {
  connectedCallback() {
    this.size = Number(this.dataset.size);
    this.saving = Number(this.dataset.saving);
    this.rows = [...this.querySelectorAll('[data-bar]')];
    this.button = this.querySelector('[data-submit]');
    this.progress = this.querySelector('[data-progress]');
    this.was = this.querySelector('[data-was]');
    this.now = this.querySelector('[data-now]');
    this.live = this.querySelector('[data-live]');
    this.error = this.querySelector('[data-error]');
    this.counts = this.rows.map(() => 0);
    this.rows.forEach((row, index) => {
      row.querySelector('[data-minus]').addEventListener('click', () => this.step(index, -1));
      row.querySelector('[data-plus]').addEventListener('click', () => this.step(index, 1));
    });
    this.button.addEventListener('click', () => this.add());
    this.render();
  }

  get picked() {
    return this.counts.reduce((sum, count) => sum + count, 0);
  }

  money(cents) {
    const amount = (cents / 100).toLocaleString('en-US', { maximumFractionDigits: 0 });
    return this.dataset.money.replace(/\{\{.*?\}\}/, amount);
  }

  step(index, change) {
    const max = Number(this.rows[index].dataset.max);
    const next = this.counts[index] + change;
    if (next < 0 || next > max || (change > 0 && this.picked >= this.size)) return;
    this.counts[index] = next;
    this.error.textContent = '';
    this.render();
    this.live.textContent = this.progress.textContent;
  }

  render() {
    const picked = this.picked;
    const full = picked === this.size;
    let total = 0;
    this.rows.forEach((row, index) => {
      const count = this.counts[index];
      total += count * Number(row.dataset.price);
      row.classList.toggle('is-picked', count > 0);
      row.querySelector('[data-count]').textContent = count;
      row.querySelector('[data-minus]').disabled = count === 0;
      row.querySelector('[data-plus]').disabled = full || count >= Number(row.dataset.max);
    });
    this.progress.textContent = (full ? this.dataset.textFull : this.dataset.textProgress).replace('__count__', picked);
    this.was.hidden = !full;
    this.was.textContent = this.money(total);
    this.now.textContent = full ? this.money(total - this.saving) : '';
    this.button.disabled = !full;
  }

  async add() {
    this.button.disabled = true;
    this.setAttribute('aria-busy', 'true');
    const items = this.rows
      .map((row, index) => ({ id: Number(row.dataset.variantId), quantity: this.counts[index] }))
      .filter((item) => item.quantity > 0);
    try {
      const response = await fetch(this.dataset.addUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.description || data.message || this.dataset.textError);
      window.location.assign(this.dataset.cartUrl);
    } catch (error) {
      this.error.textContent = error.message || this.dataset.textError;
      this.button.disabled = false;
      this.removeAttribute('aria-busy');
    }
  }
}

if (!customElements.get('bar-pack')) customElements.define('bar-pack', BarPack);
