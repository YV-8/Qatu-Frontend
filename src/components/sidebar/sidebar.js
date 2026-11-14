import sidebarCss from './sidebar.css?inline';
import { shadowBaseSheet } from '../../styles/shadow-base.js';
import { ICONS } from './icons.js';
import { session } from '../../viewmodels/session-store.js';

const sidebarStyleSheet = new CSSStyleSheet();
sidebarStyleSheet.replaceSync(sidebarCss);

class QatuSidebar extends HTMLElement {
  #nav;
  #items = [];
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, sidebarStyleSheet];
    const sidebar = document.createElement('aside');
    sidebar.setAttribute('aria-label', 'Sidebar');
    
    this.#nav = document.createElement('nav');
    this.#nav.setAttribute('aria-label', 'Main menu');
    this.shadowRoot.append(this.#nav);
  }

  get items() {
    return this.#items;
  }

  set items(value) {
    this.#items = Array.isArray(value) ? value : [];
    this.#render();
  }

  #render() {
    this.#nav.dataset.role = session.user.value?.role ?? '';
    this.#nav.replaceChildren(...this.#items.map((item) => this.#createLink(item)));
  }

  #createLink(item) {
    const el = document.createElement(item.locked ? 'span' : 'a');
    el.className = 'link';

    const icon = document.createElement('span');
    icon.className = 'icon';
    icon.innerHTML = ICONS[item.id] ?? '';

    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = item.label;

    el.append(icon, label);

    if (item.locked) {
      el.classList.add('is-locked');
      el.setAttribute('aria-disabled', 'true');
      el.title = 'Inicia sesión para usar esta sección';
    } else {
      el.href = item.href;
      el.title = item.label;
      el.classList.toggle('is-active', item.active);
      if (item.active) el.setAttribute('aria-current', 'page');
    }

    if (item.badge > 0) {
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = String(item.badge);
      el.append(badge);
    }

    return el;
  }
}
if (!customElements.get('qatu-sidebar')) {
  customElements.define('qatu-sidebar', QatuSidebar);
}
