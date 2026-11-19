import { shadowBaseSheet } from '../../styles/shadow-base.js';
import navbarCss from './navbar.css?inline';
import { ROLE_LABELS } from '../../config/roles.js';

const navbarStyleSheet = new CSSStyleSheet();
navbarStyleSheet.replaceSync(navbarCss);

const ICON_USER = `
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>
  </svg>`;

const ICON_TAG = `
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 2H2v10l9.29 9.29a1 1 0 0 0 1.41 0l8.59-8.59a1 1 0 0 0 0-1.41z"/>
    <circle cx="7" cy="7" r="1.2" fill="currentColor"/>
  </svg>`;

const TEMPLATE = `
  <header class="navbar" aria-label="Navigation bar">
    <a href="/" data-link class="navbar__logo" aria-label="Qatu, ir al inicio">
      <span class="navbar__logo-text">Qatu</span>
    </a>
    <div class="navbar__actions">
      <span class="navbar__role" id="role" hidden>${ICON_TAG}<span id="role-text"></span></span>
      <span class="navbar__user" id="user-name" hidden></span>
      <a href="/login" data-link class="btn" id="login">Log in</a>
      <a href="/signup" data-link class="btn" id="signup">Sign up</a>
      <button type="button" class="navbar__profile" id="profile" aria-label="View profile" disabled>
        ${ICON_USER}
      </button>
      <a href="#" class="btn" id="logout" hidden>Log out</a>
    </div>
  </header>`;

class QatuNavbar extends HTMLElement {
  #login;
  #signup;
  #profile;
  #logout;
  #role;
  #roleText;
  #userName;
  #account = { isAuthenticated: false, userName: null };

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.adoptedStyleSheets = [shadowBaseSheet, navbarStyleSheet];
    this.shadowRoot.innerHTML = TEMPLATE;

    this.#login = this.shadowRoot.querySelector('#login');
    this.#signup = this.shadowRoot.querySelector('#signup');
    this.#profile = this.shadowRoot.querySelector('#profile');
    this.#logout = this.shadowRoot.querySelector('#logout');
    this.#role = this.shadowRoot.querySelector('#role');
    this.#roleText = this.shadowRoot.querySelector('#role-text');
    this.#userName = this.shadowRoot.querySelector('#user-name');

    this.#profile.addEventListener('click', () => {
      if (this.#profile.disabled) return;
      this.dispatchEvent(new CustomEvent('profile'));
    });

    this.#logout.addEventListener('click', (e) => {
      e.preventDefault();
      this.dispatchEvent(new CustomEvent('logout'));
    });

    this.#apply();
  }

  get account() {
    return this.#account;
  }

  set account(value) {
    this.#account = value;
    this.#apply();
  }

  #apply() {
    const { isAuthenticated, userName, role } = this.#account;
    const rawName = String(userName ?? '').trim();
    const displayName = rawName.includes('@') ? rawName.split('@')[0].trim() : rawName;

    this.#login.hidden = isAuthenticated;
    this.#signup.hidden = isAuthenticated;
    this.#profile.disabled = !isAuthenticated;
    this.#logout.hidden = !isAuthenticated;
    this.#role.hidden = !isAuthenticated;
    this.#roleText.textContent = ROLE_LABELS[role] ?? role ?? '';
    this.#userName.hidden = !isAuthenticated || !displayName;
    this.#userName.textContent = displayName;
    this.#profile.title = isAuthenticated
      ? (displayName || 'Mi perfil')
      : 'Inicia sesión para ver tu perfil';
  }
}

if (!customElements.get('qatu-navbar')) {
  customElements.define('qatu-navbar', QatuNavbar);
}